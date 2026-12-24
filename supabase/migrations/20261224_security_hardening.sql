-- ============================================================================
-- ArogyaTrack — Security & correctness hardening (applies on top of schema.sql)
-- Fixes IMP.md: C1, C2, C3, C6, H2, H3, H5, P7 + consent, access log, account deletion
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0. Baseline extras that existed live but not in schema.sql
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists consent_at timestamptz;
grant usage on schema private to authenticated;
grant execute on function private.can_access_patient(bigint) to authenticated;

-- ---------------------------------------------------------------------------
-- 1. C1 — profiles: role / id can never be changed from the browser
-- ---------------------------------------------------------------------------
drop policy if exists profiles_insert_own on public.profiles;
revoke all on public.profiles from anon;
revoke insert, update, delete on public.profiles from authenticated;
grant update (full_name, preferred_lang) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 2. C3 — patients: doctor_id, user_id, patient_code, phone are server-owned
-- ---------------------------------------------------------------------------
drop policy if exists patients_insert_policy on public.patients;
revoke all on public.patients from anon;
revoke insert, update, delete on public.patients from authenticated;
grant update (name, name_te, age, aadhaar_last4, primary_concern, blood_group,
              height_cm, allergies, existing_conditions, preferred_lang, updated_at)
  on public.patients to authenticated;

create unique index if not exists patients_phone_uidx on public.patients (phone) where phone is not null;

-- ---------------------------------------------------------------------------
-- 3. C2 — visits: summaries / status / lock are server-owned, no client delete
-- ---------------------------------------------------------------------------
drop policy if exists visits_all_policy on public.visits;
drop policy if exists visits_select on public.visits;
drop policy if exists visits_insert on public.visits;
drop policy if exists visits_update on public.visits;

create policy visits_select on public.visits for select to authenticated
  using ((select private.can_access_patient(patient_id)));

create policy visits_insert on public.visits for insert to authenticated
  with check (
    (select private.can_access_patient(patient_id))
    and (created_by is null or created_by = (select auth.uid()))
  );

create policy visits_update on public.visits for update to authenticated
  using ((select private.can_access_patient(patient_id)))
  with check ((select private.can_access_patient(patient_id)));

revoke all on public.visits from anon;
revoke insert, update, delete on public.visits from authenticated;
grant insert (patient_id, visit_date, advised_followup_days, expected_next_visit_date,
              purpose, doctor_advice, reports_discussed, vitals, created_by)
  on public.visits to authenticated;
grant update (purpose, doctor_advice, reports_discussed, vitals,
              advised_followup_days, expected_next_visit_date)
  on public.visits to authenticated;

-- ---------------------------------------------------------------------------
-- 4. H5 — never freeze an empty summary; locked rows can never be changed/unlocked
-- ---------------------------------------------------------------------------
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
           summary_locked = (summary_en is not null)
     where patient_id = new.patient_id
       and status = 'active';
  end if;
  return new;
end;
$$;

create or replace function private.protect_locked_summary()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.summary_locked = true and (
       new.summary_en is distinct from old.summary_en
    or new.summary_te is distinct from old.summary_te
    or new.summary_locked is distinct from old.summary_locked
  ) then
    raise exception 'Cannot modify a locked historical visit summary.';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Data integrity: related rows must belong to the same patient; clean JSON; sane sizes
-- ---------------------------------------------------------------------------
create or replace function private.assert_visit_belongs_to_patient()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.visit_id is not null and not exists (
    select 1 from public.visits v where v.id = new.visit_id and v.patient_id = new.patient_id
  ) then
    raise exception 'That visit does not belong to this patient.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_medicines_visit_check on public.medicines;
create trigger trg_medicines_visit_check before insert or update of visit_id, patient_id on public.medicines
  for each row execute function private.assert_visit_belongs_to_patient();

drop trigger if exists trg_daily_logs_visit_check on public.daily_logs;
create trigger trg_daily_logs_visit_check before insert or update of visit_id, patient_id on public.daily_logs
  for each row execute function private.assert_visit_belongs_to_patient();

drop trigger if exists trg_reports_visit_check on public.reports;
create trigger trg_reports_visit_check before insert or update of visit_id, patient_id on public.reports
  for each row execute function private.assert_visit_belongs_to_patient();

