# Five daily milestones

## After Day 5

The project added public help pages, an embedded widget, the [official assistant](docs/pilot/README.md) and [Railway deployment](docs/railway-deployment.md). Public review now checks up to 16 passages and supports a second provider. The milestones below describe the original member prototype.

## AI progress

Mudassir completed AI-01 through AI-05. The [task list](ISSUES.md) tracks individual contributions. The checkboxes below track the integrated team demo.

| AI task | Verified result |
|---|---|
| AI-01 · Complete | Both providers responded and MiniLM produced 384 values per vector. |
| AI-02 · Complete | Four local searches returned the correct store and page. |
| AI-03 · Complete | Gemini and Groq selected the correct return windows. Simulated outages exercised the fallback. |
| AI-04 · Complete | [All ten cases passed](docs/day4-performance.pdf). No retrieval changes were needed. |
| AI-05 · Complete | [Release verification](docs/evaluation.md#ai-05-release-verification) preserved six correct citations and four safe escalations on `0610ed5`. |

## Backend progress

Muhammad Huzaifa completed BE-01 through BE-04. The [integration test](tests/backend/local_isolation.py) creates two temporary stores and five accounts. It checks owner uploads, store-specific page 2 shipping citations, private chat history and the full ticket lifecycle. The [SQL test](supabase/tests/workspace_isolation.sql) checks workspace membership and role permissions directly in PostgreSQL.

## Frontend progress

UI-01 through UI-04 are merged. See the [frontend checklist](ISSUES.md) and [verification results](docs/evaluation.md#frontend-verification-through-ui-04).

## Team verification

Check each item on the integrated branch. Record blockers against the [task ID](ISSUES.md).

- [ ] **Day 1 · Prove the stack** — Create a workspace, sign in and deny a second account access. Confirm model and database feasibility.

- [ ] **Day 2 · Upload and retrieve** — Upload one policy per business and confirm the same query returns each store’s own page 1 return window (North 14 days, South 30 days).

- [ ] **Day 3 · Complete both journeys** — Answer a question, escalate another and resolve a ticket. Reload and check persistence. Freeze features.

- [ ] **Day 4 · Test and repair** — Review actual scores and access tests. Rehearse from a clean checkout and record limitations.

- [ ] **Day 5 · Release and present** — Submit the tested revision, setup guide, evaluation and demo. Disclose incomplete features.

## Day 4 and Day 5 handoff

The [backend record](docs/isolation.md) covers local database access, stored replies and ticket ownership. A clean frontend export passed the build and Chrome checks with simulated services. The [Day 5 backend verification](docs/isolation.md#day-5-backend-verification) also exercised both roles with real local sessions and confirmed persistence after a server restart. The team still needs to time both [demo journeys](docs/demo.md) together and record the submission revision.

Day 1 requires a free-access check for Gemini and Groq. Day 3 includes a simulated quota failure without a paid retry.
