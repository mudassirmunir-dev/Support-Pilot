# Role guides

For the current handoff, Mudassir can explain [retrieval and evaluation](docs/ai-flow.md), Huzaifa can walk through [workspace controls](docs/isolation.md), and Zohaib can demonstrate [the public assistant](docs/demo.md). The daily tasks below refer to the original sprint.

| Member | Responsibility | Branch |
|---|---|---|
| Mudassir Munir | AI and integration lead | `feature/ai-mudassir` |
| Muhammad Huzaifa | Backend and database lead | `feature/backend-huzaifa` |
| Syed Zohaib Shah | Frontend and demo lead | `feature/frontend-zohaib` |

Ask Mudassir about evidence and model behaviour, Huzaifa about API fields or storage, and Zohaib about screens and user flows. Share blockers with a reproducible example. Everyone reviews another member’s work and explains their module during the demo.

## Mudassir Munir · AI and integration lead

Lead AI integration. Preserve workspace boundaries before ranking passages and verify citations.

**Owns** — ai/, tests/ai/, data/samples/, docs/evaluation.md

**Branch** — `feature/ai-mudassir`

- [x] Day 1 · [AI-01](ISSUES.md#day-1) — Created North and South policies, verified 384-dimensional MiniLM embeddings and tested Gemini and Groq live.
- [x] Day 2 · [AI-02](ISSUES.md#day-2) — Indexed page-level passages with 200-token windows and 30-token overlap. Both stores returned their own evidence in four local searches.
- [x] Day 3 · [AI-03](ISSUES.md#day-3) — Connected both providers to workspace search, verified cited sentences and tested escalation and quota fallback.
- [x] Day 4 · [AI-04](ISSUES.md#day-4) — Ran the approved replacement set. All six answers cited the correct page and all four unsupported cases escalated. Median latency was 833 ms. [Performance report](docs/day4-performance.pdf)
- [x] Day 5 · [AI-05](ISSUES.md#day-5) — Verified `0610ed5` against all ten cases. All passed. Merged the [AI release evidence](docs/evaluation.md#ai-05-release-verification) in [PR #24](https://github.com/mudassirmunir-dev/Support-Pilot/pull/24).

The [Day 4 evaluation](docs/evaluation.md) used ten approved replacement questions because the original CSV was empty.

## Muhammad Huzaifa · Backend and database lead

Own authentication, database permissions and API compatibility. Supply the scoped search adapter to Mudassir.

**Owns** — backend/, supabase/, tests/backend/, .env.example, docs/setup.md

**Branch** — `feature/backend-huzaifa`

- Day 1 · [BE-01](ISSUES.md#day-1) · Complete — Verified Supabase sessions, created workspaces with owner memberships and tested five fictional accounts across two stores. [Migration 005](supabase/migrations/005_workspace_memberships.sql)
- Day 2 · [BE-02](ISSUES.md#day-2) · Complete — Restricted PDF uploads to owners and connected page-level indexing to workspace-filtered pgvector search. [Migration 009](supabase/migrations/009_index_and_search_contract.sql)
- Day 3 · [BE-03](ISSUES.md#day-3) · Complete — Saved private conversations and citations. Customers can open one ticket per message and owners can reply within their workspace. [Migration 010](supabase/migrations/010_chat_and_tickets.sql)
- Day 4 · [BE-04](ISSUES.md#day-4) · Complete — Verified API and database permissions, recorded the results and documented the tested setup. [Local integration test](tests/backend/local_isolation.py)
- Day 5 · [BE-05](ISSUES.md#day-5) · Complete — Rebuilt from `c423d64`, verified saved records after restarting FastAPI and checked tracked files for private data. See the [Day 5 backend verification](docs/isolation.md#day-5-backend-verification).

## Syed Zohaib Shah · Frontend and demo lead

Syed implemented the customer and owner screens in four stages. The running application uses authenticated API calls. The Chrome tests use fictional sessions and responses.

**Owns** — [Frontend](frontend/), [demo script](docs/demo.md) and [backup screenshots](docs/screenshots/ui04/)

**Branch** — `feature/frontend-zohaib`

- [x] Day 1 · [UI-01](ISSUES.md#day-1) — Build React landing, signup, login and dashboard screens. Connect real authentication and workspace creation. [`122f23b`](https://github.com/mudassirmunir-dev/Support-Pilot/commit/122f23b)
- [x] Day 2 · [UI-02](ISSUES.md#day-2) — Connect dashboard, upload and document list. Show upload errors. Render mock chat replies with citations. [`29a4592`](https://github.com/mudassirmunir-dev/Support-Pilot/commit/29a4592)
- [x] Day 3 · [UI-03](ISSUES.md#day-3) — Connect chat history, ticket confirmation, customer tracking and owner queue. Clear old data on logout. [`15ce6ca`](https://github.com/mudassirmunir-dev/Support-Pilot/commit/15ce6ca)
- [x] Day 4 · [UI-04](ISSUES.md#day-4) — Check mobile layout, errors, account changes and refresh. Capture fictional screenshots and refine the demo script. [`66505af`](https://github.com/mudassirmunir-dev/Support-Pilot/commit/66505af)
- [ ] Day 5 · [UI-05](ISSUES.md#day-5) — Rehearse both journeys with the team, check the backup screenshots and verify submission links.
