# Borrower Status Lifecycle

Source: `backend/db/docs/Barrower_Status.drawio` plus section 7 of the
[System Workflow](./system-workflow.md).

> Status is **derived** from balance and dates; only **Inactive** is stored on the
> borrower. The other four statuses are calculated by `v_loan_status`.

## State diagram

```mermaid
flowchart TD
    active([ACTIVE])
    balance{Remaining balance zero?}
    due{Has the due date arrived?}
    keep[Keep Status: ACTIVE]
    grace{Within 5 days after due date?}
    overdue[Set Status: OVERDUE]
    bad[Set Status: BAD ACCOUNT]
    interest[Add 20% overdue interest once only]
    paid[Set Status: FULLY PAID]
    reloan{Reapplied within 3 months?}
    newloan[Create New Loan - RELOAN]
    inactive[Set Status: INACTIVE]
    release[Release borrower slot and add to Reactivation list]
    reactivate{Does borrower reactivate?}
    assign[Assign vacant / next available slot]
    reactloan[Create New Loan]
    endNode([END])

    active --> balance
    balance -->|YES| paid
    balance -->|NO| due
    due -->|NO| keep
    keep --> balance
    due -->|YES| grace
    grace -->|YES| overdue
    overdue --> balance
    grace -->|NO| bad
    bad --> interest
    interest --> balance
    paid --> reloan
    reloan -->|YES| newloan
    newloan --> active
    reloan -->|NO| inactive
    inactive --> release
    release --> reactivate
    reactivate -->|YES| assign
    assign --> reactloan
    reactloan --> active
    reactivate -->|NO| endNode
```

## Status reference

| Status | Condition | Collector Form colour | Stored? |
|---|---|---|---|
| **Active** | Balance > 0 and due date not reached | none | derived |
| **Overdue** | Due date reached, balance remains, within 5 days | Red | derived |
| **Bad Account** | More than 5 days past due, balance remains | Dark Red | derived |
| **Fully Paid** | Balance = 0 | Green | derived |
| **Inactive** | Fully paid, no reloan for 3 months; slot released | blank numbered row | **stored** |

## Key rules

- **Bad Account ≠ Inactive.** Bad Account still owes money and keeps its slot.
  Inactive means fully paid and gone from the slot.
- **Overdue interest:** 20% of the remaining balance, added **once only** on day 6
  (the day the loan becomes Bad Account).
- **Fully Paid** happens the moment the balance reaches zero — the borrower keeps
  the slot until they become Inactive.
- **Inactive** releases the slot; the borrower moves to the Reactivation list.
- **Reactivation** does not guarantee the old account number — the borrower gets a
  vacant slot or the next number, with a new loan (history stays linked).
- **A vacant slot** is created only by Inactive. Borrowers with a balance are never
  removed, so a Bad Account cannot be replaced.
