# What We Do — Plan & Teaching Guide

> **Living document.** This is the plan and the "how to" for building the real
> system. The person doing the work (you) follows it and ticks progress in
> [`what-is-done.md`](./what-is-done.md). I teach, explain, review, and answer
> questions — **you write the logic.**

---

## 1. How we work together

For every task we follow the same loop:

1. **Pick one task** from the plan below (small, finishable in one session).
2. I explain **what it is, why it exists, and how it fits** the system.
3. I give you **the steps and acceptance criteria** — not the finished code.
4. **You implement it** in your editor.
5. You show me the result or the error; **I review and coach** until it passes.
6. You mark it done in [`what-is-done.md`](./what-is-done.md) and we pick the next.

**Rules of engagement**

- I do not write or edit application logic. You do.
- I may read any file to review it, explain it, or point out bugs.
- I only edit documentation files (like these two) when you ask.
- One task at a time. No skipping ahead — each phase depends on the previous.
- If you get stuck for more than ~20 minutes, stop and ask. That is expected.

**What "done" means for a task:** it runs, it matches the spec, and you can
explain what you wrote. Not just "it compiles".

---

## 2. Current system map (what exists)

```
Microfinance_sys/
├── backend/                  Express + Supabase API
│   ├── server.js             app entry
│   ├── src/
│   │   ├── app.js            middleware + route wiring
│   │   ├── config/           supabase client factory
│   │   ├── middleware/       validate (zod), error handler
│   │   └── modules/
│   │       ├── auth/         login, /me, role check
│   │       └── health/       health check
│   └── db/
│       ├── schema_idempotent.sql   full schema (tables, triggers, RLS)
│       ├── SETUP.md                Supabase setup
│       └── erd/                    ERD + generator
├── frontend/                 (empty — to build)
└── docs/                     business + system docs
```

**Decided stack (from what is already installed):**

- Backend: Node + Express 5 (ES modules), Supabase JS, Zod, Helmet, rate limit.
- Database: PostgreSQL via Supabase (schema already written).
- Frontend: **to decide** (recommend React + Vite; see Phase 4).
- Auth: Supabase Auth; role stored in `profiles.role` (`manager` | `secretary`).

---

## 3. The phase plan

Status legend: ⬜ not started · 🟡 in progress · ✅ done · ⚠️ needs review

| # | Phase | Goal | Status |
|---|---|---|---|
| 0 | Repo & docs hygiene | Folders, ERD location, prototype reference | 🟡 |
| 1 | Supabase project + schema | Live database matching `schema_idempotent.sql` | ✅ |
| 2 | Auth end-to-end | Real manager/secretary can log in | ✅ |
| 3 | Backend core modules | CRUD + rules for areas, collectors, slots, borrowers, loans | 🟡 |
| 4 | Frontend scaffold | React app, login, role-based shell | ⬜ |
| 5 | Collection screens | Daily collection, drafts, cash, verify | ⬜ |
| 6 | Reports & printing | Area report, daily summary, monthly | ⬜ |
| 7 | Borrower lifecycle | Add, reloan, reactivation, inactive | ⬜ |
| 8 | Bulk import | CSV preview + save | ⬜ |
| 9 | Logs & audit | Manager-only activity log | ⬜ |
| 10 | Testing & hardening | Rules verified, errors handled | ⬜ |
| 11 | Deployment | Backend + frontend live | ⬜ |

> We only start a phase when the previous one is ✅. Within a phase we do one
> small task at a time.

---

## 4. Phase details (what you will learn and build)

### Phase 0 — Repo & docs hygiene 🟡

**Learn:** project layout, why business docs and code are separated.

**Do:**

- Confirm the final folder layout (see the system map above).
- Decide where the prototype file lives (`docs/prototype/` is the agreed place).
- Confirm `backend/db/erd/` is the ERD home and `npm run erd` still works.

**Acceptance:** the tree is clean, no duplicate docs, `npm run erd` regenerates
the diagram.

---

### Phase 1 — Supabase project + schema ✅

**Learn:** how Supabase hosts Postgres; what the SQL file creates (tables,
triggers, views, RLS, functions).

**Do:**

- Follow `backend/db/SETUP.md` to create the project and run
  `schema_idempotent.sql`.
- Create two Auth users (manager@…, secretary@…) and insert their rows in
  `profiles` with the matching role.
- Run a few `select` queries to confirm tables and `v_loan_status` work.

**Acceptance:** schema runs with no errors; two profiles exist with roles; you can
query `areas`, `slots`, `loans`, `v_collector_form`.

**Ask me:** how RLS works, what each trigger does, why `security definer` is used.

---

### Phase 2 — Auth end-to-end ✅

**Learn:** JWT bearer tokens, how `authenticate` validates them, role checks.

**Do:**

