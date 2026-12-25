# SupportPilot midpoint showcase

Mudassir Munir worked on AI and integration, Muhammad Huzaifa on the backend and database, and Syed Zohaib Shah on the frontend and user experience.

## Seven-minute presentation

| Time | Slide | Presenter cue |
|---|---|---|
| 0:00–0:20 | Introduction | Introduce the team and the customer support problem. |
| 0:20–1:00 | Problem | A shopper says “wrong size” while a store writes “size exchange.” Why should the shopper have to guess the wording? |
| 1:00–3:00 | Approach | Explain page extraction, 200-token chunks with 30-token overlap, MiniLM embeddings, cosine similarity, workspace filtering and quote verification. |
| 3:00–5:00 | Live demo | Use the two public examples below. Keep the screenshots on slide 4 available offline. |
| 5:00–6:00 | Results | The [Day 5 regression](evaluation.md) recorded six correct cited answers and four appropriate escalations. Median time was 1.12 seconds across ten reused cases. |
| 6:00–7:00 | Lessons | Discuss the missed exchange clause, wider review and backup model. Propose fresh paraphrases and longer documents. |

Open both portals before the talk. These are the recorded examples. Check the published versions before presenting.

- [Khyber Sole](https://supportpilot.up.railway.app/help/khyber-sole) — “What if I get the wrong size?” Page 2 allowed a size exchange or replacement within seven days of delivery.
- [SupportPilot](https://supportpilot.up.railway.app/help/supportpilot) — “How many PDFs can I upload without paying?” Page 1 listed five documents per workspace.

Reserve three minutes for questions. Explain why a verified quote may still be irrelevant and why partial retrieval cannot prove that an answer is missing. Avoid creating test tickets on public workspaces.

## Earlier four-minute member demo

**Presenter** — Syed Zohaib Shah, frontend and demo lead

**Day 4 rehearsal materials** — [Mobile North](screenshots/ui04/north.png) · [Mobile South](screenshots/ui04/south.png) · [All seven backups](screenshots/ui04/). Browser checks passed on `596403f` with simulated services. Use the [live UI setup](setup.md#start-the-live-ui) for the team rehearsal.

**Opening line** — “Two stores use the same support portal. Watch what happens when their customers ask the same question, then when one customer needs a person to step in.”

See the [Day 5 handoffs, backup sequence and submission links](ui05.md).

## Before presenting

- Follow [local setup](setup.md). Use a clean browser profile, fictional accounts and the two sample PDFs. Keep keys and passwords off screen.
- Prepare a North owner, a North customer and a South customer with their respective memberships. Index [South’s policy](../data/samples/south/policy.pdf) beforehand. Keep [North’s policy](../data/samples/north/policy.pdf) ready for upload.
- Verify the active provider with the AI lead. Name Gemini or Groq according to the running configuration. The default is Gemini. Keep the [evaluation record](evaluation.md) open.
- Open the backup images linked below in advance. If the live system fails, say “I’m switching to a recorded example using fictional accounts and simulated API responses.”

Before the ticket handoff, Huzaifa should confirm that the North owner can see the submitted question. After resolving it, reopen the customer account and match the saved reply to that ticket. The [backend checks](isolation.md#day-4-backend-checks) provide the expected access results.

## Presenter cues

### 0:00–0:45 · Set up the business

Show **Create your workspace** and the signup form. With a disposable owner login, enter a new workspace name and choose **Create workspace**. Switch to the prepared North owner for the remaining steps. Check the email in the header, open **North Store**, select the North PDF and click **Upload PDF**. Wait for the document status before continuing. Avoid duplicate uploads on repeat runs.

**Say** — “The owner provides the policy. Customers can ask about it without access to document management.”

If a scan is rejected, show the [upload error](screenshots/ui04/upload-error.png), select the text-based sample and retry. Use **Refresh** beside Documents if necessary.

### 0:45–1:30 · Check a source

Sign out, sign in as the North customer and open **North Store**. Ask **How long do I have to return an item?** Expand the citation and read the sentence on page 1. Reload the browser, reopen North Store from the dashboard and locate the saved question.

**Say** — “North gives customers 14 days from delivery for unused items. You can check the wording directly on page 1.”

Backup — [North answer and citation on mobile](screenshots/ui04/north.png).

### 1:30–2:40 · Hand off to the owner

Ask **Can I return a gift without a receipt?** The policy does not specify a gift exception. Select **Open a ticket** under that answer, review the question, then **Confirm ticket**. Point out **Open** in My tickets. If the model answers directly, manual escalation is still available.

Sign out and switch to the North owner. Open the store and find the question in **Support queue**. Enter “Please bring the gift order number so we can check the purchase.” Choose **Reply and resolve**. Switch back to the customer. Find **My tickets** in the workspace and use **Refresh** to show the saved reply.

**Say** — “The owner sees the submitted question in the queue. The customer can come back later to read the reply.”

Backups — [Confirmation](screenshots/ui04/confirm.png) · [Owner queue](screenshots/ui04/owner.png) · [Customer tracking](screenshots/ui04/resolved.png).

### 2:40–3:20 · Change accounts

Sign out and reload. Confirm that the landing page appears. Sign in as the South customer, verify the email and open **South Store**. Repeat the exact return question. Expand page 1 and check that North’s ticket, draft and 14-day answer are absent.

**Say** — “South allows 30 days. The question stayed the same, but this customer sees South’s policy and their own history.”

Backup — [South answer and citation on mobile](screenshots/ui04/south.png).

### 3:20–4:00 · Explain the fallback and limits

Show the [simulated quota fallback](screenshots/ui04/fallback.png). Point to **Policy excerpt** and the citation. Say “This example simulates a provider limit. When there is enough evidence, we can still show a passage. Otherwise the customer can ask a person.”

Show [Mudassir’s Day 4 report](day4-performance.pdf) alongside the [Day 5 verification](evaluation.md#ai-05-release-verification). The [evaluation](evaluation.md) used seven live requests and three local decisions. Six supported cases had correct citations and four unsupported cases escalated correctly. The median was 833 ms across those ten cases. These figures describe the small AI evaluation, not browser timing or a production guarantee.

## Rehearsal checks

Follow the [frontend checks](setup.md#frontend) to rebuild and regenerate the seven labeled images. Tests use simulated auth and API responses. They check browser behavior only. Use the [isolation checklist](isolation.md) for live access controls.

- **Layout** — Check horizontal overflow at 320, 390, 768 and 1280 CSS pixels on landing, registration, login, dashboard, history, confirmation, upload error, owner queue and customer tracking.
- **Recovery** — Retry workspace and history failures. Check empty and rejected PDFs. Verify unsent questions and owner replies survive failed requests.
- **Sessions** — Reload and reopen a workspace to see saved history and ticket status. Change accounts, sign out, then reload. Confirm no previous draft, citation or ticket remains visible to the next user.

## Day 5 presenter note

The same ten cases passed again with a median of 1,124 ms. Allow time for the first answer. The slowest request took 8.44 seconds. Distinguish the simulated UI rehearsal from the seven live evaluation calls and the [Day 5 backend verification](isolation.md#day-5-backend-verification). In the backend run, Chrome used local accounts with generation disabled. After resolving the ticket, sign back in as the original customer and show the saved reply. Switch to the second North customer and check that their conversation and ticket list are empty.
