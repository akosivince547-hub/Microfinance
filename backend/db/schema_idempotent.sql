-- =====================================================================
-- Triple R Lending Corporation: database schema (IDEMPOTENT VERSION)
-- Safe to run multiple times. Creates whatever is missing and replaces
-- functions/views/triggers/policies. Existing data is NOT deleted.
--
-- This is the canonical schema and is safe to re-run.
-- Run the whole file in one go in the Supabase SQL Editor.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 0. Types
-- ---------------------------------------------------------------------
do $$
begin
  if to_regtype('public.user_role') is null then
    create type public.user_role as enum ('secretary', 'manager');
  end if;
  if to_regtype('public.borrower_status') is null then
    create type public.borrower_status as enum ('active', 'inactive');
  end if;
  if to_regtype('public.loan_type') is null then
    create type public.loan_type as enum ('imported', 'new', 'reloan', 'reactivation');
  end if;
  if to_regtype('public.log_action') is null then
    create type public.log_action as enum (
      'borrower_added', 'borrower_replaced', 'loan_reloaned', 'borrower_reactivated',
      'status_updated', 'collector_assigned', 'collector_reassigned', 'collector_removed');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. USERS (login is handled by Supabase Auth: auth.users)
-- ---------------------------------------------------------------------
create table if not exists profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  full_name   text        not null,
  role        user_role   not null,
  is_active   boolean     not null default true,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. AREAS AND COLLECTORS
-- ---------------------------------------------------------------------
create table if not exists collectors (
  collector_id uuid primary key default gen_random_uuid(),
  full_name    text        not null,
  is_removed   boolean     not null default false,
  created_at   timestamptz not null default now()
);

