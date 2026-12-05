# Prototype — How It Works

**File:** `backend/db/docs/prototype/demo_updated125.html` (≈295 KB, single file)
**Type:** self-contained static HTML + CSS + vanilla JavaScript prototype
**Run:** open the file directly in a browser. No build step, server or database
required.

> This is a **demo/prototype**, not the production app. It uses a browser-side
> fake store and a client-side login so the screens and flows can be walked
> through. See [Limitations](#limitations--gaps-vs-the-real-system).

---

## 1. Architecture at a glance

```mermaid
flowchart LR
    B[Browser] -->|opens| H[demo_updated125.html]
    H --> UI[HTML/CSS screens]
    H --> JS[Vanilla JS logic]
    JS -->|reads/writes| LS[(localStorage)]
    JS -->|role only| SS[(sessionStorage)]
    JS -->|no calls| X[No backend / no Supabase]
```

- **One file** contains the markup, styles and all logic (≈2,700 lines).
- **No API/backend calls** — `fetch`/`supabase` are absent. Everything runs in the
  browser.
- **Persistence is `localStorage`**, so data survives a page reload on the same
  browser only.
- **Role is `sessionStorage`** (`trlRole` = `manager` | `secretary`).

### Storage keys

| Key | Contents |
|---|---|
| `reynaldoFinancePrototypeV23` | Main dataset: `areas[]` with nested `borrowers[]` and each borrower's `history[]` |
| `reynaldoFinanceAuditV37` | Audit trail entries for borrower/area changes |
| `trlLogsV1` | Log page entries (add, reloan, reactivation, inactive, automatic) |
| `reynaldoReloanDemoSeedV1` | One-time flag for demo reloan/reactivation records |
| `sessionStorage.trlRole` | Logged-in role |

---

## 2. Login and roles

- Login screen with two hardcoded demo accounts:
  - Manager — `manager` / `manager123`
  - Secretary — `secretary` / `secretary123`
- On success the role is stored in `sessionStorage` and the page reloads.
- `body[data-role=...]` drives UI visibility:
  - **Secretary** sees: Dashboard, Daily collection, Daily collection summary,
    Monthly / Area reports, Borrower List, Reloan, Reactivation, Add borrower,
    Bulk import, Collector Assignment.
  - **Manager** sees: Dashboard (manager variant), Daily collection (view only),
    Daily summary, Area & collector management, Add area/collector, Borrower
    tasks, Reports, **Logs**.
- Role gating is **CSS/JS only** (`display:none`, disabled inputs, wrappers that
  intercept actions). It is *not* security — anyone can edit the page or
  `localStorage`.

### Manager view-only enforcement

- `stagePaymentDraft` and `verifySelected` are replaced with a "View only"
  toast/notice for the manager.
- Payment inputs are made `readOnly` and cash-verification controls are hidden.
- The Logs page is hidden from the Secretary and blocked in the `go()` router.

---

## 3. Data model (in the browser)

```
areas[]
└── area { id, name, collector, status, verified, cashCount, assignmentStart,
         borrowers[] }
    └── borrower {
          id, name, borrowerNo / serialNumber / slotNumber,   // account A<area>-<slot>
          active, lifecycleStatus, reloanStatus, waitingSince,
          loanAmount, interestRate, interestAmount, totalPayable,
          balance, repaymentDays, dueDate,
          payment, entered, draftPayment, draftEntered, draftCommitted,
          overdueInterest, overdueInterestApplied,
          history[], assignmentHistory[]
        }
```

- **Account number** = `A<area>-<slot>` (e.g. `A1-7`), derived from area id and
  slot number.
- **`history[]`** holds payments: `{date, amount, balance, note, areaId,
  collector, borrowerName, borrowerId, verified}`.
- Seed data creates **12 areas**, each topped up with sample borrowers (up to 260
  per area) and a few labeled demo reloan/reactivation records.

---

## 4. Screens and what they do

| Screen (`id`) | Role | Purpose |
|---|---|---|
| `dashboard` | both | Manager: totals, collection chart, Today's Operation (view-only). Secretary: collection status cards, area list, collection trend |
| `collection` | both (Manager view-only) | Pick an area → search borrower → enter payments → submit entries → enter counted cash → verify & lock |
| `reports` | both | Daily collection summary for a chosen date, with verification flag |
| `monthlyCollection` | both | Monthly report: total collections per area (DCA = area monthly total ÷ distinct collection days) |
| `areaCollectionReport` | both | Area report for a date or range, preview + print |
| `borrowerHistory` | both | Individual borrower payment history, date filters, assignment history |
| `borrowerList` | both | Borrowers in slot order with balance, due date, status overview |
| `reloan` | both | Fully paid borrowers → new loan on the same account/slot |
| `reactivation` | both | Inactive/waiting borrowers → new loan on a vacant/next slot |
| `collector` | Manager | Area & collector management, slot grid, roster, add area/collector |
| `assignment` | both (Manager operational) | Assign/reassign collectors to areas |
| `logs` | Manager only | Audit log of borrower/collector actions |

Bulk import is a modal (`mgrImportStart`), not a page.

---

## 5. Core flow: daily collection and verification

```mermaid
flowchart TD
    A[Open Daily collection] --> B[Choose area]
    B --> C[Search borrower by name / No. / account]
    C --> D[Enter amount<br/>blank = No Payment]
    D --> E[Draft saved on change<br/>localStorage]
    E -->|more borrowers| C
    E --> F[Finish area entries<br/>submitArea]
    F --> G[Area status = For verification]
    G --> H[Enter counted cash]
    H --> I{counted == system total?}
    I -->|No| J[Verify disabled<br/>show difference]
    J --> H
    I -->|Yes| K[Verify and lock area]
    K --> L[Status = Verified<br/>payments marked verified<br/>inputs locked]
    L --> M[Print area report unlocked]
```

### What the code actually does

- **Drafting** — `stagePaymentDraft(id, value)` stores `draftPayment` and
  `draftEntered`, **without** touching the balance. Saving happens on `change`,
  so leaving the page keeps drafts.
- **Finishing entries** — `submitArea()` treats any untouched borrower as
  `No Payment`, writes `payment`, marks entries `draftCommitted`, **subtracts the
  amount from `balance`**, appends a history row with
  `verified: false`, and sets the area to `For verification`.
- **Cash check** — `checkCash()` compares counted cash with `total(a)` (sum of
  drafts/payments) and enables **Verify** only when the difference is 0 (within
  ₱0.009).
- **Verify** — `verifySelected()` re-checks the total, commits any remaining
  uncommitted drafts, sets every history row for that date to `verified: true`,
  sets area `status = Verified` / `verified = true`, and locks the inputs.
- **Reprint** — `Print Collector Forms` calls `applyOverdueInterest()` first, then
  builds the forms.

> ⚠️ **Deviation from spec:** the Word spec says *“nothing is saved to the
> database until the area is verified.”* In the prototype, `submitArea()` already
> reduces `balance` and writes a history row (marked unverified) **before** cash
> verification. Only the `verified` flag changes at verify time.

---

## 6. Loan, status and slot rules as implemented

| Rule | Implementation |
|---|---|
| Interest = `(days/30) × 10%` | `interest = round(loan * days/30 * 0.10, 2)` in add/reloan/import |
| Total payable = principal + interest | `totalPayable` / `balance` |
| Due date = start + days | `due = today + days` |
| Active / Overdue / Bad Account / Fully Paid | `dueInfo(b)`: balance ≤ 0 → Fully paid; else due date passed → Bad Account after +5 days, else Overdue, else Active |
| 20% overdue interest, once | `applyOverdueInterest()` on print/load: when `today ≥ dueDate + 5`, adds 20% and sets a one-time flag |
| Inactive after 90 days | `applyAutoInactive()`: fully paid, no reloan status, `≥ 90` days since **due date** |
| One person, one loan (global unique name) | `saveNewBorrower` wrapper rejects a name that exists in **any** area |
| Duplicate name on import | per-area check in the CSV validator |
| Account number assigned, not edited | `nextAccount()` picks the lowest free slot or appends; field is `readOnly` |
| Vacant slot reuse | `freeSlots()` / slot picker; `chooseSlotForArea` wrapper |
| Collector add/assign/remove | Manager modals; reassignment moves the collector and frees the source area |
| Bulk import | CSV with header; validates area, slot vacancy, duplicate names, loan/days; previews valid vs skipped; imports into one area |
| Logs | `addLog` for add/reloan/reactivation/inactive; Manager-only page |
| Manager view-only | payment functions replaced; inputs read-only; verification hidden |

---

## 7. Other notable implementations

- **Status overview** — donut/legend counts computed by `borrowerStatusOf()`.
- **Collector form printing** — builds 150-number red-card sheets
  (`SLOT_CAP = 600`, 4 sheets), vacant slots print blank numbered rows, rows are
  colour-coded (Active, Overdue, Bad Account, Fully Paid).
- **Area report** — preview dialog; each collection date on its own page; print
  and download.
- **Borrower payment history** — search, per-borrower ledger, date filters,
  assignment history.
- **Monthly report** — fixed company address, per-area totals, DCA (daily
  collection average).
- **Collection trend** — inline SVG bar chart by today/week/month/quarter/year.

---

## 8. Limitations / gaps vs the real system

| Area | Prototype | Production need |
|---|---|---|
| Auth | Hardcoded client-side accounts, `sessionStorage` role | Supabase Auth with real accounts and server-side role checks |
| Authorization | CSS/JS hiding and function overrides | RLS policies + server enforcement (see `backend/db/schema_idempotent.sql`) |
| Data | `localStorage`, per browser, capped (~5 MB) | PostgreSQL/Supabase |
| Concurrency | Single browser, no locking | Transactions; `verify_area()` in the DB |
| Verification timing | Balance drops at *submit*, verified flag at *verify* | Apply payments only inside `verify_area()` |
| Inactive timing | 90 days since **due date** | 90 days since **fully paid date** (`fully_paid_on`) |
| Interest | 10% per 30 days, 20% overdue | same rules, but server-calculated |
| Unique name | global in add-borrower, per-area in import | global unique (as schema does) |
| Security | Date/role logic trusts the browser | server timestamps, audit log with `auth.uid()` |
| Scale | 260 sample borrowers/area | real data volume |

---

## 9. How to review it

1. Open `backend/db/docs/prototype/demo_updated125.html` in a browser.
2. Log in as `secretary` / `secretary123` and walk **Daily collection → enter
   amounts → finish → counted cash → verify**.
3. Log out, log in as `manager` / `manager123` to see the view-only dashboard,
   area/collector management, assignment and Logs.
4. Use the browser devtools (Application → Local Storage) to inspect the fake
   dataset.
5. To reset the demo, clear the `reynaldoFinance*`, `trlLogsV1` keys and reload.
