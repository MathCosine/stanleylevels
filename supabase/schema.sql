-- Stanley Levels: database setup.
-- Paste this whole file into Supabase → SQL Editor → Run. Safe to run again.

create extension if not exists pgcrypto with schema extensions;

-- ---------- tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null,
  first_name text not null,
  role text not null check (role in ('student', 'tutor')),
  created_at timestamptz not null default now()
);

create table if not exists public.student_state (
  student_id uuid primary key references public.profiles (id) on delete cascade,
  xp integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.skill_progress (
  student_id uuid not null references public.profiles (id) on delete cascade,
  skill_id text not null,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'mastered', 'review')),
  streak integer not null default 0,
  review_stage integer not null default 0,
  next_review_at timestamptz,
  mastered_at timestamptz,
  first_mastered_at timestamptz,
  problems_done integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (student_id, skill_id)
);

create table if not exists public.module_access (
  student_id uuid not null references public.profiles (id) on delete cascade,
  module_id text not null,
  mode text not null default 'auto' check (mode in ('auto', 'open', 'locked')),
  primary key (student_id, module_id)
);

create table if not exists public.sessions (
  id uuid primary key,
  student_id uuid not null references public.profiles (id) on delete cascade,
  started_at timestamptz not null default now(),
  last_active_at timestamptz,
  ended_at timestamptz,
  active_seconds integer not null default 0,
  problems_done integer not null default 0,
  target integer not null default 20
);
create index if not exists sessions_student_started on public.sessions (student_id, started_at);

create table if not exists public.attempts (
  id uuid primary key,
  student_id uuid not null references public.profiles (id) on delete cascade,
  session_id uuid,
  problem_id uuid not null,
  skill_id text not null,
  template_id text not null,
  seed bigint not null,
  step integer not null default 0,
  step_count integer not null default 1,
  try_number integer not null default 1,
  question text,
  answer text,
  correct boolean not null,
  hints_used integer not null default 0,
  time_ms integer,
  mistake_code text,
  fast boolean not null default false,
  is_review boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists attempts_student_created on public.attempts (student_id, created_at);

create table if not exists public.report_notes (
  student_id uuid not null references public.profiles (id) on delete cascade,
  week_start date not null,
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (student_id, week_start)
);

-- ---------- who is the tutor ----------
create or replace function public.is_tutor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'tutor');
$$;

-- ---------- row level security ----------
alter table public.profiles enable row level security;
alter table public.student_state enable row level security;
alter table public.skill_progress enable row level security;
alter table public.module_access enable row level security;
alter table public.sessions enable row level security;
alter table public.attempts enable row level security;
alter table public.report_notes enable row level security;

drop policy if exists "read own or tutor" on public.profiles;
create policy "read own or tutor" on public.profiles for select to authenticated using (id = auth.uid() or public.is_tutor());

drop policy if exists "own or tutor" on public.student_state;
create policy "own or tutor" on public.student_state for all to authenticated
  using (student_id = auth.uid() or public.is_tutor()) with check (student_id = auth.uid() or public.is_tutor());

drop policy if exists "own or tutor" on public.skill_progress;
create policy "own or tutor" on public.skill_progress for all to authenticated
  using (student_id = auth.uid() or public.is_tutor()) with check (student_id = auth.uid() or public.is_tutor());

drop policy if exists "read own or tutor" on public.module_access;
create policy "read own or tutor" on public.module_access for select to authenticated using (student_id = auth.uid() or public.is_tutor());
drop policy if exists "tutor writes" on public.module_access;
create policy "tutor writes" on public.module_access for all to authenticated using (public.is_tutor()) with check (public.is_tutor());

drop policy if exists "read own or tutor" on public.sessions;
create policy "read own or tutor" on public.sessions for select to authenticated using (student_id = auth.uid() or public.is_tutor());
drop policy if exists "student inserts own" on public.sessions;
create policy "student inserts own" on public.sessions for insert to authenticated with check (student_id = auth.uid());
drop policy if exists "student updates own" on public.sessions;
create policy "student updates own" on public.sessions for update to authenticated using (student_id = auth.uid()) with check (student_id = auth.uid());

-- Attempts are a log: students can add, nobody can edit through the app.
drop policy if exists "read own or tutor" on public.attempts;
create policy "read own or tutor" on public.attempts for select to authenticated using (student_id = auth.uid() or public.is_tutor());
drop policy if exists "student inserts own" on public.attempts;
create policy "student inserts own" on public.attempts for insert to authenticated with check (student_id = auth.uid());

drop policy if exists "tutor only" on public.report_notes;
create policy "tutor only" on public.report_notes for all to authenticated using (public.is_tutor()) with check (public.is_tutor());

grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update on public.student_state, public.skill_progress, public.sessions to authenticated;
grant delete on public.skill_progress to authenticated;
grant select, insert, update, delete on public.module_access, public.report_notes to authenticated;
grant select, insert on public.attempts to authenticated;
revoke all on all tables in schema public from anon;

-- ---------- creating logins ----------
-- Usernames become username@stanleylevels.app inside Supabase (no email is sent).
-- Keep this domain the same as LOGIN_DOMAIN in js/config.js.
create or replace function public.create_app_user(p_username text, p_password text, p_role text, p_first_name text)
returns uuid
language plpgsql security definer set search_path = public, extensions, auth as $$
declare
  v_id uuid := gen_random_uuid();
  v_email text := lower(trim(p_username)) || '@stanleylevels.app';
begin
  if length(p_password) < 6 then raise exception 'Password must be at least 6 characters'; end if;
  if p_role not in ('student', 'tutor') then raise exception 'Role must be student or tutor'; end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    crypt(p_password, gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', jsonb_build_object('username', lower(trim(p_username))), now(), now(),
    '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true), 'email', now(), now(), now());
  insert into public.profiles (id, username, first_name, role) values (v_id, lower(trim(p_username)), p_first_name, p_role);
  return v_id;
end $$;

create or replace function public.set_app_password(p_username text, p_password text)
returns void
language plpgsql security definer set search_path = public, extensions, auth as $$
begin
  if length(p_password) < 6 then raise exception 'Password must be at least 6 characters'; end if;
  update auth.users set encrypted_password = crypt(p_password, gen_salt('bf')), updated_at = now()
  where email = lower(trim(p_username)) || '@stanleylevels.app';
  if not found then raise exception 'No such user'; end if;
end $$;

-- Only the SQL editor (database owner) may create users or change passwords.
revoke all on function public.create_app_user(text, text, text, text) from public, anon, authenticated;
revoke all on function public.set_app_password(text, text) from public, anon, authenticated;
