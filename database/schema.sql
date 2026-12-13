-- =====================================================================
-- Student Management Portal: Supabase schema (run once in SQL Editor)
-- Safe to re-run: uses IF NOT EXISTS / OR REPLACE / DROP IF EXISTS.
-- =====================================================================

-- ---------- 1. Tables ----------
create table if not exists public.user_profiles (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null unique references auth.users(id) on delete cascade,
  role        text not null default 'student' check (role in ('student', 'admin')),
  created_at  timestamptz not null default now()
);

create sequence if not exists public.student_registration_seq;

-- Example output: SMP-2026-00001 (the counter keeps increasing across years)
create or replace function public.generate_registration_number()
returns text language sql volatile as $$
  select 'SMP-' || to_char(now(), 'YYYY') || '-' ||
         lpad(nextval('public.student_registration_seq')::text, 5, '0');
$$;

create table if not exists public.students (
  id                   uuid primary key default gen_random_uuid(),
  registration_number  text not null unique default public.generate_registration_number(),
  first_name           text not null check (char_length(btrim(first_name)) between 1 and 60),
  surname              text not null check (char_length(btrim(surname)) between 1 and 60),
  address              text not null check (char_length(btrim(address)) between 8 and 300),
  phone_number         text not null check (phone_number ~ '^[+0-9 ()-]{10,20}$'),
  gender               text not null check (gender in ('Male', 'Female')),
  class                text not null check (class in ('JSS1','JSS2','JSS3','SS1','SS2','SS3')),
  -- Holds the STORAGE PATH of the passport (e.g. "<user_id>/passport-123.jpg").
  -- The API turns it into a short-lived signed URL. The bucket is private.
  passport_url         text not null,
  user_id              uuid not null unique references auth.users(id) on delete cascade,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  -- A passport path must live inside the student's own folder
  constraint passport_in_own_folder check (passport_url like (user_id::text || '/%'))
);

-- ---------- 2. Indexes ----------
-- Blocks accidental duplicates: same first name + surname + phone digits
create unique index if not exists students_identity_uniq
  on public.students (lower(btrim(first_name)), lower(btrim(surname)), regexp_replace(phone_number, '\D', '', 'g'));
create index if not exists students_class_idx   on public.students (class);
create index if not exists students_gender_idx  on public.students (gender);
create index if not exists students_created_idx on public.students (created_at desc);
create index if not exists students_names_idx   on public.students (lower(surname), lower(first_name));

-- ---------- 3. Helper functions and triggers ----------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_profiles where user_id = auth.uid() and role = 'admin');
$$;

-- Every new auth user gets a STUDENT profile. Admin is never assigned automatically.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_profiles (user_id, role) values (new.id, 'student')
  on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keeps updated_at current and stops students changing protected columns
-- through the public API keys. (The Express API uses the service role and
-- enforces its own field rules.)
create or replace function public.students_before_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.registration_number is distinct from old.registration_number
       or new.user_id    is distinct from old.user_id
       or new.first_name is distinct from old.first_name
       or new.surname    is distinct from old.surname
       or new.gender     is distinct from old.gender
       or new.class      is distinct from old.class
       or new.created_at is distinct from old.created_at then
      raise exception 'Only an administrator can change these fields.' using errcode = '42501';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists students_before_update on public.students;
create trigger students_before_update
  before update on public.students
  for each row execute function public.students_before_update();

-- One-query dashboard statistics (callable by the server only)
create or replace function public.get_student_stats()
returns json language sql stable as $$
  select json_build_object(
    'total',  count(*),
    'male',   count(*) filter (where gender = 'Male'),
    'female', count(*) filter (where gender = 'Female'),
    'junior', count(*) filter (where class in ('JSS1','JSS2','JSS3')),
    'senior', count(*) filter (where class in ('SS1','SS2','SS3')),
    'today',  count(*) filter (where created_at >= date_trunc('day', now())),
    'by_class', (select coalesce(json_object_agg(class, n), '{}'::json)
                 from (select class, count(*) as n from public.students group by class) t)
  )
  from public.students;
$$;
revoke execute on function public.get_student_stats() from public, anon, authenticated;
grant  execute on function public.get_student_stats() to service_role;

-- ---------- 4. Row Level Security ----------
alter table public.user_profiles enable row level security;
alter table public.students      enable row level security;

-- Belt and braces: clients can never write profiles or insert students directly
revoke all    on public.user_profiles from anon;
revoke insert, update, delete on public.user_profiles from authenticated;
revoke all    on public.students from anon;
revoke insert on public.students from authenticated;

drop policy if exists "profiles_select_own_or_admin" on public.user_profiles;
create policy "profiles_select_own_or_admin" on public.user_profiles
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists "students_select_own_or_admin" on public.students;
create policy "students_select_own_or_admin" on public.students
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists "students_update_own" on public.students;
create policy "students_update_own" on public.students
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "students_admin_update" on public.students;
create policy "students_admin_update" on public.students
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "students_admin_delete" on public.students;
create policy "students_admin_delete" on public.students
  for delete to authenticated
  using (public.is_admin());

-- ---------- 5. Storage: private passport bucket ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('passports', 'passports', false, 2097152, array['image/jpeg', 'image/png'])
on conflict (id) do update
  set public = false,
      file_size_limit = 2097152,
      allowed_mime_types = array['image/jpeg', 'image/png'];

-- Read-only for clients: a student sees their own folder, admins see all.
-- There are no insert/update/delete policies: uploads go through the API only.
drop policy if exists "passports_read_own_or_admin" on storage.objects;
create policy "passports_read_own_or_admin" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'passports'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin())
  );

-- ---------- 6. Table privileges ----------
-- Some projects do not give the server's role access to tables created in the SQL Editor.
-- RLS above still decides which rows signed-in users can see.
grant usage on schema public to service_role, authenticated;
grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all functions in schema public to service_role;
alter default privileges in schema public grant all on tables    to service_role;
alter default privileges in schema public grant all on sequences to service_role;

grant select, update, delete on public.students      to authenticated;
grant select                 on public.user_profiles to authenticated;