create or replace function private.symptoms_valid(s jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select pg_catalog.jsonb_typeof(s) = 'object'
     and not exists (
       select 1 from pg_catalog.jsonb_each(s) e
       where e.key not in ('leg_pain','hot_flashes','bloating','headache','mood','sleep','energy')
          or not (
               pg_catalog.jsonb_typeof(e.value) = 'null'
            or (pg_catalog.jsonb_typeof(e.value) = 'number' and e.value::text in ('0','1','2','3'))
          )
     );
$$;

alter table public.daily_logs drop constraint if exists daily_logs_symptoms_valid;
alter table public.daily_logs add constraint daily_logs_symptoms_valid check (private.symptoms_valid(symptoms));

alter table public.daily_logs drop constraint if exists daily_logs_text_len;
alter table public.daily_logs add constraint daily_logs_text_len
  check (char_length(coalesce(original_text, '')) <= 2000 and char_length(coalesce(english_text, '')) <= 2000);

alter table public.medicines drop constraint if exists medicines_text_len;
alter table public.medicines add constraint medicines_text_len
  check (char_length(name) <= 200 and char_length(coalesce(purpose, '')) <= 300 and total_days <= 365);

alter table public.visits drop constraint if exists visits_text_len;
alter table public.visits add constraint visits_text_len
  check (char_length(purpose) <= 500 and char_length(coalesce(doctor_advice, '')) <= 4000
         and char_length(coalesce(reports_discussed, '')) <= 1000);

alter table public.patients drop constraint if exists patients_text_len;
alter table public.patients add constraint patients_text_len
  check (char_length(name) <= 200 and char_length(coalesce(allergies, '')) <= 500
         and char_length(coalesce(existing_conditions, '')) <= 500
         and char_length(coalesce(primary_concern, '')) <= 200);

-- ---------------------------------------------------------------------------
-- 6. H3 — dates follow Indian time, not UTC
-- ---------------------------------------------------------------------------
alter table public.daily_logs alter column log_date set default ((now() at time zone 'Asia/Kolkata')::date);
alter table public.visits     alter column visit_date set default ((now() at time zone 'Asia/Kolkata')::date);
alter table public.medicines  alter column start_date set default ((now() at time zone 'Asia/Kolkata')::date);

-- ---------------------------------------------------------------------------
-- 7. H2 — collision-free patient codes
-- ---------------------------------------------------------------------------
create sequence if not exists public.patient_code_seq start 1001;
revoke all on sequence public.patient_code_seq from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 8. Sign-up trigger: patient-only, sequential OP id, consent timestamp
-- ---------------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := left(coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), 'Patient'), 200);
  v_phone text := nullif(new.raw_user_meta_data->>'phone', '');
  v_lang text := coalesce(new.raw_user_meta_data->>'preferred_lang', 'en');
  v_consent timestamptz := case when new.raw_user_meta_data->>'consent' = 'true' then now() end;
  v_patient_id bigint;
begin
  if v_lang not in ('en', 'te') then
    v_lang := 'en';
  end if;

  -- Public sign-ups are ALWAYS patients. Doctors are promoted manually by an admin.
  insert into public.profiles (id, role, full_name, phone, preferred_lang, consent_at)
  values (new.id, 'patient', v_name, v_phone, v_lang, v_consent)
  on conflict (id) do nothing;

  insert into public.patients (user_id, name, name_te, phone, patient_code, primary_concern, preferred_lang)
  values (
    new.id, v_name, v_name, v_phone,
    'OP-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYY') || '-' || lpad(nextval('public.patient_code_seq')::text, 5, '0'),
    'Menopause Follow-up', v_lang
  )
  on conflict (user_id) do nothing
  returning id into v_patient_id;

  if v_patient_id is not null then
    insert into public.visits (patient_id, status, purpose, doctor_advice, advised_followup_days, created_by)
    values (v_patient_id, 'active', 'Initial Menopause Follow-up',
            'Record daily symptoms and notes until next visit.', 15, new.id);
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- 9. Access log (who linked / viewed which patient)
-- ---------------------------------------------------------------------------
create table if not exists public.access_log (
  id         bigint generated always as identity primary key,
  actor_id   uuid references auth.users(id) on delete set null,
  patient_id bigint references public.patients(id) on delete cascade,
  action     text not null check (action in ('link', 'view')),
  created_at timestamptz not null default now()
);
create index if not exists access_log_patient_idx on public.access_log (patient_id, created_at desc);
create index if not exists access_log_actor_idx on public.access_log (actor_id);

