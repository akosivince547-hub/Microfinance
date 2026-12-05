# Triple R Lending Corporation — System Workflow

Collection and borrower-management system, 6th St., Margarita Village,
Brgy. 2, San Carlos City, Negros Occidental.

> **Status:** business spec as provided. Business rules are the source of truth;
> the technical implementation is checked against them at the end of this page.

---

## 1. Purpose and scope

The system replaces the paper **Red Card (Collector Form)** and manual balance
tracking for daily loan collection. It covers:

- printing collector forms,
- entering and verifying daily payments,
- managing areas, collectors, borrowers and loans,
- statuses, logs and reports.

**Outside the system:**

- the **brown card** (each borrower's own paper record),
- field collection by collectors,
- the handwritten **Time Remit** and **Signature**,
- settling any cash difference between the Secretary and the collector.

---

## 2. Users and permissions

| Role | Can do | Cannot do |
|---|---|---|
| **Secretary** | Print Collector Forms; enter, correct (before verification) and verify daily payments; print the Area Report; add borrowers; bulk import borrowers; Reloan; Reactivation; set a borrower Inactive; view borrowers and reports | Create areas or collectors; assign or reassign collectors; see the logs; edit account numbers; edit anything after verification |
| **Manager** (separate login) | Print Collector Forms; create areas; add collectors; assign and reassign collectors; remove Reserve collectors; add borrowers; bulk import borrowers; Reloan; Reactivation; set a borrower Inactive; view the logs; view and print the Area Report; dashboard and reports | Enter, edit or verify payments (view only); edit account numbers |
| **Collector** | No login. Works on paper: receives the Collector Form, collects, records, returns the form and cash | Not a system user |

**No approval is needed between roles.** The Secretary and the Manager act
directly, and the system logs what they do.

---

## 3. Daily workflow

1. **Start of day.** The Secretary (or Manager) clicks **Print Collector Forms**.
   It can be reprinted any time.
2. **System updates statuses and applies overdue interest automatically.**
   The new balances show on the Collector Form before it prints.
3. **System builds the Collector Form** for each area from the **last verified
   payments only**. Unverified drafts never affect printed balances. Rows follow
   the list number (1, 2, 3 …), and a vacant slot prints as a blank numbered row.
4. **Secretary prints the Collector Form:** one area, one collector, many
   borrowers.
5. **Collector** visits borrowers, records each payment on the form and on the
   borrower's brown card, then returns the form and cash to the Secretary.
6. **Secretary selects the area** and searches each borrower by account number
   or name, then enters the payment. A blank entry means **No Payment**.
7. **System validates and saves a draft.** One payment per borrower per day,
   never above the remaining balance (interest included), with a running area
   total. The draft stays saved if the Secretary leaves the page.
8. **Secretary enters the counted cash.** The system compares it with the system
   total.
9. **If the cash is not equal**, Verify stays disabled. The form goes back to the
   collector, and the Secretary and collector settle the difference **outside
   the system**. Nothing about the difference is recorded. The Secretary then
   corrects entries or recounts, and enters the cash again.
10. **If the cash equals the total**, the Secretary presses **Verify**. The
    system saves the payments, updates every paying borrower's balance, and
    **locks the area permanently**.
11. **Secretary clicks Print Area Report.** The report is generated, printed and
    downloaded automatically. There is no filing step in the system.
12. **Manager** reviews the dashboard and can view and print the Area Report, but
    cannot enter, edit or verify payments.

---

## 4. Verification and locking rules

- Nothing is saved to the database until the area is verified. **Drafts** are
  the only thing stored before that.
- Counted cash must equal the system total **exactly**. The difference must
  always be zero.
- Only the **Secretary** can correct an entered payment, and **only before
  verification**.
- After verification the area is **locked for good**: no edit, unlock or
  correction, by anyone.
- **One payment per borrower per day**, so duplicate payments cannot occur. The
  amount has no limit except the remaining balance, which includes any overdue
  interest.
- Borrowers are not required to pay daily, but must settle the loan within the
  agreed term.

---

## 5. Collector Form and Area Report

**Collector Form (Red Card)** shows the company name, San Carlos City,
collector, date, and for each row: list number, borrower name, a blank Payment
column, the remaining balance and the due date. Time Remit, Signature, totals,
Gross and Total Collected are filled in **by hand**.

- Prints **list numbers only** (1, 2, 3 …), not the account number.
- Rows are coloured by status:
  - no colour = **Active**
  - **Red** = Overdue
  - **Dark Red** = Bad Account
  - **Green** = Fully Paid
- A vacant slot prints its number with the rest of the row blank, so every number
  stays in place.
- No limit on borrowers per area. The list continues on the next page with the
  next numbers (151, 152 …).

**Area Report** uses the same layout, with the payment amount beside each name,
but **without** the remaining balance and due date. The Secretary and the
Manager can both view and print it.

---

## 6. Loans and interest

- **Interest** is based on the loan term:

  ```
  interest rate = (term_days ÷ 30) × 10%
  ```

  Examples: 30 days = 10%, 45 days = 15%, 60 days = 20%, 90 days = 30%.

- **Total payable** = principal + interest.
- **Due date** = start date + term in days.
- The same calculation applies to all loans. Only the system developer can change
  the interest rule or rate.
- **One person, one loan.** A full name can exist only once, so a duplicate name
  is rejected at registration and at bulk import. A new borrower always starts a
  new loan, and payment history belongs to the borrower (the person).

---

## 7. Statuses, Overdue and Bad Account

| Status | Meaning | Colour on Collector Form | Set by |
|---|---|---|---|
| **Active** | Balance above 0 and the due date has not arrived | None | Automatic |
| **Overdue** | The due date has arrived and a balance remains, up to 5 days after the due date (grace period) | Red | Automatic |
| **Bad Account** | More than 5 days have passed since the due date and a balance remains | Dark Red | Automatic |
| **Fully Paid** | Balance is 0. The borrower keeps the slot | Green | Automatic |
| **Inactive** | Fully paid and no reloan for 3 months or more. The borrower no longer holds the slot and goes to the Reactivation list | Blank numbered row | Automatic; the Secretary or Manager can also set it |

**Bad Account.** A loan still unpaid after the 5-day grace period following the
due date. It is a higher-risk loan that needs special attention from collectors
and management. Records are highlighted in **Dark Red** on the Collector Form so
they stand out during collection.

**System rules.**

- When the due date is reached and a balance remains, the status becomes
  **Overdue**.
- If the loan is still not fully paid after 5 days from the due date, the system
  automatically changes the status to **Bad Account**.
- At that moment the system adds **overdue interest: 20% of the remaining
  balance, once only, automatically**, with no Head Office approval.
- If the borrower pays the full balance at any time, the status becomes
  **Fully Paid**.

**Example.** Due date January 1, remaining balance ₱1,000.

- January 1 to January 5: **Overdue (Red)**.
- January 6 onward: **Bad Account (Dark Red)**. The system adds
  ₱1,000 × 20% = ₱200, so the balance becomes ₱1,200.
- Paid in full on any day: **Fully Paid (Green)**.

**Bad Account is not Inactive.** A Bad Account borrower still owes a balance.
They keep their slot and cannot be replaced. Inactive applies only to borrowers
who are fully paid and have not reloaned for 3 months.

> See [Borrower Status Lifecycle](./borrower-status.md) for the state diagram.

---

## 8. Areas, collectors and assignment (Manager)

- **Areas** are named AREA1, AREA2, AREA3 … The area number is fixed when the
  area is created and cannot be edited.
- **Add collector:** a new collector starts as **Reserve**. Collectors have no
  login.
- **Collector Assignment:** the Manager assigns a Reserve collector to an area,
  or reassigns a collector to another area. Borrowers and account numbers stay in
  the area.
- **Remove collector:** only a Reserve collector can be removed. An assigned
  collector must be reassigned first.
-  The Secretary cannot create areas or collectors or change assignments.

---

## 9. Account numbers and slots

- The **account number** is `A` + area number + `-` + position in the area list.
  `A1-1` is the first row of Area 1; `A2-3` is the third row of Area 2.
- The account number **is the slot**. There is no separate list number or slot
  number. It belongs to the position, not the person, and nobody can edit it.
- Numbers in an area follow one sequence (A1-1, A1-2, A1-3 …). An empty row
  exists only when a borrower leaves.
- A slot becomes vacant **only when its borrower is set Inactive**. Borrower
  records are never deleted. A borrower with a balance, including a Bad Account,
  keeps the slot and cannot be replaced.
- The next borrower placed in a vacant slot uses the **same account number**. The
  previous borrower's balance, payments and loans stay separate and are never
  transferred.
- Borrowers are **not transferred** between areas or slots. There is no waiting
  list.

---

## 10. Adding borrowers, Reloan and Reactivation

- **Add borrower** opens in a dialog. The account number is assigned by the
  system and cannot be edited. The user clicks **Auto Assign** to use the lowest
  vacant slot, or **Choose slot** to pick a vacant slot. A message tells the user
  where the borrower was placed. If no slot is vacant, the system creates the
  next number at the end of the list (A1-151 after A1-150).
- **Reloan:** the same borrower keeps the same account and slot, with a new loan.
  It is logged.
- **Reactivation** opens in a dialog. The Reactivation list is filled
  automatically with Inactive borrowers, and the only action is the
  **Reactivate** button. A returning borrower is **not guaranteed the old
  number**: they get a vacant slot or the next number, with a new loan. Their
  earlier history stays linked to them.
- No approval is needed to add, reactivate or set a status.

---

## 11. Bulk import

- The Secretary or Manager imports borrowers **one area at a time**. The selected
  area applies to every row.
- The file has the account number, full name, original loan amount, repayment
  days and, for go-live, the remaining balance. The account number must belong to
  the selected area and be a **vacant slot**, otherwise the row is rejected. A
  duplicate full name is rejected too.
- The interest follows the term formula. A remaining balance may be higher than
  the principal plus term interest, because overdue interest may already have
  been added.
- The import shows a **preview** with the valid and skipped rows first, and saves
  only after the person confirms.
- Use the supplied Excel template for the first load.

---

## 12. Logs (Manager only)

The system automatically records adding a borrower, replacing one, a Reloan, a
reactivation and status updates. Each entry has:

- date and time,
- action,
- account number,
- the previous borrower (if any),
- the borrower,
- the user who did it.

**Only the Manager can view the logs.** The Secretary cannot view, edit or delete
them.

---

## 13. Reports

- **Daily collection summary:** collection per area for a chosen date.
- **Area Report:** per verified area, described in section 5.
- **Monthly Report:** total collections per area only. It does not show who
  verified or when. It uses the fixed company address.

Every report starts from the **go-live date**.

---

## 14. Go-live

The company has no soft copy of past payment transactions, only each borrower's
remaining balance. Existing borrowers already use the `A#-#` account numbers from
their Red Card position.

1. The Manager creates the areas and collectors first, then borrowers are bulk
   imported.
2. The remaining balance becomes the **opening balance** of each loan.
   `current balance = opening balance − verified payments + any overdue interest
   added`.
3. Total payable and due date are calculated by the system from the term.

---

## 15. Search

Search by account number or borrower name. The list number is the same
identifier, so it is not searched separately. Inside the selected area, results
match as the Secretary types, and results are shown a page at a time.

---

## 16. Data to store

| Data | Key content |
|---|---|
| **Users** | Name, role, linked to Supabase Auth |
| **Collectors** | Name, status (Reserve, Assigned, Removed) |
| **Areas** | Area number (unique, never edited), name AREA + number, assigned collector |
| **Slots (accounts)** | Account number such as A1-1, area, position, current borrower (empty = vacant) |
| **Borrowers** | The person: full name (unique), Active or Inactive, current slot. Never deleted. No contact details |
| **Loans** | Borrower, principal, interest, overdue interest (added once, with a flag), total payable, start date, term, due date, opening balance, current balance |
| **Daily drafts** | Unverified entries by area, date and borrower |
| **Area verifications** | Area, date, system total, counted cash, verified by, time |
| **Payments** | Verified payments: borrower, loan, date, amount. One per borrower per day, used for balances and reports |
| **Logs** | Date and time, action, account number, previous borrower, borrower, user. Manager only |

Status is worked out from the balance and dates, so **only Inactive is stored**.
No discrepancy records are kept.

---

## 17. Open items to confirm

1. **Inactive days.** Should the Manager be able to set how many days make a
   borrower Inactive? The document fixes it at **3 months**.
2. **Automatic changes in the logs.** Should the automatic change to Bad Account
   and to Inactive be written to the logs, even though no user did them?
3. **Where Dark Red shows.** The Collector Form is required. Should the Area
   Report show Bad Account in dark red too?
4. **Interest amounts.** Is the interest rounded to the peso, and is there a
   minimum loan term?
5. **Overdue interest timing.** The document adds the 20% on the same day the
   status becomes Bad Account (day 6). Is that right?

---

## Implementation cross-check (as built)

These are observations from comparing the spec with
[`backend/db/schema_idempotent.sql`](../backend/db/schema_idempotent.sql) and
[`ERD.md`](../backend/db/erd/ERD.md):

| Spec rule | Schema / DB implementation | Match |
|---|---|---|
| Interest `(term ÷ 30) × 10%` | `interest_rate` generated column; `interest_amount` rounded to 2dp | ✅ |
| Total payable / due date | generated columns | ✅ |
| 5-day grace before Bad Account | `v_loan_status`: `current_date >= due_date + 5` | ✅ |
| 20% overdue interest, once | `apply_overdue_interest()` guarded by `overdue_interest_applied_on is null` | ✅ |
| Inactive after 3 months fully paid | `apply_auto_inactive(p_days default 90)` | ✅ |
| One payment per borrower per day | `unique (borrower_id, payment_date)` / drafts unique | ✅ |
| Counted cash must equal total | `check (counted_cash = system_total)` + `verify_area()` | ✅ |
| Verified records locked | `block_locked_rows()` triggers | ✅ |
| Only secretary verifies | `verify_area()` role guard + RLS | ✅ |
| Only Inactive stored | `borrowers.status` enum; statuses derived in `v_loan_status` | ✅ |
| Account number not editable | `block_number_changes()` trigger | ✅ |
| Secretary cannot change assignments | **RLS `areas_assign` permits `('manager','secretary')` to update areas** | ⚠️ review |

> ⚠️ The only mismatch found is the `areas_assign` RLS policy, which lets the
> Secretary update an area's `collector_id` even though the spec says the
> Secretary cannot change assignments. Confirm whether the app restricts this or
> the policy should be manager-only.
