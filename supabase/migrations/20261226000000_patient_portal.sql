-- Patient portal: account access for patients
-- Adds email + portal account link to patients, activation tokens,
-- and RLS policies so patients can read their own data.

-- 1. Extend patients table
alter table public.patients
  add column if not exists email text,
  add column if not exists patient_user_id uuid references auth.users(id) on delete set null;

create unique index if not exists patients_patient_user_id_unique
  on public.patients(patient_user_id)
  where patient_user_id is not null;

-- Allow doctors to update email (contact info)
grant update (email) on table public.patients to authenticated;

-- 2. Modify license trigger to skip non-clinical patient updates
-- (linking portal account or updating email must not require active license)
create or replace function public.enforce_active_test_license()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'update' and tg_table_name = 'patients' and
     new.nombre is not distinct from old.nombre and
     new.apellido is not distinct from old.apellido and
     new.document_type is not distinct from old.document_type and
     new.document_number is not distinct from old.document_number then
    return new;
  end if;
  if not exists (
    select 1 from public.test_licenses l
    where l.user_id = new.doctor_id
      and l.status = 'active'
      and (l.valid_until is null or l.valid_until >= (now() at time zone 'America/Lima')::date)
  ) then
    raise exception 'LICENSE_INACTIVE';
  end if;
  return new;
end;
$$;

-- 3. Activation tokens
create table if not exists public.patient_activation_tokens (
  id uuid primary key default gen_random_uuid(),
  token uuid not null unique default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '7 days'),
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists patient_activation_tokens_patient_idx
  on public.patient_activation_tokens(patient_id);

alter table public.patient_activation_tokens enable row level security;

revoke all on table public.patient_activation_tokens from anon, authenticated;
grant select, insert on table public.patient_activation_tokens to authenticated;

-- Doctors manage tokens for their own patients
create policy "doctors manage own activation tokens"
  on public.patient_activation_tokens for all to authenticated
  using (created_by = (select auth.uid()))
  with check (
    created_by = (select auth.uid()) and
    exists (
      select 1 from public.patients
      where id = patient_id and doctor_id = (select auth.uid())
    )
  );

-- 4. Patients read their own record
create policy "patients read own record"
  on public.patients for select to authenticated
  using (patient_user_id = (select auth.uid()));

-- 5. Patients read their own evaluations
create policy "patients read own evaluations"
  on public.evaluations for select to authenticated
  using (
    patient_id in (
      select id from public.patients
      where patient_user_id = (select auth.uid())
    )
  );

-- 6. Patients read their own evaluation links
create policy "patients read own links"
  on public.evaluation_links for select to authenticated
  using (
    patient_id in (
      select id from public.patients
      where patient_user_id = (select auth.uid())
    )
  );

-- 7. Secure function to validate an activation token (called by server via service role,
--    but also exposed to anon so the activation page can show the patient's name)
create or replace function public.get_patient_activation_token(p_token uuid)
returns table (patient_id uuid, nombre text, apellido text, has_account boolean)
language sql security definer set search_path = '' as $$
  select
    p.id,
    p.nombre,
    p.apellido,
    (p.patient_user_id is not null) as has_account
  from public.patient_activation_tokens t
  join public.patients p on p.id = t.patient_id
  where t.token = p_token
    and t.used_at is null
    and t.expires_at > now()
  limit 1
$$;

revoke execute on function public.get_patient_activation_token(uuid) from public, anon, authenticated;
grant execute on function public.get_patient_activation_token(uuid) to anon;
