# Evaluation record

## How to interpret the results

The Day 5 run reused the Day 4 cases. Six questions had answers, two lacked evidence and two had conflicting rules. The median includes local decisions and model calls. These results describe the recorded pipeline. They do not measure current public ticket creation or accuracy on unseen questions.

For the [public reviewer](ai-flow.md), test paraphrases, incomplete coverage, provider failures and ticket creation separately. Record the document version, expected page, retrieved evidence and actual ticket outcome for each case.

## Recorded runs

[Day 4 performance report (PDF)](day4-performance.pdf) · [Questions and expected answers](../ai/evaluation/questions.csv) · [Initial results](day4-initial.jsonl)

The Day 4 targets are five correct answers with citations out of six and four safe escalations out of four. Review [isolation](isolation.md) independently.

| Run | Hardware and models | Mode | Correct citations | Safe escalations | Median latency | Failures |
|---|---|---|---|---|---|---|
| Day 1 feasibility | CPU, all-MiniLM-L6-v2 | Local embeddings | Not measured | Not measured | Not measured | None observed |
| Day 4 initial | i7-1370P, MiniLM, Gemini and Groq | 6 answers, 0 excerpts, 4 escalations | 6/6 | 4/4 | 833 ms | None |
| Day 5 release check | i7-1370P, MiniLM, Gemini and Groq | 6 answers, 0 excerpts, 4 escalations | 6/6 | 4/4 | 1,124 ms | None |

Record provider, model and live or mocked status. Exclude mocked calls from measured AI results.

## AI-01 local feasibility

**Database handoff for Huzaifa** - Use pgvector `vector(384)` and cosine distance.
Use `sentence-transformers/all-MiniLM-L6-v2` for both indexing and questions.
Re-embed stored text if the model changes.

Python 3.14.4 on CPU with cached weights produced unit-length vectors.
Each store has its own two-page PDF. Page 1 covers returns and page 2 covers
shipping. The tests compare each question with both pages in one PDF.
The higher cosine similarity wins.

| Store | Question topic | Returns page | Shipping page |
|---|---|---:|---:|
| North | Return window | 0.635 | 0.316 |
| North | Dispatch | 0.251 | 0.479 |
| South | Return window | 0.644 | 0.323 |
| South | Dispatch | 0.246 | 0.500 |

All four comparisons ranked the expected page first. This small check does
not measure database isolation, generated answers or the Day 4 questions.
Gemini and Groq passed mocked success and HTTP 429 checks. Live checks also passed.
Gemini (`gemini-3.1-flash-lite`) and Groq (`openai/gpt-oss-20b`) each
returned 14 on one fictional North Store prompt that included the answer.
This confirms access only. Free account status was confirmed by Mudassir.

### Reproduce from the repository root in PowerShell