create table if not exists areas (
  area_id      uuid primary key default gen_random_uuid(),
  area_number  integer     not null unique check (area_number > 0),
  area_name    text generated always as ('AREA' || area_number::text) stored,
  collector_id uuid        unique references collectors (collector_id),
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. SLOTS (ACCOUNT NUMBERS) AND BORROWERS
-- ---------------------------------------------------------------------
create table if not exists borrowers (
  borrower_id    uuid primary key default gen_random_uuid(),
  full_name      text            not null,
  status         borrower_status not null default 'active',
  inactive_since date,
  created_at     timestamptz     not null default now()
);
create unique index if not exists uq_borrowers_full_name
  on borrowers (lower(btrim(regexp_replace(full_name, '\s+', ' ', 'g'))));
create index if not exists ix_borrowers_name_search on borrowers (lower(full_name) text_pattern_ops);
create index if not exists ix_borrowers_status      on borrowers (status);

create table if not exists slots (
  slot_id             uuid primary key default gen_random_uuid(),
  area_id             uuid    not null references areas (area_id),
  position            integer not null check (position >= 1),
  account_no          text    not null unique check (account_no ~ '^A[0-9]+-[0-9]+$'),
  current_borrower_id uuid    unique references borrowers (borrower_id),
  previous_borrower_id uuid   references borrowers (borrower_id),
  created_at          timestamptz not null default now(),
  unique (area_id, position)
);
create index if not exists ix_slots_area on slots (area_id);

-- ---------------------------------------------------------------------
-- 4. LOANS
-- ---------------------------------------------------------------------
create table if not exists loans (
  loan_id                     uuid primary key default gen_random_uuid(),
  borrower_id                 uuid         not null references borrowers (borrower_id),
  loan_type                   loan_type    not null,
  principal                   numeric(12,2) not null check (principal > 0),
  term_days                   integer      not null check (term_days >= 1),
  start_date                  date         not null,
  interest_rate               numeric(6,4)  generated always as (round(term_days / 30.0 * 0.10, 4)) stored,
  interest_amount             numeric(12,2) generated always as (round(principal * term_days / 30.0 * 0.10, 2)) stored,
  total_payable               numeric(12,2) generated always as (principal + round(principal * term_days / 30.0 * 0.10, 2)) stored,
  due_date                    date          generated always as (start_date + term_days) stored,
  opening_balance             numeric(12,2) not null check (opening_balance >= 0),
  current_balance             numeric(12,2) not null check (current_balance >= 0),
  overdue_interest            numeric(12,2) not null default 0 check (overdue_interest >= 0),
  overdue_interest_applied_on date,
  fully_paid_on               date,
  is_current                  boolean      not null default true,
  created_at                  timestamptz  not null default now(),
  unique (loan_id, borrower_id)
);
create unique index if not exists uq_loans_one_current_per_borrower on loans (borrower_id) where is_current;
create index if not exists ix_loans_due_date_open on loans (due_date) where is_current and current_balance > 0;

-- ---------------------------------------------------------------------
-- 5. COLLECTION AND PAYMENTS
-- ---------------------------------------------------------------------
create table if not exists daily_drafts (
  draft_id        uuid primary key default gen_random_uuid(),
  area_id         uuid          not null references areas (area_id),
  borrower_id     uuid          not null references borrowers (borrower_id),
  collection_date date          not null,
  amount          numeric(12,2) not null check (amount > 0),
  created_by      uuid          references profiles (user_id),
  created_at      timestamptz   not null default now(),
  unique (borrower_id, collection_date)
);
create index if not exists ix_drafts_area_day on daily_drafts (area_id, collection_date);

create table if not exists area_verifications (
  verification_id uuid primary key default gen_random_uuid(),
  area_id         uuid          not null references areas (area_id),
  collector_id    uuid          not null references collectors (collector_id),
  collection_date date          not null,
  system_total    numeric(12,2) not null check (system_total >= 0),
  counted_cash    numeric(12,2) not null,
  verified_by     uuid          not null references profiles (user_id),
  verified_at     timestamptz   not null default now(),
  check (counted_cash = system_total),
  unique (area_id, collection_date)
);

create table if not exists payments (
  payment_id      uuid primary key default gen_random_uuid(),
  verification_id uuid          not null references area_verifications (verification_id),
  loan_id         uuid          not null,
  borrower_id     uuid          not null references borrowers (borrower_id),
  payment_date    date          not null,
  amount          numeric(12,2) not null check (amount > 0),
  foreign key (loan_id, borrower_id) references loans (loan_id, borrower_id),
  unique (borrower_id, payment_date)
);
create index if not exists ix_payments_loan         on payments (loan_id);
create index if not exists ix_payments_verification on payments (verification_id);

-- ---------------------------------------------------------------------
-- 6. AUDIT LOG
-- ---------------------------------------------------------------------
create table if not exists activity_logs (
  log_id               uuid primary key default gen_random_uuid(),
  created_at           timestamptz not null default now(),
  action               log_action  not null,
  performed_by         uuid references profiles (user_id),
  area_id              uuid references areas (area_id),
  account_no           text,
  borrower_id          uuid references borrowers (borrower_id),
  previous_borrower_id uuid references borrowers (borrower_id),
  collector_id         uuid references collectors (collector_id),
  previous_collector_id uuid references collectors (collector_id),
  details              text
);
create index if not exists ix_logs_created on activity_logs (created_at desc);

-- ---------------------------------------------------------------------
-- 7. TRIGGERS
-- ---------------------------------------------------------------------
create or replace function app_role() returns user_role
language sql stable security definer set search_path = public as $$
  select role from profiles where user_id = auth.uid() and is_active
$$;

create or replace function set_slot_account_no() returns trigger
language plpgsql as $$
begin
  select 'A' || a.area_number::text || '-' || new.position::text
    into new.account_no
    from areas a where a.area_id = new.area_id;
  return new;
end $$;
drop trigger if exists trg_slots_account_no on slots;
create trigger trg_slots_account_no before insert on slots
  for each row execute function set_slot_account_no();

create or replace function block_number_changes() returns trigger
language plpgsql as $$
begin
  if tg_table_name = 'areas' then
    if new.area_number is distinct from old.area_number then
      raise exception 'An area number cannot be edited';
    end if;
  elsif tg_table_name = 'slots' then
    if new.account_no is distinct from old.account_no
        or new.area_id is distinct from old.area_id
        or new.position is distinct from old.position then
      raise exception 'An account number cannot be edited';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists trg_areas_lock_number on areas;
create trigger trg_areas_lock_number before update on areas
  for each row execute function block_number_changes();
drop trigger if exists trg_slots_lock_number on slots;
create trigger trg_slots_lock_number before update on slots
  for each row execute function block_number_changes();

create or replace function block_locked_rows() returns trigger
language plpgsql as $$
begin
  raise exception 'Verified records are locked and cannot be changed or deleted';
end $$;
drop trigger if exists trg_payments_locked on payments;
create trigger trg_payments_locked before update or delete on payments
  for each row execute function block_locked_rows();
drop trigger if exists trg_verifications_locked on area_verifications;
create trigger trg_verifications_locked before update or delete on area_verifications
  for each row execute function block_locked_rows();

create or replace function track_slot_holder() returns trigger
language plpgsql as $$
begin
  if old.current_borrower_id is not null and new.current_borrower_id is null then
    new.previous_borrower_id := old.current_borrower_id;
  end if;
  return new;
end $$;
drop trigger if exists trg_slots_holder on slots;
create trigger trg_slots_holder before update of current_borrower_id on slots
  for each row execute function track_slot_holder();

create or replace function track_fully_paid() returns trigger
language plpgsql as $$
begin
  if new.current_balance = 0 and old.current_balance > 0 then
    new.fully_paid_on := current_date;
  end if;
  return new;
end $$;
drop trigger if exists trg_loans_fully_paid on loans;
create trigger trg_loans_fully_paid before update of current_balance on loans
  for each row execute function track_fully_paid();

create or replace function log_collector_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'areas' then
    insert into activity_logs (action, performed_by, area_id, collector_id, previous_collector_id, details)
    values (case when old.collector_id is null then 'collector_assigned' else 'collector_reassigned' end::log_action,
            auth.uid(), new.area_id, new.collector_id, old.collector_id,
            case when new.collector_id is null then 'Area is now Vacant' else 'Collector assignment changed' end);
  else
    insert into activity_logs (action, performed_by, collector_id, details)
    values ('collector_removed', auth.uid(), new.collector_id, 'Collector removed (resigned)');
  end if;
  return new;
end $$;
drop trigger if exists trg_areas_log on areas;
create trigger trg_areas_log after update of collector_id on areas
  for each row when (old.collector_id is distinct from new.collector_id)
  execute function log_collector_change();
drop trigger if exists trg_collectors_log on collectors;
create trigger trg_collectors_log after update of is_removed on collectors
  for each row when (new.is_removed and not old.is_removed)
  execute function log_collector_change();

create or replace function log_slot_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.current_borrower_id is null and new.current_borrower_id is not null then
    insert into activity_logs (action, performed_by, area_id, account_no, borrower_id, previous_borrower_id)
    values (case when new.previous_borrower_id is not null
                  and new.previous_borrower_id <> new.current_borrower_id
                 then 'borrower_replaced' else 'borrower_added' end::log_action,
            auth.uid(), new.area_id, new.account_no, new.current_borrower_id, new.previous_borrower_id);
  elsif old.current_borrower_id is not null and new.current_borrower_id is null then
    insert into activity_logs (action, performed_by, area_id, account_no, borrower_id, details)
    values ('status_updated', auth.uid(), new.area_id, new.account_no, old.current_borrower_id, 'Slot is now vacant');
  end if;
  return new;
end $$;
drop trigger if exists trg_slots_log on slots;
create trigger trg_slots_log after update of current_borrower_id on slots
  for each row when (old.current_borrower_id is distinct from new.current_borrower_id)
  execute function log_slot_change();

-- ---------------------------------------------------------------------
-- 8. VIEWS
-- ---------------------------------------------------------------------
create or replace view v_loan_status with (security_invoker = true) as
select l.loan_id, l.borrower_id, l.due_date, l.current_balance,
       case when l.current_balance = 0               then 'Fully Paid'
            when current_date >= l.due_date + 5      then 'Bad Account'
            when current_date >= l.due_date          then 'Overdue'
            else 'Active' end as status
from loans l
where l.is_current;

create or replace view v_collectors with (security_invoker = true) as
select c.collector_id, c.full_name,
       case when c.is_removed then 'Removed'
            when exists (select 1 from areas a where a.collector_id = c.collector_id) then 'Assigned'
            else 'Reserve' end as status,
       (select a.area_name from areas a where a.collector_id = c.collector_id) as area_name
from collectors c;

create or replace view v_collector_form with (security_invoker = true) as
select a.area_number, a.area_name, coalesce(col.full_name, 'Vacant') as collector_name,
       s.position as list_no, s.account_no,
       b.full_name as borrower_name, l.current_balance, l.due_date, st.status
from slots s
join areas a            on a.area_id = s.area_id
left join collectors col on col.collector_id = a.collector_id
left join borrowers b   on b.borrower_id = s.current_borrower_id
left join loans l       on l.borrower_id = b.borrower_id and l.is_current
left join v_loan_status st on st.loan_id = l.loan_id;

-- ---------------------------------------------------------------------
-- 9. AUTOMATIC JOBS
-- ---------------------------------------------------------------------
create or replace function apply_overdue_interest() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update loans
     set overdue_interest            = round(current_balance * 0.20, 2),
         current_balance             = current_balance + round(current_balance * 0.20, 2),
         overdue_interest_applied_on = current_date
   where is_current and current_balance > 0
     and overdue_interest_applied_on is null
     and current_date >= due_date + 5;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function apply_auto_inactive(p_days integer default 90) returns integer
language plpgsql security definer set search_path = public as $$
declare ids uuid[]; n integer;
begin
  select array_agg(b.borrower_id) into ids
    from borrowers b
    join loans l on l.borrower_id = b.borrower_id and l.is_current
   where b.status = 'active' and l.current_balance = 0
     and l.fully_paid_on <= current_date - p_days;
  if ids is null then return 0; end if;
  update slots set current_borrower_id = null where current_borrower_id = any (ids);
  update borrowers set status = 'inactive', inactive_since = current_date where borrower_id = any (ids);
  n := array_length(ids, 1);
  return n;
end $$;

create or replace function verify_area(p_area_id uuid, p_date date, p_counted_cash numeric)
returns uuid language plpgsql as $$
declare v_total numeric(12,2); v_collector uuid; v_id uuid;
begin
  if app_role() <> 'secretary' then
    raise exception 'Only the Secretary can verify an area';
  end if;
  select collector_id into v_collector from areas where area_id = p_area_id;
  if v_collector is null then
    raise exception 'The area has no collector (Vacant)';
  end if;
  select coalesce(sum(amount), 0) into v_total
    from daily_drafts where area_id = p_area_id and collection_date = p_date;
  if p_counted_cash <> v_total then
    raise exception 'Counted cash (%) must equal the system total (%)', p_counted_cash, v_total;
  end if;
  insert into area_verifications (area_id, collector_id, collection_date, system_total, counted_cash, verified_by)
  values (p_area_id, v_collector, p_date, v_total, p_counted_cash, auth.uid())
  returning verification_id into v_id;
  insert into payments (verification_id, loan_id, borrower_id, payment_date, amount)
  select v_id, l.loan_id, d.borrower_id, d.collection_date, d.amount
    from daily_drafts d
    join loans l on l.borrower_id = d.borrower_id and l.is_current
   where d.area_id = p_area_id and d.collection_date = p_date;
  update loans l
     set current_balance = l.current_balance - d.amount
    from daily_drafts d
   where d.area_id = p_area_id and d.collection_date = p_date
     and l.borrower_id = d.borrower_id and l.is_current;
  delete from daily_drafts where area_id = p_area_id and collection_date = p_date;
  return v_id;
end $$;

-- ---------------------------------------------------------------------
-- 10. SECURITY (Row Level Security by role)
-- ---------------------------------------------------------------------
alter table profiles           enable row level security;
alter table collectors         enable row level security;
alter table areas              enable row level security;
alter table slots              enable row level security;
alter table borrowers          enable row level security;
alter table loans              enable row level security;
alter table daily_drafts       enable row level security;
alter table area_verifications enable row level security;
alter table payments           enable row level security;
alter table activity_logs      enable row level security;

revoke all on all tables in schema public from anon;
revoke delete on profiles, collectors, areas, slots, borrowers, loans, area_verifications, payments, activity_logs from authenticated;
revoke update on areas from authenticated;
grant  update (collector_id) on areas to authenticated;
grant  update (current_borrower_id) on slots to authenticated;

-- table-level read access; RLS policies below decide WHICH rows each role sees.
-- (default privileges may be absent after a "drop schema public cascade" reset,
--  so grant SELECT explicitly for current and future tables.)
grant  select on all tables in schema public to authenticated;
alter default privileges in schema public grant select on tables to authenticated;

-- write access for current and future tables; RLS policies below decide
-- WHO may insert/update (e.g. areas_add requires role 'manager').
grant  insert on all tables in schema public to authenticated;
alter default privileges in schema public grant insert on tables to authenticated;

drop policy if exists profiles_read      on profiles;
create policy profiles_read      on profiles for select to authenticated using (user_id = auth.uid() or app_role() = 'manager');
drop policy if exists profiles_manage    on profiles;
create policy profiles_manage    on profiles for all    to authenticated using (app_role() = 'manager') with check (app_role() = 'manager');

drop policy if exists collectors_read    on collectors;
create policy collectors_read    on collectors for select to authenticated using (true);
drop policy if exists collectors_add     on collectors;
create policy collectors_add     on collectors for insert to authenticated with check (app_role() = 'manager');
drop policy if exists collectors_update  on collectors;
create policy collectors_update  on collectors for update to authenticated using (app_role() = 'manager');

drop policy if exists areas_read         on areas;
create policy areas_read         on areas for select to authenticated using (true);
drop policy if exists areas_add          on areas;
create policy areas_add          on areas for insert to authenticated with check (app_role() = 'manager');
drop policy if exists areas_assign       on areas;
create policy areas_assign       on areas for update to authenticated using (app_role() in ('manager', 'secretary'));

drop policy if exists slots_read         on slots;
create policy slots_read         on slots for select to authenticated using (true);
drop policy if exists slots_add          on slots;
create policy slots_add          on slots for insert to authenticated with check (app_role() in ('manager', 'secretary'));
drop policy if exists slots_update       on slots;
create policy slots_update       on slots for update to authenticated using (app_role() in ('manager', 'secretary'));

drop policy if exists borrowers_read     on borrowers;
create policy borrowers_read     on borrowers for select to authenticated using (true);
drop policy if exists borrowers_add      on borrowers;
create policy borrowers_add      on borrowers for insert to authenticated with check (app_role() in ('manager', 'secretary'));
drop policy if exists borrowers_update   on borrowers;
create policy borrowers_update   on borrowers for update to authenticated using (app_role() in ('manager', 'secretary'));

drop policy if exists loans_read         on loans;
create policy loans_read         on loans for select to authenticated using (true);
drop policy if exists loans_add          on loans;
create policy loans_add          on loans for insert to authenticated with check (app_role() in ('manager', 'secretary'));
drop policy if exists loans_update       on loans;
create policy loans_update       on loans for update to authenticated using (app_role() in ('manager', 'secretary'));

drop policy if exists drafts_read        on daily_drafts;
create policy drafts_read        on daily_drafts for select to authenticated using (app_role() in ('manager', 'secretary'));
drop policy if exists drafts_manage      on daily_drafts;
create policy drafts_manage      on daily_drafts for all    to authenticated using (app_role() = 'secretary') with check (app_role() = 'secretary');

drop policy if exists verifications_read on area_verifications;
create policy verifications_read on area_verifications for select to authenticated using (app_role() in ('manager', 'secretary'));
drop policy if exists verifications_add  on area_verifications;
create policy verifications_add  on area_verifications for insert to authenticated with check (app_role() = 'secretary');

drop policy if exists payments_read      on payments;
create policy payments_read      on payments for select to authenticated using (app_role() in ('manager', 'secretary'));
drop policy if exists payments_add       on payments;
create policy payments_add       on payments for insert to authenticated with check (app_role() = 'secretary');

drop policy if exists logs_read          on activity_logs;
create policy logs_read          on activity_logs for select to authenticated using (app_role() = 'manager');
drop policy if exists logs_add           on activity_logs;
create policy logs_add           on activity_logs for insert to authenticated with check (app_role() in ('manager', 'secretary'));

commit;
