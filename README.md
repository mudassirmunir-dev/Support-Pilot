# SupportPilot

[Post-course integration and release status](docs/release-checks.md) · Apply migrations through 018 and review the provider approval setting before starting the updated API. See [website backend setup and verification](docs/website-backend.md).

Five-day SaaS prototype for AI Engineering. A business owner registers, uploads a policy and manages tickets. Signed-in customers ask questions, inspect citations and track replies in their workspace.

**Mudassir Munir completed [AI-01 through AI-05](ISSUES.md#day-5).** The [AI workflow](docs/ai-flow.md) covers PDF indexing, workspace search, cited answers and evaluation. The [backend checks](docs/isolation.md) cover chat persistence and ticket resolution. The [Day 5 verification](docs/evaluation.md#ai-05-release-verification) passed all ten AI cases, 68 Python tests and both simulated browser suites on `0610ed5`.

**[Day 4 performance report](docs/day4-performance.pdf)** · Six verified answers and four safe escalations on the [replacement evaluation set](docs/evaluation.md).

| Member | Responsibility | Branch |
|---|---|---|
| Mudassir Munir | AI and integration lead | `feature/ai-mudassir` |
| Muhammad Huzaifa | Backend and database lead | `feature/backend-huzaifa` |
| Syed Zohaib Shah | Frontend and demo lead | `feature/frontend-zohaib` |

## Start here

1. Find your [role](ROLE-GUIDES.md) and check [local prerequisites](docs/setup.md).
2. Follow the [planner](PLANNER.md), [tasks](ISSUES.md), [milestones](MILESTONES.md) and [branch workflow](CONTRIBUTING.md).
3. Review [scope](SCOPE.md), [interfaces](ARCHITECTURE.md) and [access checks](docs/isolation.md).
4. Review [evaluation results](docs/evaluation.md) and rehearse the [demo](docs/demo.md).

## Backend through Day 5

Muhammad Huzaifa completed BE-01 through BE-05. Owners can index a policy PDF and resolve tickets. Customers can ask questions, revisit their own cited answers and see replies. Each request checks the caller's workspace membership.

The [setup guide](docs/setup.md#repeatable-checks) explains how to rerun the 68 backend and AI tests, the separate local integration test and the SQL checks. The [isolation record](docs/isolation.md#day-4-backend-checks) lists expected and observed results. The [Day 5 backend verification](docs/isolation.md#day-5-backend-verification) covers a clean rebuild, Chrome with local Supabase, saved replies after a FastAPI restart and the tracked-file review.

## Frontend through Day 4

Syed Zohaib Shah delivered UI-01 through UI-04. [PR #22](https://github.com/mudassirmunir-dev/Support-Pilot/pull/22) merged the latest screens and demo materials at `596403f`.

| Day | What you can do | Evidence |
|---|---|---|
| 1 | Register, sign in, restore a session and create a workspace | [Dashboard](frontend/src/pages/Dashboard.jsx) |
| 2 | Upload a text PDF, handle errors and inspect indexing status | [Upload form](frontend/src/components/UploadForm.jsx) |
| 3 | Read cited chat history, confirm a ticket and follow the owner's reply | [Customer view](docs/screenshots/ui04/resolved.png) · [Owner queue](docs/screenshots/ui04/owner.png) |
| 4 | Retry failed requests, identify the active account on mobile and rehearse the handoff | [Four-minute demo](docs/demo.md) · [Seven fictional screenshots](docs/screenshots/ui04/) |

Start with the [frontend setup and tests](docs/setup.md#frontend). The browser tests simulate authentication and API responses. Day 5 covers the team rehearsal and submission checks.

## Local stack

Run locally on existing hardware for PKR 0. Use React and Vite in frontend/, FastAPI in backend/, local Supabase Auth and PostgreSQL with pgvector in supabase/, and local embeddings plus Gemini and Groq API adapters in ai/. Python checks live in tests/ and browser checks in frontend/tests/. Use fictional PDFs in data/samples/.

Public hosting, billing and production certification are outside this sprint. [MIT license](LICENSE).

## API budget and privacy

Use [Gemini](https://ai.google.dev/gemini-api/docs/pricing) on a free-tier project with no paid billing. Use [GroqCloud Free](https://console.groq.com/docs/rate-limits) as the second provider. Check model quotas before testing. Select one provider per request. Never switch automatically to a paid service. On quota exhaustion or timeout show a cited excerpt or offer a ticket. Use fictional data only.
