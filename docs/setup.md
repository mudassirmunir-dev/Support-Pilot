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

Use the local API URL and publishable key for SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. The backend also needs SUPABASE_SERVICE_ROLE_KEY on a single line. Local values are available from `npx.cmd supabase status -o env` under API_URL, PUBLISHABLE_KEY and SERVICE_ROLE_KEY. Keep that output private. Confirm migrations 001 through 010 with `npx.cmd supabase migration list --local`.

## Repeatable checks

```powershell
.\.venv\Scripts\python.exe -m pytest tests/backend tests/ai -q
.\.venv\Scripts\python.exe -m pytest tests/backend/local_isolation.py -v
Get-Content -Raw supabase/tests/workspace_isolation.sql | docker exec -i supabase_db_Support-Pilot psql -U postgres -v ON_ERROR_STOP=1
```

The first run may download all-MiniLM-L6-v2. With cached weights, set `$env:HF_HUB_OFFLINE='1'` before testing. The explicit local test runs FastAPI in-process, creates five temporary fictional accounts and two stores, assigns customer memberships, uploads both policies, and removes its fixtures on exit. It requires local Supabase on port 54321. It disables generation to exercise citation fallback. The SQL test uses a transaction and ends with ROLLBACK. If the Docker project name differs, find the database container using `docker ps`.

For interactive testing run `.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload` and open http://127.0.0.1:8000/docs. Restart after editing .env.

## API budget and privacy

Use [Gemini](https://ai.google.dev/gemini-api/docs/pricing) on a free-tier project with no paid billing. Use [GroqCloud Free](https://console.groq.com/docs/rate-limits) as the second provider. Check model quotas before testing. Select one provider per request. Never switch automatically to a paid service. On quota exhaustion or timeout show a cited excerpt or offer a ticket. Use fictional data only.

Set GEMINI_API_KEY and GEMINI_MODEL in the root .env. For a GroqCloud Free test set GROQ_API_KEY, GROQ_MODEL and AI_PROVIDER=groq. Keep keys on the backend and out of logs. Restore AI_PROVIDER=gemini after testing.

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
