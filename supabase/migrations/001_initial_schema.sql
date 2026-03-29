create extension if not exists pgcrypto;
create extension if not exists pg_trgm;
create extension if not exists citext;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.testers (
  id uuid primary key default gen_random_uuid(),
  email citext not null unique,
  full_name text not null,
  display_name text not null,
  country text not null,
  preferred_language text not null check (preferred_language in ('en', 'ru', 'hi')),
  experience_level text not null check (experience_level in ('beginner', 'intermediate', 'advanced', 'professional')),
  testing_types text[] not null default '{}',
  devices jsonb not null default '[]'::jsonb,
  tools text[] not null default '{}',
  availability_hours text not null,
  timezone text not null,
  notification_prefs jsonb not null default '{}'::jsonb,
  xp integer not null default 0,
  level text not null default 'newbie',
  badges text[] not null default '{}',
  is_admin boolean not null default false,
  is_verified boolean not null default false,
  is_banned boolean not null default false,
  avatar_url text,
  profile_links jsonb,
  created_at timestamptz not null default now(),
  last_active_at timestamptz not null default now(),
  streak_days integer not null default 0,
  streak_last_date date
);

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_ru text not null,
  title_hi text not null,
  description_en text not null,
  description_ru text not null,
  description_hi text not null,
  platforms text[] not null default '{}',
  app_version text not null,
  testing_types text[] not null default '{}',
  priority text not null check (priority in ('critical', 'high', 'medium', 'low')),
  status text not null default 'draft' check (status in ('draft', 'active', 'completed', 'archived')),
  deadline timestamptz,
  max_testers integer,
  created_by uuid references public.testers(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.campaign_test_cases (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  title_en text not null,
  title_ru text not null,
  title_hi text not null,
  steps jsonb not null default '[]'::jsonb,
  order_index integer not null default 0
);

create table if not exists public.campaign_assignments (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  tester_id uuid not null references public.testers(id) on delete cascade,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'submitted', 'reviewed', 'accepted', 'rejected')),
  assigned_at timestamptz not null default now(),
  submitted_at timestamptz,
  notes text,
  unique (campaign_id, tester_id)
);

