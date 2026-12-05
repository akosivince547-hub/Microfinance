# Secretary Flow

The Secretary runs the **daily collection cycle**: print forms, key in payments,
balance the cash, verify, print the report.

> **Source note:** the "Secretary flow" page in
> `backend/db/docs/User_Flow.drawio` exists but is **empty**. This page is
> reconstructed from sections 2–5, 10 and 13 of the
> [System Workflow](../system-workflow.md).

## Permissions at a glance

**Can:** print Collector Forms; enter, correct (before verification) and verify
daily payments; print the Area Report; add borrowers; bulk import borrowers;
Reloan; Reactivation; set a borrower Inactive; view borrowers and reports.

**Cannot:** create areas or collectors; assign or reassign collectors; see the
logs; edit account numbers; edit anything after verification.

## Daily flow

```mermaid
flowchart TD
    start([Start of day])
    print[Click Print Collector Forms<br/>can be reprinted any time]
    auto[System updates statuses and applies<br/>overdue interest automatically]
    build[System builds each area's form<br/>from last verified payments only]
    hand[Secretary prints Collector Form<br/>one area - one collector - many borrowers]
    field[Collector visits borrowers,<br/>records payments on form and brown card,<br/>returns form + cash]
    select[Secretary selects the area]
    search[Search borrower by account no. or name]
    entry[Enter payment<br/>blank = No Payment]
    draft[System validates and saves draft<br/>one payment per borrower per day,<br/>not above remaining balance,<br/>running area total]
    counted[Secretary enters counted cash]
    compare{Counted cash =<br/>system total?}
    settle[Verify disabled<br/>settle difference outside the system,<br/>correct entries or recount]
    verify[Press Verify<br/>save payments, update balances,<br/>lock area permanently]
    report[Print Area Report<br/>generated, printed, downloaded automatically]
    done([End of day])

    start --> print --> auto --> build --> hand --> field
    field --> select --> search --> entry --> draft
    draft -->|more borrowers| search
    draft --> counted --> compare
    compare -->|No| settle --> counted
    compare -->|Yes| verify --> report --> done
```

## Verification rules (hard rules)

1. **Nothing hits the database until verify.** Only `daily_drafts` exist before
   that.
2. **Counted cash must equal the system total exactly** — the difference must be
   zero.
3. **Only the Secretary can correct** an entry, and **only before** verification.
4. **After verification the area is locked for good** — no edit, unlock or
   correction by anyone.
5. **One payment per borrower per day** — duplicates are impossible.
6. Payment amount is capped only by the remaining balance (overdue interest
   included).
7. Borrowers need not pay daily, but must settle within the loan term.

## Other Secretary tasks

| Task | Rule |
|---|---|
| **Add borrower** | Auto Assign (lowest vacant slot) or Choose slot; if no vacancy, system appends the next number (A1-151 after A1-150) |
| **Reloan** | Same borrower keeps the same account and slot, with a new loan; logged |
| **Reactivation** | Inactive borrowers appear automatically; Reactivate gives a vacant slot or next number (old number not guaranteed) |
| **Bulk import** | One area at a time; preview first; rows must be vacant slots + unique names |
| **Set Inactive** | Allowed for the Secretary; releases the slot |
| **Area Report** | View and print (after verification) |
| **Logs** | **No access** — Manager only |

## Handoff

- The Secretary hands the printed Collector Form to the collector at the start of
  the day.
- The collector returns the form and cash; the Secretary keys in the amounts.
- Any cash difference is settled **outside the system** (nothing recorded).
- The Manager only *views* results — the Secretary performs all payment work.
