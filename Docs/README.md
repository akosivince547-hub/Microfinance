# Triple R Lending — Documentation

Business and system documentation for the Triple R Lending collection and
borrower-management system.

> These docs complement the database docs in [`../backend/db/`](../backend/db/):
> `SETUP.md` (Supabase setup) and `ERD.md` (data model). The source files
> uploaded by the client live in [`../backend/db/docs/`](../backend/db/docs/).

## Contents

| Document | What it covers |
|---|---|
| [TODO](./TODO.md) | Phase-by-phase checklist of every task |
| [What We Do](./what-we-do.md) | The plan, phases and teaching guide — you implement, I coach |
| [What Is Done](./what-is-done.md) | Progress tracker and known issues (update after each task) |
| [System Workflow](./system-workflow.md) | End-to-end business workflow: roles, daily collection, verification, loans, statuses, areas, slots, bulk import, logs, reports, go-live |
| [Borrower Status Lifecycle](./borrower-status.md) | Active → Overdue → Bad Account → Fully Paid → Inactive, plus reloan/reactivation |
| [Manager Flow](./roles/manager-flow.md) | What the Manager can do, step by step |
| [Secretary Flow](./roles/secretary-flow.md) | What the Secretary can do, step by step |
| [Prototype — How It Works](./prototype/how-it-works.md) | How the uploaded HTML prototype is built and where it differs from the spec |

## Source documents

| File | Type | Status |
|---|---|---|
| `backend/db/docs/Triple R Lending Corporation System Workflow.docx` | Word spec | Source of truth for business rules |
| `backend/db/docs/User_Flow.drawio` | draw.io | Manager page complete; **Secretary page is empty** |
| `backend/db/docs/Barrower_Status.drawio` | draw.io | Borrower status state machine |
| `backend/db/docs/prototype/demo_updated125.html` | HTML prototype | Walk-through demo; not production code |

## Open questions

The source document ends with **unresolved items to confirm** (section 17). They
are tracked in [System Workflow → Open items](./system-workflow.md#17-open-items-to-confirm).