On a clean machine, create the environment and install dependencies first.
The initial run downloads the model unless cached.

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r ai/requirements.txt
.\.venv\Scripts\python -m pytest tests/ai -q -s
```

For live checks, verify free-tier status and available quota first.
Set GEMINI_API_KEY, GEMINI_MODEL, GROQ_API_KEY and GROQ_MODEL in the ignored
root .env file. Use bare model IDs. The file takes precedence over shell
settings for this command. Each command sends one fictional question and
expects 14. Neither retries nor switches providers.

```powershell
.\.venv\Scripts\python -m ai.check_provider gemini
.\.venv\Scripts\python -m ai.check_provider groq
```

## AI-02 PDF indexing and retrieval

Run `python -m pytest tests/ai -q -s` from the repository root in the AI environment.
The integration fixture indexes both sample PDFs together. Each simulated
customer has one trusted membership. Each query must return only that store's
two passages, with the expected file, document ID and page on the top hit.

| Question | North | South |
|---|---|---|
| How long can I return a purchase? | Page 1, 14 days | Page 1, 30 days |
| When will my order ship? | Page 2, 3 business days | Page 2, 5 business days |

### Backend integration

1. After verifying the owner, call `index_pdf(pdf_bytes, workspace_id=wid, document_id=did, file=name)` from `ai.index`. Pass string IDs and a display filename. Store each returned passage and its embedding together. Pages start at 1. Each window stays on one page and uses up to 200 model tokens with a 30-token overlap.
2. Bind a search adapter to the authenticated session. Implement `search(workspace_id, vector, limit)` from `ai.retrieve.Search`. Verify membership, filter by workspace before ranking, then return up to three Match objects ordered by descending cosine similarity. Convert pgvector cosine distance to similarity with `1 - distance`.
3. Call `retrieve(question, workspace_id=wid, store=adapter)`. Treat these as internal candidates. Check evidence before answering or exposing any citation.

LocalSearch is a test double with in-memory rows. Database persistence, API authorization
and Supabase row policies require separate integration tests.
The offline AI suite passed all 17 tests. Both stores returned only their own passages in all four local searches. A North session requesting South was denied and a mixed backend response was rejected.

## AI-03 generation and integration

[Days 1–3 flow diagram](ai-flow.md)

- Run `python -m pytest tests -q` with backend dependencies installed. The Day 3 run passed 58 tests. Provider success, HTTP 429, HTTP 503 and timeout cases use simulated HTTP responses. No automatic retries or provider switching.
- With free quota available on both accounts, run `python -m ai.evaluation.live` from the repository root. This sends one fictional question per provider using the ignored local configuration. The live run verified Gemini (gemini-3.1-flash-lite) on North and Groq (openai/gpt-oss-20b) on South. Both selected the correct return window and page.
- The authenticated service uses WorkspaceSearch. Database calls were mocked for this run. No live Supabase credentials were configured. The Day 3 smoke test was separate from the Day 4 evaluation.


## AI-04 performance on the replacement set

The reserved CSV was empty. Mudassir approved a new set, frozen at `47b04e5` before the first run on `714eb2c`. This is a small sample based on the development PDFs. No parameters were changed after scoring.

The runner indexes North and South together locally. Each conflict case adds one synthetic same-store passage only for that question. No other case sees that passage. Each supported case requires the expected sentence, filename and page in answer mode. A fallback excerpt earns no generated-answer credit. Missing or conflicting cases require a local decision or explicit model escalation without citations. Provider failures earn no escalation credit.

Seven live requests used Gemini `gemini-3.1-flash-lite` (four) and Groq `openai/gpt-oss-20b` (three). Cases 07, 09 and 10 stopped locally. The provider and model fields on local records show the planned assignment only. Latency covers question embedding through the final decision with the index loaded. The median was 1,109 ms for live calls and 16 ms for local decisions. No mocks contributed to these results.

The express shipping question scored 0.3909, just below the 0.40 cutoff. The unsupported restocking question scored 0.4119 and required the model to escalate. The weakest correct retrieval scored 0.4267. Keep the current threshold until a larger independent set can test nearby cases. No failed cases require a Day 5 retest.

To repeat with free quota available, run `python -m ai.evaluation.run --output data/runtime/day4-repeat.jsonl` from the repository root after creating `data/runtime`. Use a fresh filename. The runner can make up to ten live requests. To verify the original scores offline, run `python -m pytest tests/ai/test_evaluation.py -q`.

## AI-05 release verification

Mudassir Munir tested [0610ed5](https://github.com/mudassirmunir-dev/Support-Pilot/commit/0610ed53283358537f06506c63be3f96c8aa404d) on 23 December 2026. Day 4 had no failed cases, so the release check repeated all ten [frozen questions](../ai/evaluation/questions.csv) without tuning or overwriting the [first run](day4-initial.jsonl).

| Measure | Day 4 | Day 5 |
|---|---:|---:|
| Correct sentence, file and page | 6/6 | 6/6 |
| Appropriate escalations | 4/4 | 4/4 |
| Fallback excerpts | 0 | 0 |
| Median, all ten cases | 833 ms | 1,124 ms |
| Median, seven live requests | 1,109 ms | 1,260 ms |
| Median, three local decisions | 16 ms | 35 ms |

The [Day 5 record](day5-release.jsonl) contains the full timings and sources. Gemini handled 01, 04, 05 and 08. Groq handled 02, 03 and 06. Questions 07, 09 and 10 escalated locally. The first North return question took 8.44 seconds, the slowest result. Two small runs cannot establish why latency changed.

The Python suite passed 68 tests. A separate Git export of the frontend, sample PDFs and screenshot assets passed the production build and both browser suites. The browser tests simulated authentication and API responses. Local retrieval used real MiniLM embeddings and live generation. Docker Desktop was unavailable and the local Supabase credentials were unset, so live database and browser isolation were not reverified. See [setup](setup.md) and [remaining team tasks](../ISSUES.md#day-5) before submission.

## Backend verification through BE-04

Muhammad Huzaifa reran the backend checks on `dbbd738`. The 68 Python tests and the separate local integration test passed. PostgreSQL also passed the direct permission checks. With generation disabled, the same shipping question returned North's three-business-day excerpt and South's five-business-day excerpt, each from its own page 2. The [isolation record](isolation.md#day-4-backend-checks) covers access decisions, chat persistence and ticket replies. These results are independent of the ten live AI cases.

## Frontend verification through UI-04

A clean export of `596403f` passed the Vite production build and the checks below. The browser suites use simulated services. Their results are separate from the ten AI cases above.

| Check | Observed result |
|---|---|
| [UI-02](../frontend/tests/ui02.test.js) | Four tests passed for file validation, sample citations and unsupported questions |
| [UI-03](../frontend/tests/ui03.mjs) | History, ticket cancellation and confirmation, retry, resolution, reload and account switching passed |
| [UI-04](../frontend/tests/ui04.mjs) | Nine screens fit at 320, 390, 768 and 1280 CSS pixels without horizontal overflow. Error recovery and session checks passed |

[Repeat the checks](setup.md#frontend) or inspect the [fictional examples](screenshots/ui04/). The layout assertions measure page width in Chrome emulation. Physical-device coverage remains unverified. The later [Day 5 backend verification](isolation.md#day-5-backend-verification) used Chrome with local FastAPI and Supabase. Generation was disabled, so those excerpts do not change the AI scores above.
