# Supabase setup (Triple R Lending)

The full database is defined in [`schema_idempotent.sql`](./schema_idempotent.sql). Run it in the
SQL Editor on a fresh Supabase project. It creates all tables, triggers, views,
functions, and RLS policies used by the backend, and is safe to re-run.

---

## 1. Create the Supabase project

1. Go to <https://supabase.com/dashboard> and sign in.
2. **New project** → pick an organization, name (e.g. `triple-r`), a strong
   database password (save it), and the region closest to you (e.g. Singapore).
3. Wait until the project finishes provisioning.

## 2. Copy the API credentials

1. Open **Project Settings → API** (or **API Keys**).
2. Copy:
   - **Project URL** — looks like `https://abcdefgh.supabase.co`
   - **Publishable key** — starts with `sb_publishable_...`
     (the legacy **anon** key also works)
3. Put them in `backend/.env`:

```env
SUPABASE_URL=https://abcdefgh.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxxxxxx
PORT=3000
```

> Only the **publishable/anon** key belongs here. Never put the
> **secret/service_role** key in the backend or frontend — it bypasses RLS.
> `backend/.gitignore` already ignores `.env`.

## 3. Run the schema

1. In the dashboard open **SQL Editor → New query**.
2. Paste the **entire** contents of `backend/db/schema_idempotent.sql`.
3. Click **Run**.

The script is safe to run repeatedly: it creates missing objects, refreshes
functions/views/triggers/policies, and never deletes data.

> **Got `type "user_role" already exists`?**
> That means the schema was already installed. Just run the idempotent file again
> — it will skip what exists and finish the rest. If you need a clean slate, see
> [Resetting a failed run](#resetting-a-failed-run).

Verify it worked (new query):

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
order by table_name;
```

You should see: `activity_logs`, `area_verifications`, `areas`, `borrowers`,
`collectors`, `daily_drafts`, `loans`, `payments`, `profiles`, `slots`.

Also confirm RLS is on for every table:

```sql
select relname, relrowsecurity
from pg_class
where relnamespace = 'public'::regnamespace and relkind = 'r'
order by relname;
```

## 4. Create login users + profiles

Logins live in **Supabase Auth** (`auth.users`). App data lives in `profiles`,
which references the Auth user by the same UUID. **Both are required** — a user
with no profile row gets `403 User profile not found` on login.

For each user:

1. Go to **Authentication → Users → Add user**.
2. Enter email + password and tick **Auto Confirm User** (dev only).
3. Create the user, then copy the **User UID**.
4. In **SQL Editor**, create the profile:

```sql
insert into public.profiles (user_id, full_name, role)
values ('PASTE-AUTH-USER-UID-HERE', 'Juan Dela Cruz', 'manager')
on conflict (user_id) do update
  set full_name = excluded.full_name,
      role      = excluded.role;
```

- `role` must be exactly `manager` or `secretary` (the enum).
- Repeat with `secretary` for the secretary account.
- The backend only lets `manager` and `secretary` log in.

> Alternatively, the app could create users through
> `supabase.auth.admin.createUser()` using a secret key on the server only.
> For now, the dashboard is the simplest path.

## 5. Schedule the automatic jobs (optional but recommended)

The schema defines two functions that should run daily:

| Function | What it does |
| --- | --- |
| `apply_overdue_interest()` | Adds 20% overdue interest once, 5 days after the due date |
| `apply_auto_inactive(90)` | Marks fully-paid borrowers inactive after 90 days and frees their slots |

`pg_cron` is available on Supabase. In **SQL Editor**:

```sql
create extension if not exists pg_cron;

-- Times are UTC. 16:05 UTC = 00:05 Philippine time (UTC+8).
select cron.schedule(
  'triple-r-overdue-interest',
  '5 16 * * *',
  $$select public.apply_overdue_interest();$$
);

select cron.schedule(
  'triple-r-auto-inactive',
  '10 16 * * *',
  $$select public.apply_auto_inactive(90);$$
);
```

Check jobs:

```sql
select jobid, jobname, schedule, command from cron.job;
```

## 6. Start and test the backend

From `backend/`:

```powershell
npm run dev
```

Health check:

```powershell
Invoke-RestMethod http://localhost:3000/api/health
```

Log in with a user you created in step 4:

```powershell
$body = @{ email = "manager@example.com"; password = "your-password" } | ConvertTo-Json
$login = Invoke-RestMethod -Method Post `
  -Uri http://localhost:3000/api/auth/login `
  -ContentType "application/json" -Body $body

$login.data.user
$token = $login.data.session.access_token

Invoke-RestMethod -Uri http://localhost:3000/api/auth/me `
  -Headers @{ Authorization = "Bearer $token" }
```

Expected: `success: true`, the user with `role: "manager"`, and the `/me`
endpoint returning that user.

---

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `Missing Supabase environment variables` | Run from `backend/`, `.env` exists, and variables are named `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY`. |
| `401 Invalid Email or Password` | Wrong credentials, or the Auth user's email is not confirmed. |
| `403 User profile not found` | No row in `profiles` for that Auth user — see step 4. |
| `403 Your account is inactive` | `profiles.is_active` is `false`. |
| `403 Unauthorized role` | `profiles.role` is not `manager`/`secretary`. |
| `permission denied for table ...` | RLS/grants problem. Re-run the schema as the project owner in SQL Editor; make sure requests send the user's access token. |
| `verify_area` says only the Secretary can verify | The logged-in profile's role must be `secretary`. |
| `type "user_role" already exists` on re-run | The schema was already applied. Don't re-run; use the reset below if needed. |

### Resetting a failed run

**Destructive — deletes all data.** Use only on a fresh/dev project, then re-run
`backend/db/schema_idempotent.sql`.

```sql
drop schema public cascade;
create schema public;
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on schema public to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on tables    to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role;
```
