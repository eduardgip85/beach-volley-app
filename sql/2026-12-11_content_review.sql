-- Apply after 2026-12-11_chat_moderation.sql.
begin;

create table public.event_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid default auth.uid() references public.profiles(id) on delete set null,
  event_id uuid not null,
  sender_id uuid not null,
  message_body text not null,
  message_sent_at timestamptz not null default now(),
  reason text not null check (reason in ('harassment', 'spam', 'other')),
  created_at timestamptz not null default now(),
  decision text check (decision in ('dismissed', 'hidden')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  unique (reporter_id, event_id)
);
alter table public.event_reports enable row level security;
revoke all on public.event_reports from anon, authenticated;
grant select on public.event_reports to authenticated;
grant insert (event_id, reason) on public.event_reports to authenticated;
create policy "submit own event reports" on public.event_reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "moderators can review event reports" on public.event_reports for select to authenticated using (public.is_chat_moderator());

create function public.snapshot_event_report()
returns trigger language plpgsql set search_path = ''
as $$
begin
  select created_by, concat_ws(E'\n', title, nullif(description, ''), location_name), start_date
    into new.sender_id, new.message_body, new.message_sent_at
    from public.events where id = new.event_id;
  if not found or new.sender_id = auth.uid() then
    raise exception 'Event is not reportable' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger snapshot_event_report before insert on public.event_reports
for each row execute function public.snapshot_event_report();

create index event_report_visibility on public.event_reports (event_id) where decision is null or decision = 'hidden';
create index chat_report_pending on public.chat_reports (message_id) where decision is null;
create index event_reports_author on public.event_reports (sender_id);
create index chat_reports_author on public.chat_reports (sender_id);

create function public.event_is_visible_for_review(event uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select not exists (
  select 1 from public.event_reports where event_id = event and (decision is null or decision = 'hidden')
) $$;
revoke all on function public.event_is_visible_for_review(uuid) from public;
grant execute on function public.event_is_visible_for_review(uuid) to anon, authenticated;
create policy "hide events pending moderation" on public.events
as restrictive for select to anon, authenticated using (public.event_is_visible_for_review(id));

-- The detail endpoint can bypass table RLS. Protect it before delegating to
-- the existing implementation, which still checks private-event access.
do $migration$
declare
  endpoint regprocedure := 'public.get_event_detail_summary(uuid)'::regprocedure;
  allow_anon boolean := pg_catalog.has_function_privilege('anon', endpoint, 'EXECUTE');
  allow_authenticated boolean := pg_catalog.has_function_privilege('authenticated', endpoint, 'EXECUTE');
begin
  if exists (select 1 from pg_catalog.pg_proc where oid = endpoint and prosecdef) then
    alter function public.get_event_detail_summary(uuid) rename to get_event_detail_summary_unmoderated;
    revoke all on function public.get_event_detail_summary_unmoderated(uuid) from public, anon, authenticated;
    execute $wrapper$
      create function public.get_event_detail_summary(target_event_id uuid)
      returns jsonb language plpgsql security definer set search_path = ''
      as $body$
      begin
        if not public.event_is_visible_for_review(target_event_id) then
          raise exception 'Event unavailable' using errcode = 'P0002';
        end if;
        return to_jsonb(public.get_event_detail_summary_unmoderated(target_event_id));
      end;
      $body$
    $wrapper$;
    revoke all on function public.get_event_detail_summary(uuid) from public, anon, authenticated;
    if allow_anon then grant execute on function public.get_event_detail_summary(uuid) to anon; end if;
    if allow_authenticated then grant execute on function public.get_event_detail_summary(uuid) to authenticated; end if;
  end if;
end;
$migration$;

create policy "hide chat for events pending moderation" on public.event_chat_messages
as restrictive for select to anon, authenticated using (public.event_is_visible_for_review(event_id));
create policy "pause chat for events pending moderation" on public.event_chat_messages
as restrictive for insert to authenticated with check (public.event_is_visible_for_review(event_id));

create or replace function public.chat_message_is_visible(message uuid, sender uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select not exists (
  select 1 from public.hidden_chat_messages where message_id = message
) and not exists (
  select 1 from public.chat_reports where message_id = message and decision is null
) and not exists (
  select 1 from public.user_blocks where blocker_id = auth.uid() and blocked_id = sender
) $$;

create table public.player_restrictions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  scope text not null check (scope in ('events', 'chat')),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  revoked_at timestamptz,
  revoked_by uuid references public.profiles(id) on delete set null
);
alter table public.player_restrictions enable row level security;
revoke all on public.player_restrictions from anon, authenticated;
grant select on public.player_restrictions to authenticated;
create unique index one_current_restriction on public.player_restrictions (player_id, scope) where revoked_at is null;
create policy "read moderation restrictions" on public.player_restrictions for select to authenticated using (player_id = auth.uid() or public.is_chat_moderator());

create function public.has_active_restriction(action_scope text)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (
  select 1 from public.player_restrictions
  where player_id = auth.uid() and scope = action_scope and revoked_at is null
    and (expires_at is null or expires_at > now())
) $$;
revoke all on function public.has_active_restriction(text) from public;
grant execute on function public.has_active_restriction(text) to authenticated;

-- Use triggers so privileged RPCs creating content still honor the actor's restriction.
create function public.enforce_player_restriction()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if auth.uid() is not null and public.has_active_restriction(tg_argv[0]) then
    raise exception 'sandset_restricted_%', tg_argv[0] using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger restrict_event_creation before insert on public.events
for each row execute function public.enforce_player_restriction('events');
create trigger restrict_chat_writes before insert on public.event_chat_messages
for each row execute function public.enforce_player_restriction('chat');

create function public.set_player_restriction(target_player uuid, action_scope text, duration_days integer, lift boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_chat_moderator() or target_player = auth.uid() or exists (
    select 1 from public.profiles where id = target_player and role = 'admin'
  ) then
    raise exception 'Moderation action not allowed' using errcode = '42501';
  end if;
  if action_scope is null or action_scope not in ('events', 'chat')
      or lift is null or duration_days not between 1 and 3650 then
    raise exception 'Invalid restriction';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_player::text || ':' || action_scope, 0));
  update public.player_restrictions set revoked_at = now(), revoked_by = auth.uid()
    where player_id = target_player and scope = action_scope and revoked_at is null;
  if not lift then
    insert into public.player_restrictions (player_id, scope, expires_at, created_by)
    values (target_player, action_scope, now() + duration_days * interval '1 day', auth.uid());
  end if;
