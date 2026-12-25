# SupportPilot

SupportPilot answers customer questions from a business’s published PDFs. Owners upload searchable policies, choose which versions to publish and handle tickets. Visitors can ask questions without an account and check the quoted passage and page number.

[Website](https://supportpilot.up.railway.app) · [SupportPilot help](https://supportpilot.up.railway.app/help/supportpilot) · [Khyber Sole help](https://supportpilot.up.railway.app/help/khyber-sole) · [Seven-minute showcase](docs/demo.md)

## How a question becomes an answer

1. PyMuPDF extracts text by page. MiniLM turns overlapping passages into 384-dimensional vectors.
2. PostgreSQL and pgvector find passages within the business’s published selection. Public review can examine up to 16 passages.
3. The model selects a quote. The server checks the text against the source before attaching a citation. Gemini can use an explicitly configured Groq backup.
4. A clear missing answer can generate a ticket when review is complete and the owner enabled escalation. A timeout, ambiguous question or partial search alone cannot trigger that ticket.

See the [AI workflow](docs/ai-flow.md), [official assistant setup](docs/pilot/README.md) and [Railway deployment guide](docs/railway-deployment.md). Apply migrations through 020. Earlier [release checks](docs/release-checks.md) describe the revisions tested.

## Team and evaluation

**Mudassir Munir completed [AI-01 through AI-05](ISSUES.md#day-5).** The [AI workflow](docs/ai-flow.md) covers PDF indexing, workspace search, cited answers and evaluation. The [backend checks](docs/isolation.md) cover chat persistence and ticket resolution. The [Day 5 verification](docs/evaluation.md#ai-05-release-verification) passed all ten AI cases, 68 Python tests and both simulated browser suites on `0610ed5`.

**[Day 4 performance report](docs/day4-performance.pdf)** · Six verified answers and four safe escalations on the [replacement evaluation set](docs/evaluation.md).

| Member | Responsibility | Branch |
|---|---|---|
| Mudassir Munir | AI and integration lead | `feature/ai-mudassir` |
| Muhammad Huzaifa | Backend and database lead | `feature/backend-huzaifa` |
| Syed Zohaib Shah | Frontend and demo lead | `feature/frontend-zohaib` |

## Run SupportPilot locally

Start Docker Desktop and install Python and Node.js. From a fresh clone in PowerShell, follow [the setup guide](docs/setup.md) or run these commands from the repository root.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npx.cmd supabase start
npx.cmd supabase migration up --local
if (!(Test-Path .env)) { Copy-Item .env.example .env }
if (!(Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
```

Use the local URL and keys from `npx.cmd supabase status -o env`. Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SERVICE_ROLE_KEY` in the root .env. Only the URL and publishable key go into the corresponding VITE_SUPABASE fields in frontend/.env. Set VITE_API_URL to http://127.0.0.1:8000 and FRONTEND_ORIGIN to http://localhost:5173.

Set a stable, random `LINK_SECRET` in the root `.env` and keep it server-side. Use `FRONTEND_ORIGIN=http://localhost:5173` and include that exact origin when publishing. Keep `VITE_PUBLIC_HELP=true` in `frontend/.env` for the public portal.

For Gemini, set `AI_PROVIDER=gemini` and configure GEMINI_API_KEY and GEMINI_MODEL in the root .env and set AI_APPROVED_MODEL to `gemini/<exact model name>`. See [public chat settings](docs/railway-deployment.md#public-chat) for optional Groq backup. Keep all private keys out of Git.

Start the API with `.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload`. In a second terminal run `npm.cmd --prefix frontend ci` and then `npm.cmd --prefix frontend run dev`. Open http://localhost:5173, create a workspace, upload a searchable PDF and publish it using a unique assistant slug. Local installations start without the hosted demo workspaces.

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
| 4 | Retry failed requests, identify the active account on mobile and rehearse the handoff | [Demo guide](docs/demo.md) · [Seven fictional screenshots](docs/screenshots/ui04/) |

Start with the [frontend setup and tests](docs/setup.md#frontend). The browser tests simulate authentication and API responses. Day 5 covers the team rehearsal and submission checks.

## Local stack

Local development uses Docker Desktop. Use React and Vite in frontend/, FastAPI in backend/, local Supabase Auth and PostgreSQL with pgvector in supabase/, and local embeddings plus Gemini and Groq API adapters in ai/. Python checks live in tests/ and browser checks in frontend/tests/. Use fictional PDFs in data/samples/.

Railway hosts the combined website and API with hosted Supabase. The original sprint results do not establish production readiness. [MIT license](LICENSE).

## API budget and privacy

Use [Gemini](https://ai.google.dev/gemini-api/docs/pricing) on a free-tier project with no paid billing. Use [GroqCloud Free](https://console.groq.com/docs/rate-limits) as the second provider. Check model quotas before testing. Public chat can use an explicitly configured Groq backup. A provider outage alone does not open a ticket. Use fictional data only.
