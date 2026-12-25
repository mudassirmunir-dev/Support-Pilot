# SupportPilot AI workflow

## Public chat decisions

A guest session identifies the published assistant. Search uses MiniLM embeddings and pgvector within the authorized document selection. The [public reviewer](../ai/public_review.py) asks for a decision and checks the response in Python.

| Situation | Behavior |
|---|---|
| Supported question | Return the verified quote and source page. Similarity alone is insufficient. |
| Missing answer or primary failure | Ask Groq for a second review if [configured](railway-deployment.md#public-chat) with Gemini. |
| Clear missing decision | Automatic ticket creation requires enabled escalation and complete, unfiltered coverage. |
| Ambiguity, invalid output or unresolved outage | Do not automatically file a missing-answer ticket. |
| More than 16 passages | A verified quote can still answer the question. Absence from the reviewed subset cannot prove the policy is silent. |

For example, “What if I get the wrong size?” can match a size exchange clause. That clause does not establish a refund right. See [tests](../tests/ai/test_public_review.py).

## Original member pipeline

Mudassir Munir | AI and integration lead | Days 1–5

The same question can have different answers at different stores. The search
adapter checks membership and restricts results to one workspace before the
selected model sees any policy text.

```mermaid
flowchart TD
    subgraph foundations["Day 1 · Model and sample policies"]
        PDFs["North and South policy PDFs"]
        Model["Local MiniLM encoder · 384 dimensions"]
        APIs["Gemini and Groq connectivity checks"]
    end
    subgraph retrieval["Day 2 · Indexing and search"]
        PDFs --> Pages["Extract text with page numbers"]
        Pages --> Chunks["Split each page into 200-token windows with 30-token overlap"]
        Model --> Index["Embed passages and keep file, page and workspace"]
        Chunks --> Index
        Session["Customer question and authenticated session"] --> Allowed{"Workspace member?"}
        Allowed -->|No| Denied["Deny access"]
        Allowed -->|Yes| Query["Embed question"]
        Model --> Query
        Query --> Search["Filter by workspace and rank by cosine similarity"]
        Index --> Search
    end
    subgraph responses["Day 3 · Answer and cite"]
        Search --> Evidence{"Relevant evidence without conflicting deadlines?"}
        Evidence -->|No| Ticket["Escalate · offer a support ticket"]
        Evidence -->|Yes| Request["Send up to three passages to one provider"]
        APIs -.-> Request
        Request -->|Response| Check{"Exact sentence from the selected passage?"}
        Check -->|Yes| Answer["Answer · cite original file, page and sentence"]
        Check -->|No or uncertain| Ticket
        Request -->|Quota, timeout or service failure| Fallback{"Clear deadline for a timing question?"}
        Fallback -->|Yes| Quote["Excerpt · label and cite the policy sentence"]
        Fallback -->|No| Ticket
    end
```

## Same question, two workspaces

“How long can I return a purchase?”

| Workspace | Live provider | Verified answer | Source |
|---|---|---|---|
| North | Gemini | Return unused items within 14 days of delivery. | [North policy](../data/samples/north/policy.pdf), page 1 |
| South | Groq | Return unused items within 30 days of delivery. | [South policy](../data/samples/south/policy.pdf), page 1 |

Both live calls used local search over the two fictional PDFs. The backend
service test used simulated membership and database responses. The [backend isolation run](isolation.md) later checked persistence with local Supabase and generation disabled.

## Integration and limits

The [chat route](../backend/app/routes/chat.py) verifies the customer before calling
`answer_question`. The [search adapter](../backend/app/workspace_access.py) binds
each lookup to the session and converts the database rows into ranked matches.
The backend saves the question, response mode, text and sources in one message.
When the customer opens a ticket, the database checks ownership of that message
and copies its question. The owner sees the submitted question and reply.

The provider selects a sentence verbatim. The server supplies file and page
from retrieval metadata. Exact matching prevents invented quotes but cannot
prove the sentence answers the question. The provisional cosine cutoff is 0.40.
The local conflict check covers different return or shipping deadlines in days.
Other ambiguities rely on the model. Day 4 retained the cutoff after the initial run.

## How the customer sees each result

The [chat screen](../frontend/src/pages/Chat.jsx) shows the returned text and lets the customer expand each source to inspect its filename, page and quotation. An excerpt carries a **Policy excerpt** label. The customer can open a ticket from any saved message and must confirm before the UI submits its ID.

Compare the [North citation](screenshots/ui04/north.png), [excerpt fallback](screenshots/ui04/fallback.png) and [confirmation](screenshots/ui04/confirm.png). These are simulated UI examples.

See the [evaluation log](evaluation.md) for commands and results.

## Day 4 · Evaluation

| Decision path | Cases | Result |
|---|---|---|
| Provider selected a sentence | 01–06 | Six exact answers with correct pages |
| Retrieval scored below 0.40 | 07 | Express shipping price escalated locally |
| Provider found no supporting policy | 08 | Gemini escalated the restocking fee question |
| Local deadline conflict | 09–10 | Both cases escalated before generation |

The [report](day4-performance.pdf) records 833 ms median latency across all ten cases. The [initial results](day4-initial.jsonl) retain each score and citation.

## Day 5 · Release verification

The [repeat run](day5-release.jsonl) followed the same decision paths as Day 4. Six answers retained their exact citations, three cases escalated locally and Gemini escalated one. See the [timing comparison](evaluation.md#ai-05-release-verification).

The [Day 5 backend verification](isolation.md#day-5-backend-verification) exercised the database search path with generation disabled. Chrome showed the return deadlines as cited excerpts and offered a ticket for the gift question. These checks are separate from the ten scored AI cases.
