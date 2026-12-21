# Proposed architecture

React and Vite call FastAPI. The API owns authentication, SQLite and file access. It imports the AI package directly. Only the AI package calls ChromaDB, Sentence Transformers and local Ollama.

## Handoffs

- Mudassir exposes `ingest(path, document_id)` and `answer(question)`. PyMuPDF extracts pages. Each chunk carries its document ID, file name and one-based page number.
- Huzaifa validates the session and adds the stored message ID to each answer. Derive ownership from the session. Never accept a customer-supplied role or owner.
- Zohaib uses the examples below in the mock client until week 4. Agree on changes together before modifying a shared field.

## Proposed API

| Request | Purpose |
|---|---|
| POST /register, /login, /logout | Create a customer or manage a session |
| POST /documents | Admin PDF upload |
| POST /chat | Submit a question |
| GET /chat | Own history |
| POST /tickets | Open a ticket for an owned message |
| GET /tickets | Own tickets or authorised staff queue |
| PATCH /tickets/{id} | Staff reply or status update |

Example responses for POST /chat with fictional policy data

```json
{"message_id":1,"mode":"answer","text":"Returns are allowed within 14 days.","sources":[{"file":"returns.pdf","page":2,"excerpt":"Items may be returned within 14 days."}]}
```

```json
{"message_id":2,"mode":"escalate","text":"The policy does not cover this exception. Would you like to open a ticket?","sources":[]}
```

Use mode `excerpt` when only a verified quotation is available. Store uploaded files, SQLite and the vector index under ignored data/runtime/. Keep model weights outside Git.
