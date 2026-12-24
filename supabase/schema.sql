-- ============================================================================
-- ArogyaTrack — Menopause Follow-Up & Doctor Insights Database Schema
-- Target: Supabase (PostgreSQL)
-- Design:
--   - 1 Doctor -> Many Patients (profiles + patients)
--   - Visits track OP vitals, doctor advice, flexible expected follow-up,
--     and immutable frozen summaries once a visit cycle completes
--   - Medicines track prescribed courses (5/7/15 days, timing, food)
--   - Daily Logs enforce 1 check-in per patient per day with Telugu + English
--     text and flexible JSONB symptom ratings (0-3 scale)
--   - Reports table ready for future Lab/X-Ray uploads
--   - Strict Row-Level Security (RLS) on every table
-- ============================================================================

-- Private schema for internal RLS helper functions (not exposed via API)
create schema if not exists private;

-- ----------------------------------------------------------------------------
-- 1. PROFILES (Linked 1:1 to Supabase auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id             uuid primary key references auth.users(id) on delete cascade,
  role           text not null check (role in ('patient', 'doctor')),
  full_name      text not null,
  phone          text,
  preferred_lang text not null default 'en' check (preferred_lang in ('en', 'te')),
  created_at     timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ----------------------------------------------------------------------------
-- 2. PATIENTS (Personal Info, OP Background, 1 Doctor -> Many Patients)
-- ----------------------------------------------------------------------------
create table if not exists public.patients (
  id                  bigint generated always as identity primary key,
  user_id             uuid unique references auth.users(id) on delete set null,
  doctor_id           uuid references auth.users(id) on delete set null,
  patient_code        text unique,                       -- e.g. 'OP-2026-014' or ABHA ID
  aadhaar_last4       text check (aadhaar_last4 is null or aadhaar_last4 ~ '^[0-9]{4}$'),
  name                text not null,
  name_te             text,
  age                 smallint check (age > 0 and age < 130),
  gender              text not null default 'Female',
  phone               text,
  primary_concern     text not null default 'Menopause Follow-up',
  blood_group         text,
  height_cm           numeric(5, 1),
  allergies           text not null default 'None',
  existing_conditions text not null default 'None',
  preferred_lang      text not null default 'te' check (preferred_lang in ('en', 'te')),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists patients_user_id_idx on public.patients (user_id);
create index if not exists patients_doctor_id_idx on public.patients (doctor_id);

alter table public.patients enable row level security;

-- Helper: returns true if the logged-in user is this patient OR their assigned doctor
create or replace function private.can_access_patient(p_patient_id bigint)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.patients p
    where p.id = p_patient_id
      and (
        p.user_id = (select auth.uid())
        or p.doctor_id = (select auth.uid())
      )
  );
$$;

revoke execute on function private.can_access_patient(bigint) from public, anon, authenticated, service_role;

create policy patients_select_policy on public.patients
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or doctor_id = (select auth.uid())
  );

create policy patients_insert_policy on public.patients
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    or doctor_id = (select auth.uid())
  );

create policy patients_update_policy on public.patients
  for update to authenticated
  using (
    user_id = (select auth.uid())
    or doctor_id = (select auth.uid())
  )
  with check (
    user_id = (select auth.uid())
    or doctor_id = (select auth.uid())
  );

-- ----------------------------------------------------------------------------
-- 3. VISITS (OP Vitals, Advice, Flexible Follow-up, Immutable Past Summaries)
-- ----------------------------------------------------------------------------
create table if not exists public.visits (
  id                       bigint generated always as identity primary key,
  patient_id               bigint not null references public.patients(id) on delete cascade,
  visit_date               date not null default current_date,
  advised_followup_days    smallint check (advised_followup_days is null or advised_followup_days > 0),
  expected_next_visit_date date,                         -- Soft reminder only; not a hard cutoff
  status                   text not null default 'active' check (status in ('active', 'completed')),
  purpose                  text not null,
  doctor_advice            text,
  reports_discussed        text,
  vitals                   jsonb not null default '{}'::jsonb, -- e.g. {"weight_kg":64,"bp":"126/82","pulse":76,"rbs":102}
  summary_en               text,                         -- Factual English summary for doctor
  summary_te               text,                         -- Factual Telugu summary for patient
  summary_locked           boolean not null default false,
  summary_updated_at       timestamptz,
  created_by               uuid references auth.users(id) on delete set null,
  created_at               timestamptz not null default now()
);

create index if not exists visits_patient_id_idx on public.visits (patient_id);
create index if not exists visits_patient_date_idx on public.visits (patient_id, visit_date desc);

