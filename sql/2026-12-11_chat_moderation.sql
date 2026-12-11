begin;

create table public.user_blocks (
  blocker_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.user_blocks enable row level security;
revoke all on public.user_blocks from anon, authenticated;
grant select, delete on public.user_blocks to authenticated;
grant insert (blocked_id) on public.user_blocks to authenticated;
create policy "read own blocks" on public.user_blocks for select to authenticated using (blocker_id = auth.uid());
create policy "create own blocks" on public.user_blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy "remove own blocks" on public.user_blocks for delete to authenticated using (blocker_id = auth.uid());

create table public.chat_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid default auth.uid() references public.profiles(id) on delete set null,
  message_id uuid not null,
  event_id uuid not null,
  sender_id uuid not null,
  message_body text not null,
  message_sent_at timestamptz not null,
  reason text not null check (reason in ('harassment', 'spam', 'other')),
  created_at timestamptz not null default now(),
  decision text check (decision in ('dismissed', 'hidden', 'suspended')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  unique (reporter_id, message_id)
);
alter table public.chat_reports enable row level security;
revoke all on public.chat_reports from anon, authenticated;
grant select on public.chat_reports to authenticated;
grant insert (message_id, reason) on public.chat_reports to authenticated;

create function public.is_chat_moderator()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (
  select 1 from public.profiles where id = auth.uid() and role = 'admin'
) $$;
revoke all on function public.is_chat_moderator() from public;
grant execute on function public.is_chat_moderator() to authenticated;

create policy "submit own reports" on public.chat_reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "moderators can review reports" on public.chat_reports for select to authenticated using (public.is_chat_moderator());

create function public.snapshot_chat_report()
returns trigger language plpgsql set search_path = ''
as $$
begin
  -- Invoker permissions deliberately reuse the existing chat visibility policy.
  select m.event_id, m.sender_id, m.body, m.created_at
    into new.event_id, new.sender_id, new.message_body, new.message_sent_at
    from public.event_chat_messages m where m.id = new.message_id;
  if not found or new.sender_id = auth.uid() then
    raise exception 'Message is not reportable' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger snapshot_chat_report before insert on public.chat_reports
for each row execute function public.snapshot_chat_report();

create table public.hidden_chat_messages (
  message_id uuid primary key references public.event_chat_messages(id) on delete cascade
);
alter table public.hidden_chat_messages enable row level security;
revoke all on public.hidden_chat_messages from anon, authenticated;

create function public.chat_message_is_visible(message uuid, sender uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select not exists (
  select 1 from public.hidden_chat_messages where message_id = message
) and not exists (
  select 1 from public.user_blocks where blocker_id = auth.uid() and blocked_id = sender
) $$;
revoke all on function public.chat_message_is_visible(uuid, uuid) from public;
grant execute on function public.chat_message_is_visible(uuid, uuid) to authenticated, anon;
create policy "respect chat moderation" on public.event_chat_messages
as restrictive for select to authenticated, anon using (public.chat_message_is_visible(id, sender_id));

create function public.can_send_chat()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (
  select 1 from auth.users where id = auth.uid() and coalesce(banned_until, '-infinity') <= now()
) $$;
revoke all on function public.can_send_chat() from public;
grant execute on function public.can_send_chat() to authenticated;
create policy "suspended users cannot send chat" on public.event_chat_messages
as restrictive for insert to authenticated with check (public.can_send_chat());

create function public.reject_blocked_contact()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare sender uuid; recipient uuid;
begin
  sender := (to_jsonb(new) ->> tg_argv[0])::uuid;
  recipient := (to_jsonb(new) ->> tg_argv[1])::uuid;
  if sender <> recipient and exists (
    select 1 from public.user_blocks
      where (blocker_id = sender and blocked_id = recipient)
         or (blocker_id = recipient and blocked_id = sender)
  ) then
    raise exception 'sandset_contact_unavailable' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger respect_friend_blocks before insert on public.friend_requests
for each row execute function public.reject_blocked_contact('requester_id', 'receiver_id');
create trigger respect_event_invitation_blocks before insert on public.event_invitations
for each row execute function public.reject_blocked_contact('inviter_id', 'invitee_id');
create trigger respect_tournament_invitation_blocks before insert on public.tournament_entry_members
for each row when (new.status = 'pending')
execute function public.reject_blocked_contact('invited_by', 'user_id');

create function public.review_chat_report(report_id uuid, outcome text)
returns void language plpgsql security definer set search_path = ''
as $$
declare report public.chat_reports%rowtype;
begin
  if not public.is_chat_moderator() then
    raise exception 'Moderator access required' using errcode = '42501';
  end if;
  if outcome is null or outcome not in ('dismissed', 'hidden', 'suspended') then
    raise exception 'Invalid moderation outcome';
  end if;
  select * into report from public.chat_reports where id = report_id for update;
  if not found or report.decision is not null then
    raise exception 'Report is unavailable or already reviewed';
  end if;
  if outcome = 'suspended' then
    if report.sender_id = auth.uid() or exists (
      select 1 from public.profiles where id = report.sender_id and role = 'admin'
    ) then
      raise exception 'Cannot suspend an administrator' using errcode = '42501';
    end if;
    update auth.users set banned_until = greatest(banned_until, now() + interval '30 days')
    where id = report.sender_id;
  end if;
  if outcome in ('hidden', 'suspended') then
    insert into public.hidden_chat_messages (message_id)
    select id from public.event_chat_messages where id = report.message_id
    on conflict do nothing;
  end if;
  update public.chat_reports set decision = outcome, reviewed_at = now(), reviewed_by = auth.uid()
  where id = report_id;
end;
$$;
revoke all on function public.review_chat_report(uuid, text) from public;
grant execute on function public.review_chat_report(uuid, text) to authenticated;

commit;