create table if not exists public.test_results (
  id uuid primary key default gen_random_uuid(),
  test_case_id uuid not null references public.campaign_test_cases(id) on delete cascade,
  tester_id uuid not null references public.testers(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  status text not null check (status in ('pass', 'fail', 'blocked', 'skipped')),
  actual_result text not null default '',
  attachments text[] not null default '{}',
  device_info jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now()
);

create table if not exists public.bugs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  severity text not null check (severity in ('blocker', 'critical', 'major', 'minor', 'cosmetic', 'suggestion')),
  platform text not null check (platform in ('ios', 'android', 'web')),
  category text not null check (category in ('game_flow', 'scoring', 'ui_ux', 'performance', 'crash', 'localization', 'security', 'accessibility', 'other')),
  steps_to_reproduce jsonb not null default '[]'::jsonb,
  expected_result text not null,
  actual_result text not null,
  reproducibility text not null check (reproducibility in ('always', 'sometimes', 'rare', 'once')),
  device_info jsonb not null default '{}'::jsonb,
  app_version text not null default 'unknown',
  environment jsonb not null default '{}'::jsonb,
  attachments text[] not null default '{}',
  tags text[] not null default '{}',
  status text not null default 'new' check (status in ('new', 'triaged', 'in_progress', 'fixed', 'verified', 'closed', 'wont_fix', 'duplicate', 'cannot_reproduce')),
  reporter_id uuid not null references public.testers(id) on delete cascade,
  assigned_to uuid references public.testers(id) on delete set null,
  duplicate_of uuid references public.bugs(id) on delete set null,
  upvote_count integer not null default 0,
  campaign_id uuid references public.campaigns(id) on delete set null,
  test_case_id uuid references public.campaign_test_cases(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_bugs_updated_at
before update on public.bugs
for each row
execute function public.set_updated_at();

create table if not exists public.bug_upvotes (
  bug_id uuid not null references public.bugs(id) on delete cascade,
  tester_id uuid not null references public.testers(id) on delete cascade,
  device_info jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (bug_id, tester_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  parent_type text not null check (parent_type in ('bug', 'campaign', 'announcement')),
  parent_id uuid not null,
  author_id uuid not null references public.testers(id) on delete cascade,
  body text not null,
  attachments text[] not null default '{}',
  is_pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_ru text not null,
  title_hi text not null,
  body_en text not null,
  body_ru text not null,
  body_hi text not null,
  type text not null check (type in ('release', 'campaign_launch', 'bug_fix', 'shoutout', 'general')),
  is_pinned boolean not null default false,
  created_by uuid references public.testers(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.xp_events (
  id uuid primary key default gen_random_uuid(),
  tester_id uuid not null references public.testers(id) on delete cascade,
  event_type text not null,
  xp_amount integer not null,
  reference_type text,
  reference_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.automation_scripts (
  id uuid primary key default gen_random_uuid(),
  tester_id uuid not null references public.testers(id) on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete set null,
  title text not null,
  language text not null check (language in ('javascript', 'python', 'java', 'swift', 'kotlin', 'other')),
  code text not null,
  version integer not null default 1,
  run_results jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_automation_scripts_updated_at
before update on public.automation_scripts
for each row
execute function public.set_updated_at();

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  tester_id uuid not null references public.testers(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  reference_type text,
  reference_id uuid,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists bugs_status_idx on public.bugs(status);
create index if not exists bugs_severity_idx on public.bugs(severity);
create index if not exists bugs_platform_idx on public.bugs(platform);
create index if not exists bugs_reporter_idx on public.bugs(reporter_id);
create index if not exists bugs_created_at_idx on public.bugs(created_at desc);
create index if not exists campaigns_status_idx on public.campaigns(status);
create index if not exists assignments_tester_idx on public.campaign_assignments(tester_id);
create index if not exists comments_parent_idx on public.comments(parent_type, parent_id, created_at desc);
create index if not exists testers_language_idx on public.testers(preferred_language);
create index if not exists testers_last_active_idx on public.testers(last_active_at desc);
create index if not exists notifications_tester_idx on public.notifications(tester_id, is_read, created_at desc);
create index if not exists bugs_title_trgm_idx on public.bugs using gin (title gin_trgm_ops);
create index if not exists bugs_actual_result_trgm_idx on public.bugs using gin (actual_result gin_trgm_ops);

create or replace function public.match_bug_titles(input_title text)
returns table (
  id uuid,
  title text,
  status text,
  severity text,
  similarity_score real
)
language sql
stable
as $$
  select
    bugs.id,
    bugs.title,
    bugs.status,
    bugs.severity,
    similarity(bugs.title, input_title) as similarity_score
  from public.bugs
  where similarity(bugs.title, input_title) > 0.15
  order by similarity_score desc, bugs.created_at desc
  limit 5;
$$;

create or replace function public.requester_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists(
    select 1
    from public.testers
    where id = auth.uid()
      and is_admin = true
      and is_banned = false
  );
$$;

create or replace function public.handle_new_tester()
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
    now(),
    now()
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_tester();

alter table public.testers enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_test_cases enable row level security;
alter table public.campaign_assignments enable row level security;
alter table public.test_results enable row level security;
alter table public.bugs enable row level security;
alter table public.bug_upvotes enable row level security;
alter table public.comments enable row level security;
alter table public.announcements enable row level security;
alter table public.xp_events enable row level security;
alter table public.automation_scripts enable row level security;
alter table public.notifications enable row level security;

create policy "testers are readable by everyone"
on public.testers for select
using (true);

create policy "testers insert own profile"
on public.testers for insert
with check (auth.uid() = id or public.requester_is_admin());

create policy "testers update own profile"
on public.testers for update
using (auth.uid() = id or public.requester_is_admin())
with check (auth.uid() = id or public.requester_is_admin());

create policy "admins manage testers"
on public.testers for all
using (public.requester_is_admin())
with check (public.requester_is_admin());

create policy "campaigns readable by everyone"
on public.campaigns for select
using (true);

create policy "admins manage campaigns"
on public.campaigns for all
using (public.requester_is_admin())
with check (public.requester_is_admin());

create policy "campaign test cases readable by everyone"
on public.campaign_test_cases for select
using (true);

create policy "admins manage campaign test cases"
on public.campaign_test_cases for all
using (public.requester_is_admin())
with check (public.requester_is_admin());

create policy "campaign assignments readable by everyone"
on public.campaign_assignments for select
using (true);

create policy "testers create own assignment"
on public.campaign_assignments for insert
with check (auth.uid() = tester_id or public.requester_is_admin());

create policy "testers update own assignment"
on public.campaign_assignments for update
using (auth.uid() = tester_id or public.requester_is_admin())
with check (auth.uid() = tester_id or public.requester_is_admin());

create policy "test results readable by everyone"
on public.test_results for select
using (true);

create policy "testers insert own test results"
on public.test_results for insert
with check (auth.uid() = tester_id or public.requester_is_admin());

create policy "testers update own test results"
on public.test_results for update
using (auth.uid() = tester_id or public.requester_is_admin())
with check (auth.uid() = tester_id or public.requester_is_admin());

create policy "bugs readable by everyone"
on public.bugs for select
using (true);

create policy "testers insert own bugs"
on public.bugs for insert
with check (auth.uid() = reporter_id or public.requester_is_admin());

create policy "testers update own bugs"
on public.bugs for update
using (auth.uid() = reporter_id or auth.uid() = assigned_to or public.requester_is_admin())
with check (auth.uid() = reporter_id or auth.uid() = assigned_to or public.requester_is_admin());

create policy "testers delete own bugs"
on public.bugs for delete
using (auth.uid() = reporter_id or public.requester_is_admin());

create policy "bug upvotes readable by everyone"
on public.bug_upvotes for select
using (true);

create policy "testers insert own bug upvotes"
on public.bug_upvotes for insert
with check (auth.uid() = tester_id or public.requester_is_admin());

create policy "testers delete own bug upvotes"
on public.bug_upvotes for delete
using (auth.uid() = tester_id or public.requester_is_admin());

create policy "comments readable by everyone"
on public.comments for select
using (true);

create policy "testers insert own comments"
on public.comments for insert
with check (auth.uid() = author_id or public.requester_is_admin());

create policy "testers update own comments"
on public.comments for update
using (auth.uid() = author_id or public.requester_is_admin())
with check (auth.uid() = author_id or public.requester_is_admin());

create policy "testers delete own comments"
on public.comments for delete
using (auth.uid() = author_id or public.requester_is_admin());

create policy "announcements readable by everyone"
on public.announcements for select
using (true);

create policy "admins manage announcements"
on public.announcements for all
using (public.requester_is_admin())
with check (public.requester_is_admin());

create policy "testers read own xp events"
on public.xp_events for select
using (auth.uid() = tester_id or public.requester_is_admin());

create policy "admins manage xp events"
on public.xp_events for all
using (public.requester_is_admin())
with check (public.requester_is_admin());

create policy "automation scripts readable by everyone"
on public.automation_scripts for select
using (true);

create policy "testers insert own automation scripts"
on public.automation_scripts for insert
with check (auth.uid() = tester_id or public.requester_is_admin());

create policy "testers update own automation scripts"
on public.automation_scripts for update
using (auth.uid() = tester_id or public.requester_is_admin())
with check (auth.uid() = tester_id or public.requester_is_admin());

create policy "testers delete own automation scripts"
on public.automation_scripts for delete
using (auth.uid() = tester_id or public.requester_is_admin());

create policy "testers read own notifications"
on public.notifications for select
using (auth.uid() = tester_id or public.requester_is_admin());

create policy "testers update own notifications"
on public.notifications for update
using (auth.uid() = tester_id or public.requester_is_admin())
with check (auth.uid() = tester_id or public.requester_is_admin());

create policy "admins manage notifications"
on public.notifications for all
using (public.requester_is_admin())
with check (public.requester_is_admin());

insert into storage.buckets (id, name, public, file_size_limit)
values ('qa-bug-attachments', 'qa-bug-attachments', true, 52428800)
on conflict (id) do nothing;

create policy "public can read qa bug attachments"
on storage.objects for select
using (bucket_id = 'qa-bug-attachments');

create policy "authenticated users upload qa bug attachments"
on storage.objects for insert
to authenticated
with check (bucket_id = 'qa-bug-attachments');

create policy "owners delete qa bug attachments"
on storage.objects for delete
to authenticated
using (bucket_id = 'qa-bug-attachments' and owner = auth.uid());
