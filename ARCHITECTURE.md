# Five-day prototype architecture

React and Vite call FastAPI on localhost. FastAPI stores messages and tickets in SQLite and imports the AI package directly. One demo customer and one simulated staff view share fictional data.

## Integration contract

Mudassir loads data/samples/ at startup with PyMuPDF and exposes `answer(question)`. Compare page embeddings in memory using cosine similarity. If the local model cannot run on Day 1, use TF-IDF search and disclose the fallback. No vector server is required. Return a cited excerpt or escalate. Only use answer mode if optional Ollama generation is working.

Huzaifa adds message_id to the response. Zohaib uses the same fields in mocks and live calls. Store runtime data under data/runtime/.

| Endpoint | Request and result |
|---|---|
| POST /chat | Accept question, return a saved response as shown below |
| POST /tickets | Accept message_id, return a ticket with id, message_id, question, status and reply |
| GET /tickets | Return a list of tickets for the local demo |
| PATCH /tickets/{id} | Accept reply and status, return the updated ticket |

Status starts as Open and becomes Resolved after a staff reply.

Example responses for POST /chat with fictional policy data

```json
{"message_id":1,"mode":"excerpt","text":"Items may be returned within 14 days.","sources":[{"file":"returns.pdf","page":2,"excerpt":"Items may be returned within 14 days."}]}
```

```json
{"message_id":2,"mode":"escalate","text":"The policy does not cover this exception. Would you like to open a ticket?","sources":[]}
```
