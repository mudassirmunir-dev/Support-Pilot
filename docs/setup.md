# Local setup and release checks

Run PowerShell from the repository root. The tested environment used Python 3.14.6, Node 24.21.0, Docker 29.10.1, Supabase CLI 3.8.0, and PostgreSQL 17.12. The backend requirements include the AI packages.

## First setup

Start Docker Desktop. On an existing installation, reuse the virtual environment and keep your current .env.

```powershell
if (!(Test-Path .venv)) { python -m venv .venv }
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
.\.venv\Scripts\python.exe -m pip check
npx.cmd supabase start
npx.cmd supabase migration up --local
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Use the local API URL and publishable key for SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. The backend also needs SUPABASE_SERVICE_ROLE_KEY on a single line. Local values are available from `npx.cmd supabase status -o env` under API_URL, PUBLISHABLE_KEY and SERVICE_ROLE_KEY. Keep that output private. Confirm migrations 001 through 021 with `npx.cmd supabase migration list --local`.

## Public assistant checks

Set a stable, random `LINK_SECRET` in the root `.env` and keep it server-side. Use `FRONTEND_ORIGIN=http://localhost:5173` and include that exact origin when publishing. Keep `VITE_PUBLIC_HELP=true` in `frontend/.env` for the public portal.

Apply migrations through 021. [Publish a test assistant](customer-support.md) before opening its URL. A new local database does not include the hosted workspaces. For the reserved slug, follow [official owner setup](pilot/README.md).

Run the reviewer tests and saved evaluation checks from the root. These checks do not verify a live deployment.

```powershell
.\.venv\Scripts\python.exe -m pytest tests/ai/test_public_review.py tests/ai/test_evaluation.py -q
```

## Repeatable checks

Run all three commands below for BE-04. The first command runs the regular Python suite. The second runs a separate test against the local database. The third verifies database permissions directly. On revision `dbbd738`, the expected results were 68 passes, one integration pass and a final SQL `ROLLBACK` with no errors.

```powershell
.\.venv\Scripts\python.exe -m pytest tests/backend tests/ai -q
.\.venv\Scripts\python.exe -m pytest tests/backend/local_isolation.py -v
Get-Content -Raw supabase/tests/workspace_isolation.sql | docker exec -i supabase_db_Support-Pilot psql -U postgres -v ON_ERROR_STOP=1
```

The first run may download all-MiniLM-L6-v2. With cached weights, set `$env:HF_HUB_OFFLINE='1'` before testing. The explicit local test runs FastAPI in-process, creates five temporary fictional accounts and two stores, assigns customer memberships, uploads both policies, and removes its fixtures on exit. It requires local Supabase on port 54321. It disables generation to exercise citation fallback. The SQL test uses a transaction and ends with ROLLBACK. If the Docker project name differs, find the database container using `docker ps`.

For interactive testing run `.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload` and open http://127.0.0.1:8000/docs. Restart after editing .env.

## Frontend

Use Node.js with npm and an installed copy of Google Chrome. The frontend rerun used Node.js 22.17.0. From the repository root, run these commands in a second PowerShell window.

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run build
node --test tests/ui02.test.js
npm.cmd run test:ui03
npm.cmd run test:ui04
```

The browser suites start their own Vite server and simulate authentication and API calls. UI-04 regenerates [seven screenshots](screenshots/ui04/). Run in a separate checkout if you want to keep existing images untouched.

### Start the live UI

From `frontend/`, run `if (!(Test-Path .env)) { Copy-Item .env.example .env }`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the same local project's URL and publishable key. Set `VITE_API_URL` to `http://127.0.0.1:8000`. Keep service-role and model keys in the backend environment only.

Start FastAPI as described above. Run `npm.cmd run dev -- --port 5173 --strictPort` and open [the dashboard](http://localhost:5173). The default backend origin is `http://localhost:5173`. Restart Vite after changing its environment. Only the [earlier member demo](demo.md#earlier-four-minute-member-demo) needs prepared customer memberships. The backend isolation test removes its temporary accounts.

## API budget and privacy

Use [Gemini](https://ai.google.dev/gemini-api/docs/pricing) on a free-tier project with no paid billing. Use [GroqCloud Free](https://console.groq.com/docs/rate-limits) as the second provider. Check model quotas before testing. Set `AI_PROVIDER=gemini` for Gemini. For optional Groq review, follow [public chat configuration](railway-deployment.md#public-chat). Use fictional data for tests.

Set GEMINI_API_KEY and GEMINI_MODEL in the root .env. For a GroqCloud Free test set GROQ_API_KEY, GROQ_MODEL and AI_PROVIDER=groq. Keep keys on the backend and out of logs. For chat, explicitly approve the exact configured combination with `AI_APPROVED_MODEL=gemini/gemini-3.1-flash-lite` or `AI_APPROVED_MODEL=groq/openai/gpt-oss-20b` for fictional tests only. An unset or mismatched approval disables remote generation for chat. Explicit evaluation and provider probes send fictional inputs when invoked. See [release checks and rollback](release-checks.md).

## Verify the Day 4 AI results

From the repository root, run `.\.venv\Scripts\python.exe -m pytest tests/ai/test_evaluation.py -q` to check the saved results against both PDFs without calling a provider. See the [evaluation instructions](evaluation.md) for a new live run. Use a new output path to preserve the initial scores.

## Day 5 verification commands

Run from the repository root with the sample PDFs present. The browser suites need Chrome and simulate authentication and API responses. UI-04 rewrites demo screenshots, so use a disposable checkout for these checks.

```powershell
.\.venv\Scripts\python.exe -m pytest tests -q
Push-Location frontend
npm.cmd ci
npm.cmd run build
npm.cmd run test:ui03
npm.cmd run test:ui04
Pop-Location
```

For a fresh live provider run, follow the [evaluation instructions](evaluation.md). Preserve both recorded JSONL files and use a new output path. The explicit Supabase checks above run separately.

## Repeat the backend restart check

1. Use a fresh checkout of the revision under test. Follow [First setup](#first-setup), [Repeatable checks](#repeatable-checks) and [Frontend](#frontend). Keep credentials in ignored environment files.
2. Prepare two fictional owners, two North customers and one South customer. Set `AI_PROVIDER=disabled` in the checkout’s ignored root .env before starting FastAPI. This deliberately selects an unknown provider so the app uses excerpt fallback without sending a model request. Follow [Start the live UI](#start-the-live-ui).
3. Upload each store's PDF as its owner. Follow the [demo](demo.md) to check both return windows and resolve the North gift ticket.
4. Stop FastAPI with Ctrl+C and restart it with the same settings. Keep Supabase running. Open a fresh browser session, sign in again and compare the results with the [Day 5 backend verification](isolation.md#day-5-backend-verification).
5. Remove only the temporary test records you created. Restore your previous provider setting before testing generation.