- Start the backend and call `POST /api/auth/login` with each user.
- Call `GET /api/auth/me` with the returned access token.
- Confirm a bad password returns 401 and an inactive profile returns 403.

**Acceptance:** both roles log in; `/me` returns the right profile; errors are
correct. No secrets in git.

**Ask me:** why the session is returned to the client, how the frontend should
store it, why we never use the service-role key.

---

### Phase 3 — Backend core modules 🟡

**Learn:** the module pattern already used by `auth/`:
`routes → controller → service → validator`, plus shared middleware.

**Do (one module per task):**

1. `areas` — list, create (manager), assign collector.
2. `collectors` — list, add, remove Reserve.
3. `slots` — list per area, free slots.
4. `borrowers` — list, add (unique name), set inactive.
5. `loans` — list, reloan, reactivation, status.
6. `drafts` — get/save drafts per area+date.
7. `verification` — call the `verify_area` RPC.
8. `payments` — read-only history.
9. `reports` — daily/area/monthly queries.

**Acceptance per module:** routes protected, Zod validation, correct status codes,
business rules enforced (manager vs secretary), and you can test it with curl or
an HTTP client.

**Ask me:** how to structure a service, when to use an RPC vs a table query, how
to map DB errors to API errors.

---

### Phase 4 — Frontend scaffold ⬜

**Learn:** choosing a frontend stack, routing, auth state, role-based layout.

**Do:**

- Decide the stack (recommended: **React + Vite**).
- Create the app shell: login page, token storage, protected routes.
- Build the role-aware sidebar from `docs/roles/*.md`.
- Connect login to `POST /api/auth/login`.

**Acceptance:** you can log in as each role; the menu changes per role; refresh
keeps the session; logout clears it.

**Ask me:** token storage trade-offs, route guards, how to share the API client.

---

### Phase 5 — Collection screens ⬜

**Learn:** forms, optimistic vs server state, the draft → verify lifecycle.

**Do:**

- Area picker → borrower roster → amount entry.
- Save drafts (persist on the server, not local state).
- Counted-cash check and enable Verify only when equal.
- Call verification; lock the area after success.

**Acceptance:** matches `docs/system-workflow.md` §3–§4; no balance changes before
verify (the real system must not copy the prototype's early balance update).

**Ask me:** how to handle stale totals, double submits, and locked areas.

---

### Phase 6 — Reports & printing ⬜

**Learn:** query design, print CSS, per-date grouping.

**Do:**

- Daily collection summary.
- Area report (one page per date).
- Monthly report with per-area totals and DCA.
- Borrower payment history.

**Acceptance:** numbers match the DB; printing hides navigation; vacant rows print
blank with numbers.

---

### Phase 7 — Borrower lifecycle ⬜

**Learn:** state transitions and audit.

**Do:**

- Add borrower with auto/choose slot.
- Reloan (same slot).
- Reactivation (vacant/next slot, not guaranteed old).
- Inactive (releases slot).
- Status view: Active / Overdue / Bad Account / Fully Paid / Inactive.

**Acceptance:** matches `docs/borrower-status.md`; every action is logged.

---

### Phase 8 — Bulk import ⬜

**Learn:** file parsing, validation, preview-then-commit.

**Do:**

- CSV/Excel template.
- Validate area, slot vacancy, unique name, loan/days.
- Preview valid vs skipped rows; save only on confirm.

**Acceptance:** all-or-nothing per the spec; bad rows explained; no partial saves.

---

### Phase 9 — Logs & audit ⬜

**Learn:** append-only logging, who/what/when.

**Do:**

- Write logs from the server (not the browser) for add, reloan, reactivation,
  inactive, collector changes.
- Manager-only log screen.

**Acceptance:** Secretary cannot read logs; entries include user and timestamp.

---

### Phase 10 — Testing & hardening ⬜

**Do:**

- Test each business rule: unique name, one payment/day, cash must match, lock
  after verify, 5-day grace, 20% once, 90-day inactive.
- Handle errors and empty states.
- Check role restrictions on every endpoint.

---

### Phase 11 — Deployment ⬜

**Do:**

- Backend hosting + env vars.
- Frontend build + hosting.
- Supabase production project + backups.

---

## 5. Next step (pick one)

Recommended order right now:

1. **Phase 1** — get the schema live in Supabase and create the two users.
2. **Phase 2** — prove login works end-to-end.
3. **Phase 3** — start the `areas` module.

Tell me which phase you are on, and I will give you the first task, the concept
behind it, and the acceptance checklist. Then you code it.

---

## 6. Open decisions

- [ ] Frontend stack: React + Vite vs something else.
- [ ] Where the prototype file finally lives.
- [ ] Whether the backend returns the Supabase session directly or uses httpOnly
      cookies.
- [ ] File storage for bulk imports (upload vs paste).
