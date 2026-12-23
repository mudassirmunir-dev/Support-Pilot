# SupportPilot

Five-day SaaS prototype for AI Engineering. A business owner registers, uploads a policy and manages tickets. Signed-in customers ask questions, inspect citations and track replies in their workspace.

**Mudassir Munir completed [AI-01 through AI-05](ISSUES.md#day-5).** The [AI workflow](docs/ai-flow.md) covers PDF indexing, workspace search, cited answers and evaluation. Chat history and tickets are implemented. The [Day 5 verification](docs/evaluation.md#ai-05-release-verification) passed all ten AI cases, 68 Python tests and both simulated browser suites on `0610ed5`. The [live browser session check](docs/isolation.md) remains open.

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

## Technology stack

Run locally on existing hardware for PKR 0. Use React and Vite in frontend/, FastAPI in backend/, local Supabase Auth and PostgreSQL with pgvector in supabase/, and local embeddings plus Gemini and Groq API adapters in ai/. Python checks live in tests/ and browser checks in frontend/tests/. Use fictional PDFs in data/samples/.

Public hosting, billing and production certification are outside this sprint. [MIT license](LICENSE).

## API budget and privacy

Use [Gemini](https://ai.google.dev/gemini-api/docs/pricing) on a free-tier project with no paid billing. Use [GroqCloud Free](https://console.groq.com/docs/rate-limits) as the second provider. Check model quotas before testing. Select one provider per request. Never switch automatically to a paid service. On quota exhaustion or timeout show a cited excerpt or offer a ticket. Use fictional data only.
