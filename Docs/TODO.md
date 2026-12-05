# TODO — Build Checklist

Actionable task list for building the real system. Tick items as you finish them,
then record the result in [`what-is-done.md`](./what-is-done.md).

**Legend:** `[ ]` todo · `[x]` done · 🔒 blocked · ⭐ start here
**Plan & teaching:** [`what-we-do.md`](./what-we-do.md)

---

## Phase 0 — Repo & docs hygiene

- [x] Business workflow docs created
- [x] Borrower status doc created
- [x] Manager / Secretary flow docs created
- [x] Prototype analysed
- [x] ERD files grouped in `backend/db/erd/`
- [x] Fix `npm run erd` script path in `backend/package.json`
- [x] Fix schema lookup path in `generate-erd.mjs` (`../schema_idempotent.sql`)
- [x] Run `npm run erd` and confirm it regenerates
- [ ] Move prototype from `backend/db/docs/prototype/` to `docs/prototype/`
- [ ] Update the prototype path in `docs/prototype/how-it-works.md`

---

## Phase 1 — Supabase project + schema ⭐

- [x] Create Supabase project
- [x] Save project URL + publishable key in `backend/.env`
- [x] Run `backend/db/schema_idempotent.sql` in the SQL Editor
- [x] Create Manager Auth user
- [x] Create Secretary Auth user
- [x] Insert Manager row in `profiles` with role `manager`
- [x] Insert Secretary row in `profiles` with role `secretary`
- [x] Query `areas`, `slots`, `loans` — confirm tables exist
- [x] Query `v_loan_status` — confirm status view works
- [x] Query `v_collector_form` — confirm collector form view works

**Done when:** schema runs clean and both profiles exist with the right roles.

---

## Phase 2 — Auth end-to-end

- [x] `POST /api/auth/login` code
- [x] `GET /api/auth/me` code
- [x] Bearer-token middleware code
- [x] Profile + role validation code
- [x] Start backend (`npm run dev`)
- [x] Log in as Manager — get a token
- [x] Log in as Secretary — get a token
- [x] Call `/api/auth/me` with the Manager token
- [x] Call `/api/auth/me` with the Secretary token
- [x] Bad password returns 401
- [x] Inactive profile returns 403
- [x] `/me` without token returns 401

**Done when:** both roles log in and `/me` behaves correctly.

---

## Phase 3 — Backend core modules

Build one module per task, each as `routes → controller → service → validator`.

- [ ] `areas` — list, create (manager), assign collector
- [ ] `collectors` — list, add, remove Reserve (manager)
- [ ] `slots` — list per area, free slots, next slot
- [ ] `borrowers` — list, add (unique name), set inactive
- [ ] `loans` — list, reloan, reactivation
- [ ] `drafts` — get/save drafts per area + date
- [ ] `verification` — call `verify_area` RPC
- [ ] `payments` — read-only history
- [ ] `reports` — daily / area / monthly queries
- [ ] `logs` — manager-only activity log
- [ ] Role checks on every route
- [ ] Zod validation on every write
- [ ] Map DB errors to API errors

**Done when:** every module is protected, validated, and testable with an HTTP client.

---

## Phase 4 — Frontend scaffold

- [ ] Choose stack (recommended: React + Vite)
- [ ] Create the frontend app
- [ ] Set up routing
- [ ] Build the login page
- [ ] Connect login to `POST /api/auth/login`
- [ ] Store and send the access token
- [ ] Add protected routes
- [ ] Build the role-aware sidebar
- [ ] Add session persistence on refresh
- [ ] Add logout

**Done when:** each role logs in and sees the correct menu.

---

## Phase 5 — Collection screens

- [ ] Area picker
- [ ] Borrower roster + search (name/account)
- [ ] Amount entry (blank = No Payment)
- [ ] Save drafts to the server
- [ ] Counted-cash input + difference display
- [ ] Disable Verify unless cash equals total
- [ ] Verify → lock area
- [ ] Reprint Collector Forms
- [ ] Confirm no balance changes before verify

**Done when:** one full area can be collected and verified.

---

## Phase 6 — Reports & printing

- [ ] Daily collection summary
- [ ] Area report (one page per date)
- [ ] Monthly report + per-area totals + DCA
- [ ] Borrower payment history
- [ ] Print styles (hide nav, blank numbered rows)
- [ ] Reports start from the go-live date

**Done when:** printed output matches the spec and the numbers match the DB.

---

## Phase 7 — Borrower lifecycle

- [ ] Add borrower — auto assign slot
- [ ] Add borrower — choose slot
- [ ] Reloan — same account/slot
- [ ] Reactivation — vacant or next slot
- [ ] Set Inactive — releases slot
- [ ] Status display: Active / Overdue / Bad Account / Fully Paid / Inactive
- [ ] Log every action

**Done when:** every transition in `borrower-status.md` works and is logged.

---

## Phase 8 — Bulk import

- [ ] Download CSV template
- [ ] Choose area (applies to all rows)
- [ ] Parse + validate rows (area, slot, name, loan, days)
- [ ] Preview valid vs skipped rows
- [ ] Confirm before saving
- [ ] All-or-nothing save
- [ ] Opening balance = remaining balance

**Done when:** a good file imports cleanly and a bad file explains every skip.

---

## Phase 9 — Logs & audit

- [ ] Server-side log writes (not browser)
- [ ] Add / reloan / reactivate / inactive / collector changes
- [ ] Log includes date, action, account, previous borrower, user
- [ ] Manager-only log screen
- [ ] Secretary blocked from logs (API + UI)

**Done when:** the Manager sees accurate entries and the Secretary cannot.

---

## Phase 10 — Testing & hardening

- [ ] Unique full name rejected
- [ ] One payment per borrower per day
- [ ] Counted cash must equal system total
- [ ] Verified area is locked
- [ ] 5-day grace → Bad Account
- [ ] 20% overdue interest applied once
- [ ] 90-day inactive after fully paid
- [ ] Role restrictions on every endpoint
- [ ] Empty states + error messages
- [ ] No secrets in git

**Done when:** every rule passes a manual test.

---

## Phase 11 — Deployment

- [ ] Backend hosted + env vars
- [ ] Frontend built + hosted
- [ ] Production Supabase project
- [ ] Backups enabled
- [ ] Smoke test the live app

**Done when:** both roles can use the live system.

---

## Notes

- One task at a time. Ask for the concept + steps before coding.
- After each task: tick it here **and** add a row in `what-is-done.md`.
- ⭐ Start at Phase 1 (Supabase), then Phase 2 (auth), then Phase 3 (`areas`).