end;
$$;
revoke all on function public.set_player_restriction(uuid, text, integer, boolean) from public;
grant execute on function public.set_player_restriction(uuid, text, integer, boolean) to authenticated;

create function public.review_event_report(report_id uuid, outcome text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_chat_moderator() then
    raise exception 'Moderator access required' using errcode = '42501';
  end if;
  if outcome is null or outcome not in ('dismissed', 'hidden') then
    raise exception 'Invalid moderation outcome';
  end if;
  update public.event_reports set decision = outcome, reviewed_at = now(), reviewed_by = auth.uid()
    where id = report_id and decision is null;
  if not found then raise exception 'Report is unavailable or already reviewed'; end if;
end;
$$;
revoke all on function public.review_event_report(uuid, text) from public;
grant execute on function public.review_event_report(uuid, text) to authenticated;
-- Keep the existing chat review endpoint but retire its whole-account suspension action.
create or replace function public.review_chat_report(report_id uuid, outcome text)
returns void language plpgsql security definer set search_path = ''
as $$
declare hidden_message uuid;
begin
  if not public.is_chat_moderator() then
    raise exception 'Moderator access required' using errcode = '42501';
  end if;
  if outcome is null or outcome not in ('dismissed', 'hidden') then
    raise exception 'Invalid moderation outcome';
  end if;
  update public.chat_reports set decision = outcome, reviewed_at = now(), reviewed_by = auth.uid()
    where id = report_id and decision is null returning message_id into hidden_message;
  if not found then raise exception 'Report is unavailable or already reviewed'; end if;
  if outcome = 'hidden' then
    insert into public.hidden_chat_messages (message_id)
    select id from public.event_chat_messages where id = hidden_message on conflict do nothing;
  end if;
end;
$$;

create function public.get_moderation_players(player_ids uuid[])
returns table (player_id uuid, full_name text, total_reports bigint, confirmed_reports bigint)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.full_name::text, count(r.sender_id),
    count(r.sender_id) filter (where r.decision in ('hidden', 'suspended'))
  from public.profiles p
  left join (
    select sender_id, decision from public.chat_reports
    union all select sender_id, decision from public.event_reports
  ) r on r.sender_id = p.id
  where public.is_chat_moderator() and p.id = any(player_ids)
  group by p.id, p.full_name
$$;
revoke all on function public.get_moderation_players(uuid[]) from public;
grant execute on function public.get_moderation_players(uuid[]) to authenticated;

commit;
