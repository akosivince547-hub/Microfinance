# What Is Done — Progress Tracker

> **Living document.** You (the implementer) update this after every task.
> The plan and how-to live in [`what-we-do.md`](./what-we-do.md).
>
> **Last updated:** 2026-12-05

Status legend: ✅ done · 🟡 in progress / needs confirmation · ⚠️ needs fix ·
⬜ not started

---

## 1. Summary by phase

| # | Phase | Status | Notes |
|---|---|---|---|
| 0 | Repo & docs hygiene | 🟡 | Docs and folders exist; `npm run erd` fixed |
| 1 | Supabase project + schema | ✅ | Schema deployed; profiles and views verified |
| 2 | Auth end-to-end | ✅ | Login, `/me`, 401/403 cases verified in Postman |
| 3 | Backend core modules | 🟡 | Starting with `areas`; only `auth` and `health` exist |
| 4 | Frontend scaffold | ⬜ | `frontend/` is empty |
| 5 | Collection screens | ⬜ | |
| 6 | Reports & printing | ⬜ | |
| 7 | Borrower lifecycle | ⬜ | |
| 8 | Bulk import | ⬜ | |
| 9 | Logs & audit | ⬜ | |
| 10 | Testing & hardening | ⬜ | |
| 11 | Deployment | ⬜ | |

---

## 2. Detailed checklist

### Phase 0 — Repo & docs hygiene 🟡

- [x] Business docs created: `docs/system-workflow.md`
- [x] Borrower status doc: `docs/borrower-status.md`
- [x] Role flows: `docs/roles/manager-flow.md`, `docs/roles/secretary-flow.md`
- [x] Prototype analysis: `docs/prototype/how-it-works.md`
- [x] Plan and tracker: `docs/what-we-do.md`, `docs/what-is-done.md`
- [x] ERD files grouped under `backend/db/erd/`
- [x] **Fix `npm run erd`** (script path + schema lookup)
- [ ] Decide final home of the prototype file (currently
      `backend/db/docs/prototype/`, planned `docs/prototype/`)

### Phase 1 — Supabase project + schema ✅

- [x] Supabase project created
- [x] `backend/db/schema_idempotent.sql` run successfully
- [x] Manager Auth user created
- [x] Secretary Auth user created
- [x] Matching rows inserted in `profiles` with the correct role
- [x] Verified queries: `areas`, `slots`, `loans`, `v_loan_status`,
      `v_collector_form`

### Phase 2 — Auth end-to-end ✅

- [x] `POST /api/auth/login` implemented
- [x] `GET /api/auth/me` implemented
- [x] Bearer-token middleware implemented
- [x] Profile + role validation in service
- [x] Zod login validation
- [x] Login tested with the real manager account
- [x] Login tested with the real secretary account
- [x] Bad password returns 401
- [x] Inactive profile returns 403
- [x] `/me` works with a valid token and fails without one

### Phase 3 — Backend core modules 🟡

- [x] `health`
- [x] `auth`
- [ ] `areas`
- [ ] `collectors`
- [ ] `slots`
- [ ] `borrowers`
- [ ] `loans`
- [ ] `drafts`
- [ ] `verification` (RPC)
- [ ] `payments`
- [ ] `reports`
- [ ] `logs`

### Phase 4 — Frontend scaffold ⬜

- [ ] Stack chosen
- [ ] App created
- [ ] Routing + protected routes
- [ ] Login connected to backend
- [ ] Role-aware sidebar
- [ ] Session persistence + logout

### Phase 5 — Collection screens ⬜

- [ ] Area picker
- [ ] Borrower roster + search
- [ ] Draft entry (server-persisted)
- [ ] Counted-cash check
- [ ] Verify + lock

### Phase 6 — Reports & printing ⬜

- [ ] Daily collection summary
- [ ] Area report
- [ ] Monthly report
- [ ] Borrower payment history
- [ ] Print styles

### Phase 7 — Borrower lifecycle ⬜

- [ ] Add borrower (auto / choose slot)
- [ ] Reloan
- [ ] Reactivation
- [ ] Set inactive
- [ ] Status display

### Phase 8 — Bulk import ⬜

- [ ] Template
- [ ] Validation
- [ ] Preview
- [ ] Commit

### Phase 9 — Logs & audit ⬜

- [ ] Server-side logging
- [ ] Manager-only log screen

### Phase 10 — Testing & hardening ⬜

- [ ] Unique full name
- [ ] One payment per borrower per day
- [ ] Cash equals system total
- [ ] Lock after verification
- [ ] 5-day grace → Bad Account
- [ ] 20% overdue interest once
- [ ] 90-day inactive
- [ ] Role checks on every endpoint

### Phase 11 — Deployment ⬜

- [ ] Backend hosted + env vars
- [ ] Frontend hosted
- [ ] Production Supabase project

---

## 3. Progress log

| Date | Phase | What was done | By | Status |
|---|---|---|---|---|
| 2026-12-03 | — | Client uploaded workflow doc, user-flow drawio, borrower-status drawio | Client | ✅ |
| 2026-12-05 | 0 | Consolidated business docs created in `docs/` | Assistant | ✅ |
| 2026-12-05 | 0 | ERD files moved into `backend/db/erd/` | User | ✅ |
| 2026-12-05 | 0 | Prototype uploaded (`demo_updated125.html`) and analysed | Client / Assistant | ✅ |
| 2026-12-05 | 0 | Fixed `npm run erd` (script path + schema lookup); regenerates 10 tables, 21 relationships | Assistant | ✅ |
| 2026-12-05 | 2 | Auth verified in Postman: login, `/me`, 401 (bad/missing token), 403 (inactive) | User | ✅ |
| | | | | |

> Add a new row after each task. Keep it short: date, phase, one sentence.

---

## 4. Known issues / blockers

1. **Frontend is empty.** Nothing can be demonstrated in the UI yet.
2. **Prototype lives in `backend/db/docs/prototype/`.** The agreed docs home is
   `docs/prototype/`. Move it and update the path in
   `docs/prototype/how-it-works.md` when you are ready.
3. **Auth is untested end-to-end.** The code exists but has not been proven with
   real Supabase users.

---

## 5. How to update this file

1. After a task passes review, change `[ ]` to `[x]`.
2. Update the phase status in the summary table.
3. Add one row to the **Progress log**.
4. If something broke, add it to **Known issues**.
5. Update **Last updated** at the top.