-- Ensure at most ONE active visit per patient at a time
create unique index if not exists visits_one_active_per_patient_idx
  on public.visits (patient_id)
  where (status = 'active');

-- Automatically close and lock the previous active visit when a new active visit is recorded
create or replace function private.close_previous_active_visit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'active' then
    update public.visits
    set status = 'completed',
        summary_locked = true
    where patient_id = new.patient_id
      and status = 'active';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_close_previous_active_visit on public.visits;
create trigger trg_close_previous_active_visit
  before insert on public.visits
  for each row
  execute function private.close_previous_active_visit();

-- Prevent overwriting frozen summaries on completed visits
create or replace function private.protect_locked_summary()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.summary_locked = true and (
    new.summary_en is distinct from old.summary_en
    or new.summary_te is distinct from old.summary_te
  ) then
    raise exception 'Cannot modify a locked historical visit summary.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_locked_summary on public.visits;
create trigger trg_protect_locked_summary
  before update on public.visits
  for each row
  execute function private.protect_locked_summary();

alter table public.visits enable row level security;

create policy visits_all_policy on public.visits
  for all to authenticated
  using ((select private.can_access_patient(patient_id)))
  with check ((select private.can_access_patient(patient_id)));

-- ----------------------------------------------------------------------------
-- 4. MEDICINES (Prescribed Courses Linked to Each Visit)
-- ----------------------------------------------------------------------------
create table if not exists public.medicines (
  id               bigint generated always as identity primary key,
  patient_id       bigint not null references public.patients(id) on delete cascade,
  visit_id         bigint not null references public.visits(id) on delete cascade,
  name             text not null,
  purpose          text,
  purpose_te       text,
  start_date       date not null default current_date,
  total_days       smallint not null check (total_days > 0),
  timing           text[] not null default '{}',         -- e.g. ARRAY['Morning','Night']
  food_instruction text,                                 -- e.g. 'After Food', 'Before Breakfast'
  created_at       timestamptz not null default now()
);

create index if not exists medicines_patient_id_idx on public.medicines (patient_id);
create index if not exists medicines_visit_id_idx on public.medicines (visit_id);

alter table public.medicines enable row level security;

create policy medicines_all_policy on public.medicines
  for all to authenticated
  using ((select private.can_access_patient(patient_id)))
  with check ((select private.can_access_patient(patient_id)));

-- ----------------------------------------------------------------------------
-- 5. DAILY_LOGS (1 Check-in Per Day Per Patient, Bilingual Text + JSONB Ratings)
-- ----------------------------------------------------------------------------
create table if not exists public.daily_logs (
  id            bigint generated always as identity primary key,
  patient_id    bigint not null references public.patients(id) on delete cascade,
  visit_id      bigint references public.visits(id) on delete set null, -- Nullable before first visit
  log_date      date not null default current_date,
  original_lang text not null default 'te' check (original_lang in ('en', 'te')),
  original_text text,
  english_text  text,
  symptoms      jsonb not null default '{}'::jsonb,      -- 0-3 scale: {"leg_pain":1,"hot_flashes":1,"bloating":0,"mood":0,"sleep":3,"energy":2}
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint daily_logs_one_per_day unique (patient_id, log_date)
);

create index if not exists daily_logs_patient_date_idx on public.daily_logs (patient_id, log_date desc);
create index if not exists daily_logs_visit_id_idx on public.daily_logs (visit_id);

alter table public.daily_logs enable row level security;

create policy daily_logs_all_policy on public.daily_logs
  for all to authenticated
  using ((select private.can_access_patient(patient_id)))
  with check ((select private.can_access_patient(patient_id)));

-- ----------------------------------------------------------------------------
-- 6. REPORTS (Future Lab & X-Ray PDF / Image Uploads)
-- ----------------------------------------------------------------------------
create table if not exists public.reports (
  id          bigint generated always as identity primary key,
  patient_id  bigint not null references public.patients(id) on delete cascade,
  visit_id    bigint references public.visits(id) on delete set null,
  title       text not null,                             -- e.g. 'Vitamin D3 & Thyroid Panel'
  report_type text not null default 'lab' check (report_type in ('lab', 'xray', 'scan', 'prescription', 'other')),
  file_path   text not null,                             -- Supabase Storage object path
  report_date date not null default current_date,
  notes       text,
  created_at  timestamptz not null default now()
);

create index if not exists reports_patient_id_idx on public.reports (patient_id);
create index if not exists reports_visit_id_idx on public.reports (visit_id);

alter table public.reports enable row level security;

create policy reports_all_policy on public.reports
  for all to authenticated
  using ((select private.can_access_patient(patient_id)))
  with check ((select private.can_access_patient(patient_id)));
