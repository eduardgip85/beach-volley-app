begin;

alter table public.notification_preferences
  alter column push_enabled set default true;

alter table public.notification_preferences
  add column if not exists push_preference_set_at timestamptz;

update public.notification_preferences
set push_enabled = true
where push_preference_set_at is null;

commit;