alter table public.access_log enable row level security;
revoke all on public.access_log from anon, authenticated;
grant select on public.access_log to authenticated;

drop policy if exists access_log_patient_read on public.access_log;
create policy access_log_patient_read on public.access_log for select to authenticated
  using (exists (
    select 1 from public.patients p
    where p.id = access_log.patient_id and p.user_id = (select auth.uid())
  ));

-- ---------------------------------------------------------------------------
-- 10. C6 — safer doctor <-> patient linking
-- ---------------------------------------------------------------------------
create or replace function public.link_patient_by_phone_or_code(p_identifier text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text;
  v_clean text := trim(coalesce(p_identifier, ''));
  v_digits text := regexp_replace(v_clean, '[^0-9]', '', 'g');
  v_ids bigint[];
  v_patient_id bigint;
  v_current_doctor uuid;
begin
  if v_uid is null then
    raise exception 'Please sign in first.';
  end if;

  select role into v_role from public.profiles where id = v_uid;
  if v_role is distinct from 'doctor' then
    raise exception 'Only doctor accounts can link patients.';
  end if;

  if v_clean = '' then
    raise exception 'Enter a patient phone number or OP ID.';
  end if;

  select array_agg(id) into v_ids
  from public.patients
  where upper(patient_code) = upper(v_clean)
     or (length(v_digits) >= 10
         and right(regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g'), 10) = right(v_digits, 10));

  if v_ids is null then
    raise exception 'No patient found with that phone number or OP ID.';
  end if;
  if array_length(v_ids, 1) > 1 then
    raise exception 'More than one patient matched. Please use the OP ID instead.';
  end if;

  v_patient_id := v_ids[1];
  select doctor_id into v_current_doctor from public.patients where id = v_patient_id;

  if v_current_doctor is not null and v_current_doctor <> v_uid then
    raise exception 'This patient is already linked to another doctor.';
  end if;

  update public.patients set doctor_id = v_uid, updated_at = now() where id = v_patient_id;
  insert into public.access_log (actor_id, patient_id, action) values (v_uid, v_patient_id, 'link');

  return v_patient_id;
end;
$$;

revoke execute on function public.link_patient_by_phone_or_code(text) from public, anon;
grant execute on function public.link_patient_by_phone_or_code(text) to authenticated;

create or replace function public.log_patient_view(p_patient_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    return;
  end if;
  if not exists (select 1 from public.patients where id = p_patient_id and doctor_id = v_uid) then
    return;
  end if;
  if exists (
    select 1 from public.access_log
    where actor_id = v_uid and patient_id = p_patient_id and action = 'view'
      and created_at > now() - interval '10 minutes'
  ) then
    return;
  end if;
  insert into public.access_log (actor_id, patient_id, action) values (v_uid, p_patient_id, 'view');
end;
$$;

revoke execute on function public.log_patient_view(bigint) from public, anon;
grant execute on function public.log_patient_view(bigint) to authenticated;

-- ---------------------------------------------------------------------------
-- 11. Right to erasure: a patient can delete their own account and every record
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text;
begin
  if v_uid is null then
    raise exception 'Please sign in first.';
  end if;
  select role into v_role from public.profiles where id = v_uid;
  if v_role is distinct from 'patient' then
    raise exception 'Only patient accounts can be deleted here.';
  end if;

  delete from public.patients where user_id = v_uid;   -- cascades visits, medicines, daily_logs, reports, access_log
  delete from auth.users where id = v_uid;             -- cascades profiles
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------------------
-- 12. P7 — index advice
-- ---------------------------------------------------------------------------
create index if not exists visits_created_by_idx on public.visits (created_by);
drop index if exists public.visits_patient_id_idx;
