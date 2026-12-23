# Evaluation record



On Day 4 Mudassir runs all ten. Target at least five of six supported answers with the correct page and four of four appropriate escalations. Report generated and excerpt results separately. Review [isolation](isolation.md) independently.

| Run | Hardware and models | Mode | Correct citations | Safe escalations | Median latency | Failures |
|---|---|---|---|---|---|---|
| Day 1 feasibility | CPU, all-MiniLM-L6-v2 | Local embeddings | Not measured | Not measured | Not measured | None observed |
| Day 4 initial | Pending | | | | | |
| Day 5 retest | Pending | | | | | |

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
not measure database isolation, generated answers or the reserved questions.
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
- The authenticated service uses WorkspaceSearch. Database calls were mocked for this run. No live Supabase credentials were configured. The reserved Day 4 questions were not used.
