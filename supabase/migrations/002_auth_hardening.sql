create or replace function public.sync_tester_from_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  metadata jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.testers (
    id,
    email,
    full_name,
    display_name,
    country,
    preferred_language,
    experience_level,
    testing_types,
    devices,
    tools,
    availability_hours,
    timezone,
    notification_prefs,
    profile_links,
    is_verified,
    created_at,
    last_active_at
  )
  values (
    new.id,
    new.email,
    coalesce(metadata->>'full_name', metadata->>'display_name', split_part(new.email, '@', 1)),
    coalesce(metadata->>'display_name', metadata->>'full_name', 'Tester'),
    coalesce(metadata->>'country', 'Other'),
    coalesce(metadata->>'preferred_language', 'en'),
    coalesce(metadata->>'experience_level', 'beginner'),
    coalesce(array(select jsonb_array_elements_text(coalesce(metadata->'testing_types', '[]'::jsonb))), '{}'),
    coalesce(metadata->'devices', '[]'::jsonb),
    coalesce(array(select jsonb_array_elements_text(coalesce(metadata->'tools', '[]'::jsonb))), '{}'),
    coalesce(metadata->>'availability_hours', '1-2'),
    coalesce(metadata->>'timezone', 'UTC'),
    coalesce(metadata->'notification_prefs', '{}'::jsonb),
    metadata->'profile_links',
    new.email_confirmed_at is not null,
    now(),
    now()
  )
  on conflict (id) do update
  set
    email = excluded.email,
    is_verified = excluded.is_verified,
    last_active_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.sync_tester_from_auth_user();

drop trigger if exists on_auth_user_updated on auth.users;

create trigger on_auth_user_updated
after update of email, raw_user_meta_data, email_confirmed_at on auth.users
for each row
execute function public.sync_tester_from_auth_user();

with auth_seed as (
  select
    users.id,
    users.email,
    users.email_confirmed_at,
    coalesce(users.raw_user_meta_data, '{}'::jsonb) as metadata
  from auth.users as users
)
insert into public.testers (
  id,
  email,
  full_name,
  display_name,
  country,
  preferred_language,
  experience_level,
  testing_types,
  devices,
  tools,
  availability_hours,
  timezone,
  notification_prefs,
  profile_links,
  is_verified,
  created_at,
  last_active_at
)
select
  auth_seed.id,
  auth_seed.email,
  coalesce(auth_seed.metadata->>'full_name', auth_seed.metadata->>'display_name', split_part(auth_seed.email, '@', 1)),
  coalesce(auth_seed.metadata->>'display_name', auth_seed.metadata->>'full_name', 'Tester'),
  coalesce(auth_seed.metadata->>'country', 'Other'),
  coalesce(auth_seed.metadata->>'preferred_language', 'en'),
  coalesce(auth_seed.metadata->>'experience_level', 'beginner'),
  coalesce(array(select jsonb_array_elements_text(coalesce(auth_seed.metadata->'testing_types', '[]'::jsonb))), '{}'),
  coalesce(auth_seed.metadata->'devices', '[]'::jsonb),
  coalesce(array(select jsonb_array_elements_text(coalesce(auth_seed.metadata->'tools', '[]'::jsonb))), '{}'),
  coalesce(auth_seed.metadata->>'availability_hours', '1-2'),
  coalesce(auth_seed.metadata->>'timezone', 'UTC'),
  coalesce(auth_seed.metadata->'notification_prefs', '{}'::jsonb),
  auth_seed.metadata->'profile_links',
  auth_seed.email_confirmed_at is not null,
  now(),
  now()
from auth_seed
on conflict (id) do update
set
  email = excluded.email,
  is_verified = excluded.is_verified,
  last_active_at = public.testers.last_active_at;
