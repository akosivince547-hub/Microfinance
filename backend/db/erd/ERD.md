# Triple R Lending — ERD

The Mermaid diagram is **generated from the schema SQL** — don't edit it by hand.
After changing `schema_idempotent.sql`, run:

```powershell
cd backend
npm run erd
```

That regenerates:

- **`erd.mmd`** — standalone Mermaid source (paste into <https://mermaid.live>)
- **`ERD.md`** — this file, updating only the block between the ERD markers

There is also **`triple_r_erd.drawio`**, a hand-maintained draw.io version for
drag-and-drop editing (open at <https://app.diagrams.net> or with the VS Code
"Draw.io Integration" extension). It is **not** regenerated automatically.

The generator is `generate-erd.mjs`; it parses `CREATE TABLE`, inline
`REFERENCES`, table-level `FOREIGN KEY`, and full unique indexes.

## Mermaid ERD

<!-- ERD:START -->

```mermaid
erDiagram
    auth_users ||--|| profiles : "user_id"
    collectors ||--o| areas : "collector_id"
    areas ||--o{ slots : "area_id"
    borrowers ||--o| slots : "current_borrower_id"
    borrowers ||--o{ slots : "previous_borrower_id"
    borrowers ||--o{ loans : "borrower_id"
    areas ||--o{ daily_drafts : "area_id"
    borrowers ||--o{ daily_drafts : "borrower_id"
    profiles ||--o{ daily_drafts : "created_by"
    areas ||--o{ area_verifications : "area_id"
    collectors ||--o{ area_verifications : "collector_id"
    profiles ||--o{ area_verifications : "verified_by"
    area_verifications ||--o{ payments : "verification_id"
    borrowers ||--o{ payments : "borrower_id"
    loans ||--o{ payments : "loan_id + borrower_id"
    profiles ||--o{ activity_logs : "performed_by"
    areas ||--o{ activity_logs : "area_id"
    borrowers ||--o{ activity_logs : "borrower_id"
    borrowers ||--o{ activity_logs : "previous_borrower_id"
    collectors ||--o{ activity_logs : "collector_id"
    collectors ||--o{ activity_logs : "previous_collector_id"

    auth_users {
        uuid id PK "Supabase Auth"
        text email
    }
    profiles {
        uuid user_id PK, FK
        text full_name
        user_role role
        boolean is_active
        timestamptz created_at
    }
    collectors {
        uuid collector_id PK
        text full_name
        boolean is_removed
        timestamptz created_at
    }
    areas {
        uuid area_id PK
        integer area_number UK
        text area_name "generated"
        uuid collector_id UK, FK
        timestamptz created_at
    }
    borrowers {
        uuid borrower_id PK
        text full_name UK
        borrower_status status
        date inactive_since
        timestamptz created_at
    }
    slots {
        uuid slot_id PK
        uuid area_id FK
        integer position
        text account_no UK
        uuid current_borrower_id UK, FK
        uuid previous_borrower_id FK
        timestamptz created_at
    }
    loans {
        uuid loan_id PK
        uuid borrower_id FK
        loan_type loan_type
        numeric principal
        integer term_days
        date start_date
        numeric interest_rate "generated"
        numeric interest_amount "generated"
        numeric total_payable "generated"
        date due_date "generated"
        numeric opening_balance
        numeric current_balance
        numeric overdue_interest
        date overdue_interest_applied_on
        date fully_paid_on
        boolean is_current
        timestamptz created_at
    }
    daily_drafts {
        uuid draft_id PK
        uuid area_id FK
        uuid borrower_id FK
        date collection_date
        numeric amount
        uuid created_by FK
        timestamptz created_at
    }
    area_verifications {
        uuid verification_id PK
        uuid area_id FK
        uuid collector_id FK
        date collection_date
        numeric system_total
        numeric counted_cash
        uuid verified_by FK
        timestamptz verified_at
    }
    payments {
        uuid payment_id PK
        uuid verification_id FK
        uuid loan_id FK
        uuid borrower_id FK
        date payment_date
        numeric amount
    }
    activity_logs {
        uuid log_id PK
        timestamptz created_at
        log_action action
        uuid performed_by FK
        uuid area_id FK
        text account_no
        uuid borrower_id FK
        uuid previous_borrower_id FK
        uuid collector_id FK
        uuid previous_collector_id FK
        text details
    }
```

<!-- ERD:END -->

> Mermaid can't use dots in entity names, so `auth_users` above represents
> Supabase's `auth.users`. `numeric` stands for `numeric(12,2)` / `numeric(6,4)`.
> Crow's feet reflect FK uniqueness and nullability where the SQL makes them
> clear; partial/expression indexes are approximated.

## Layout overview

The intended reading order (used by `triple_r_erd.drawio`). Mermaid auto-lays-out
the same tables differently — it has no fixed coordinates or subgraphs.

```text
                 ┌──────────────┐
                 │  auth.users  │   (auth schema)
                 └──────┬───────┘
                        │
                   ┌────▼─────┐
                   │ profiles │
                   └──────────┘

 STRUCTURE                PEOPLE                DAILY OPERATIONS

 ┌────────────┐      ┌────────────┐        ┌───────────────┐
 │ collectors │──┐   │ borrowers  │──┐     │ daily_drafts  │
 └────────────┘  │   └────────────┘  │     └───────┬───────┘
                 │          │        │             │
            ┌────▼────┐     │        │     ┌───────▼────────────┐
            │  areas  │     │        └────►│ area_verifications │
            └────┬────┘     │              └───────┬────────────┘
                 │          │                      │
            ┌────▼────┐  ┌──▼─────┐          ┌─────▼─────┐
            │  slots  │  │ loans  │─────────►│ payments  │
            └─────────┘  └────────┘          └───────────┘

                     ┌───────────────┐
                     │ activity_logs │   ← audit (kept apart)
                     └───────────────┘
```

## Domain groups

| Group | Tables |
|---|---|
| Identity | `auth.users` → `profiles` |
| Structure | `collectors` → `areas` → `slots` |
| People & money | `borrowers` → `loans` |
| Daily operations | `daily_drafts` → `area_verifications` → `payments` |
| Audit | `activity_logs` |

## Not shown in the ERD

Views (no foreign keys):

- `v_loan_status` — Active / Overdue / Bad Account / Fully Paid
- `v_collectors` — Assigned / Reserve / Removed
- `v_collector_form` — one row per slot for the printed collector form

Database logic (in `schema_idempotent.sql`):

- Triggers: `set_slot_account_no`, `block_number_changes`, `block_locked_rows`, `track_slot_holder`, `track_fully_paid`, `log_collector_change`, `log_slot_change`
- Functions: `app_role`, `apply_overdue_interest`, `apply_auto_inactive`, `verify_area`
- Enum types: `user_role`, `borrower_status`, `loan_type`, `log_action`
