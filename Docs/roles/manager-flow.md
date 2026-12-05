# Manager Flow

Manager has a **separate login**. The Manager sets up structure and oversees
operations, but is **view-only** on payments.

> Source: `backend/db/docs/User_Flow.drawio` → "Manager system flow" page.

## Permissions at a glance

**Can:** print Collector Forms; create areas; add collectors; assign/reassign
collectors; remove Reserve collectors; add/import borrowers; Reloan;
Reactivation; set a borrower Inactive; view logs; view/print Area Report;
dashboard and reports.

**Cannot:** enter, edit or verify payments (view only); edit account numbers.

## Flow

```mermaid
flowchart TD
    login([Manager logs in - separate account])
    dash[Open workspace Dashboard<br/>total borrowers, areas, collection chart,<br/>Today's Operation - view only]
    menu[Choose a task from the menu]

    login --> dash --> menu

    %% ---- Areas and collectors ----
    subgraph AC[Areas and collectors]
        a0[Add area] --> a1[Show Add area dialog]
        a1 --> a2[Input area name]
        a2 --> a3[Area created<br/>Area number fixed; name = AREA + number<br/>Status: Unassigned]
        a3 --> c0[Add collector]
        c0 --> c1[Show Add collector dialog]
        c1 --> c2[Input collector name]
        c2 --> c3[Collector created<br/>Status: Reserve]
        c3 --> as0[Collector Assignment]
        as0 --> as1[Click area with no collector]
        as1 --> as2[Click Assign Collector]
        as2 --> as3[Pick a collector for the area]
        as3 --> as4[Confirm assignment<br/>Area and collector become Assigned]
        as4 --> as5[Keep history<br/>old reports keep their collector transactions]
        as0 --> rs0[Click Reassign Collector in chosen area]
        rs0 --> rs1[Pick a collector]
        rs1 --> as4
    end

    %% ---- Today's operations ----
    subgraph OPS[Today's Operations]
        k0[Daily collection] --> k1[Choose a verified area]
        k1 --> k2[Generate Area Report<br/>payment beside each name,<br/>no balance or due date]
        k2 --> k3[Print or download]

        d0[Daily collection summary] --> d1[Choose report date]
        d1 --> d2[Click Print Report]
        d2 --> d3[Summary: Area, Collector, Collected,<br/>total across all areas]
    end

    %% ---- Borrower tasks ----
    subgraph BR[Borrower tasks]
        ab0[Add borrower] --> ab1[Choose area - step 1 of 2]
        ab1 --> ab2[Enter full name, loan amount, days]
        ab2 --> ab3{Full name already exists?}
        ab3 -->|Yes| ab1
        ab3 -->|No| ab4[Open slot choices<br/>vacant slots, or next number A1-151 if none]
        ab4 --> ab5[Auto select lowest vacant slot]
        ab4 --> ab6[Or manually select a vacant slot]
        ab5 --> ab7[Save borrower]
        ab6 --> ab7
        ab7 --> ab8[Create loan + write log<br/>interest = days/30 x 10%,<br/>due = start + days, status Active]

        rl0[Menu: Reloaning] --> rl1[Find borrower by account no. or name]
        rl1 --> rl2[Click Reloan]
        rl2 --> rl3{Fully Paid borrower?}
        rl3 -->|No| rl1
        rl3 -->|Yes| rl4[Enter new loan amount and days<br/>interest = days/30 x 10%]
        rl4 --> rl5[Save Reloan]
        rl5 --> rl6[Create loan + write log<br/>same account and slot,<br/>old payments stay, status Active]

        ra0[Menu: Reactivation] --> ra1[Find inactive borrower by account no. or name]
        ra1 --> ra2[Auto select: lowest vacant slot]
        ra1 --> ra3[Or manually select a vacant slot]
        ra2 --> ra4[Enter new loan amount and days]
        ra3 --> ra4
        ra4 --> ra5[Reactivate and save loan]
        ra5 --> ra6[Create loan + write log<br/>interest = days/30 x 10%,<br/>due = start + days, status Active]
    end

    %% ---- Bulk import ----
    subgraph IMP[Bulk import]
        i0[Menu: Bulk import borrowers] --> i1[Choose area<br/>all rows go to this area]
        i1 --> i2[Upload file<br/>account no., name, loan, start date,<br/>term, balance; vacant slot = blank row]
        i2 --> i3[Preview and check rows<br/>account belongs to area, unique name,<br/>balance >= 0, valid dates]
        i3 --> i4{All rows valid?}
        i4 -->|Yes| i5[Confirm import]
        i5 --> i6[Save all rows - all or nothing<br/>vacant slots kept; opening balance = remaining]
        i4 -->|No| i7[Fix the file]
        i7 --> i2
    end

    %% ---- Reports and logs ----
    subgraph REP[Reports]
        mr0[Select Monthly Collection Report] --> mr1[Choose month and year]
        mr1 --> mr2[Retrieve verified payments for the month]
        mr2 --> mr3{Verified collections exist?}
        mr3 -->|Yes| mr4[Display monthly report<br/>total collections per area]
        mr3 -->|No| mr5[Display no collection data]
        mr4 --> mr6[View / Print Monthly Collection Report]
        mr5 --> mr7([END])
        mr6 --> mr7
    end

    subgraph LOG[Manager logs - manager only]
        l0[Menu: Manager Logs] --> l1[Open the logs<br/>Secretary cannot view, edit or delete]
        l1 --> l2[Show records: add, reloan, replacement,<br/>reactivation, status update - date, action,<br/>account no., previous/new borrower, user]
        l2 --> l3[Review]
    end

    menu --> a0
    menu --> k0
    menu --> d0
    menu --> ab0
    menu --> rl0
    menu --> ra0
    menu --> i0
    menu --> mr0
    menu --> l0
```

## Notes

- The Manager **cannot verify** — only the Secretary does. The Manager sees the
  resulting Area Report after verification.
- Removing a collector is allowed **only for Reserve collectors**; an assigned
  collector must be reassigned first.
- Every borrower action (add, reloan, reactivation, status update) is logged.
