begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-covers', 'event-covers', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create unique index if not exists event_cover_reference on public.events (image_url) where image_url like 'event-cover:%';

drop policy if exists "upload event covers to own folder" on storage.objects;
drop policy if exists "read event covers" on storage.objects;
drop policy if exists "read only visible active event covers" on storage.objects;
drop policy if exists "enforce cover folder ownership" on storage.objects;
drop policy if exists "prevent client cover replacement" on storage.objects;
drop policy if exists "prevent client cover deletion" on storage.objects;

create policy "upload event covers to own folder" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'event-covers'
  and storage.foldername(name) = array[(select auth.uid())::text]
  and storage.filename(name) ~ '^[0-9a-f-]{36}\.(jpg|png|webp)$'
);

-- This subquery runs with the viewer's privileges, including events RLS.
create policy "read event covers" on storage.objects
for select to anon, authenticated using (bucket_id = 'event-covers');
create policy "read only visible active event covers" on storage.objects
as restrictive for select to anon, authenticated
using (
  bucket_id <> 'event-covers'
  or exists (
    select 1 from public.events e
    where e.image_url = 'event-cover:' || storage.objects.name
      and e.end_date + interval '24 hours' > now()
  )
);
create policy "enforce cover folder ownership" on storage.objects
as restrictive for insert to anon, authenticated
with check (
  bucket_id <> 'event-covers'
  or (storage.foldername(name) = array[(select auth.uid())::text]
    and storage.filename(name) ~ '^[0-9a-f-]{36}\.(jpg|png|webp)$')
);
create policy "prevent client cover replacement" on storage.objects
as restrictive for update to anon, authenticated
using (bucket_id <> 'event-covers') with check (bucket_id <> 'event-covers');
create policy "prevent client cover deletion" on storage.objects
as restrictive for delete to anon, authenticated using (bucket_id <> 'event-covers');

create or replace function public.check_event_cover_reference()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.image_url like 'event-cover:%' and (
    not starts_with(new.image_url, 'event-cover:' || new.created_by::text || '/')
    or new.end_date is null or new.end_date <= new.start_date
    or new.end_date > new.start_date + interval '168 hours'
  ) then
    raise exception 'Invalid temporary event cover';
  end if;
  return new;
end;
$$;
drop trigger if exists check_event_cover_reference on public.events;
create trigger check_event_cover_reference before insert or update of image_url, created_by, start_date, end_date on public.events
for each row execute function public.check_event_cover_reference();

-- Detach expired covers before deleting the physical objects. If Storage
-- deletion fails, a later run picks them up as unreferenced objects.
create or replace function public.claim_expired_event_covers()
returns table (path text)
language sql security definer set search_path = ''
as $$
  with expired as (
    select id, image_url
    from public.events
    where image_url like 'event-cover:%'
      and end_date + interval '24 hours' <= now()
    order by end_date, id
    limit 100
    for update skip locked
  ), detached as (
    update public.events as e set image_url = null
    from expired where e.id = expired.id
    returning substr(expired.image_url, length('event-cover:') + 1) as path
  ), orphans as (
    select o.name as path from storage.objects o
    where o.bucket_id = 'event-covers'
      and o.created_at < now() - interval '1 hour'
      and not exists (select 1 from public.events e where e.image_url = 'event-cover:' || o.name)
    order by o.created_at, o.name
    limit 100
  )
  select detached.path from detached
  union select orphans.path from orphans
$$;
revoke all on function public.claim_expired_event_covers() from public, anon, authenticated;
grant execute on function public.claim_expired_event_covers() to service_role;

commit;
