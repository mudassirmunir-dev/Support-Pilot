# Evaluation record

The reserved evaluation is pending. On Day 1 Huzaifa and Zohaib reserve six answerable questions and four missing or conflicting cases across both businesses. Include the same question with different correct answers. Record expected pages and keep the set separate from tuning.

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
