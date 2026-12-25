# SupportPilot architecture

## Public assistant

The website widget and `/help/{slug}` use guest sessions. The server resolves the published workspace and checks the origin. The official slug also requires the configured owner and workspace IDs. Guest chat does not use the owner’s bearer token.

[Migration 020](supabase/migrations/020_guest_policy_review.sql) supports published passage review. The [reviewer](ai/public_review.py) verifies the selected quote, including matches in overlapping passages from the same document. The server supplies the page reference. A seventeenth candidate signals incomplete coverage. Filtered evidence also prevents a definitive missing decision.

See [public chat decisions](docs/ai-flow.md) and [hosting](docs/railway-deployment.md).

## Authenticated workspaces

For member routes, React uses Supabase Auth for signup, login and logout. FastAPI verifies the session through Supabase Auth. Workspace routes check the authenticated user's membership. The [Supabase client](backend/app/supabase_client.py) sends the caller's token for listing records, creating workspaces and opening or resolving tickets.

Indexing, vector search and chat persistence use backend-only functions with a service-role credential. FastAPI supplies the user ID from the verified session. Each function checks that user's role or membership for the requested workspace before reading or writing data.

## Browser state and roles

[App](frontend/src/App.jsx) restores the session and listens for authentication changes. A newer event takes precedence over a pending session lookup. Changing users remounts the dashboard. Opening a different workspace remounts its screens, and the [list hook](frontend/src/api/useRecords.js) cancels pending history and ticket reads on unmount.

Owners see documents and the support queue. Customers see chat and their tickets. The [API client](frontend/src/api/client.js) sends the session bearer token and requests uncached responses. Reloading returns the user to the workspace list. Reopening a workspace fetches saved records again.

## Database contract

Use supabase/migrations/ as the single migration source. Store workspaces, memberships, documents, chunks, messages and tickets. Each business record carries workspace_id. Messages and tickets also carry customer_id. Enforce same-workspace references and row-level policies. Create a workspace and its owner membership together. Seed customer memberships locally. Customers cannot promote themselves.

Only owners manage documents or resolve tickets. Customers read their own messages and tickets. Owners see tickets in their business and the submitted question, without access to unrelated chat history.

## Member API contract

POST /workspaces creates a workspace. GET /workspaces lists memberships. Prefix the routes below with /workspaces/{workspace_id}.

| Route | Input and result |
|---|---|
| POST /documents | Owner submits one text PDF up to 5 MB as multipart field `file`. Return document ID and indexing status. |
| GET /documents | Owner sees file names and status. |
| POST /chat | Accept question. Return message_id, mode, text and sources. Each source contains file, page and excerpt. |
| GET /chat | Return caller history in this workspace. |
| POST /tickets | Accept an owned message_id. A repeat request returns the existing ticket with its current status. |
| GET /tickets | Return id, message_id, question, status, reply and created_at. The UI matches message_id to mark existing tickets. |
| PATCH /tickets/{id} | Owner sends only `{"reply":"…"}`. The server sets the status to Resolved. |

## Retrieval contract

PyMuPDF extracts pages. Chunk within each page and embed with Sentence Transformers. Use the same model and dimension for indexing and querying. A backend-only search adapter checks membership and restricts pgvector candidates to the authorised workspace before ranking. Never expose raw chunks directly to customers.

The public reviewer can send the question and up to 16 published passages to the approved provider. With Gemini selected, an explicitly enabled Groq backup can review a missing answer or provider failure. Keep secrets server-side. Use fictional data for tests.

## AI decisions through Day 5

The [chat route](backend/app/routes/chat.py) checks customer access, calls [answer_question](backend/app/ai_service.py) and saves the result through `save_chat`. MiniLM embeds 200-token page windows with 30 tokens of overlap. The search adapter returns at most three candidates. The [pipeline](ai/pipeline.py) keeps scores of at least 0.40 and checks for conflicting return or shipping deadlines.

One provider selects an exact sentence. The server verifies the sentence and attaches the original file and page. On an outage, a clear timing question can receive a labelled deadline excerpt. Otherwise the service offers escalation. The [Day 4 results](docs/evaluation.md) cover local retrieval and live generation.

The [Day 5 regression run](docs/evaluation.md#ai-05-release-verification) exercised the same pipeline through LocalSearch on revision `0610ed5`. The six cited answers and four escalation decisions matched Day 4. The database adapter has separate [integration evidence](docs/isolation.md).

## Persistence across restarts

FastAPI reads indexed documents, customer history and ticket replies from Supabase when a user reopens a workspace. The [Day 5 backend verification](docs/isolation.md#day-5-backend-verification) restarted the API and opened a new browser session while PostgreSQL stayed online. A second customer in the same workspace saw neither the first customer's citations nor their ticket.
