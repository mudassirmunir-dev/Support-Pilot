# SupportPilot scope

## Current product

A business publishes selected policy PDFs to a branded help page and optional embedded widget. Visitors ask questions without invitations. Owners manage documents, assistant settings and the support queue. The [official assistant](docs/pilot/README.md) uses the same workflow with a reserved slug.

The supported input is searchable PDF text. Scanned images need text extraction first. Public chat explains published rules and cannot authenticate an individual order. See [deployment](docs/railway-deployment.md) and [verification history](docs/release-checks.md).

## Original five-day scope

Build a local multi-business prototype on existing equipment with no paid APIs or hosting. Use fictional English text PDFs only.

## Required by Day 3

- An owner signs up, signs in, creates a workspace and uploads a PDF from the dashboard.
- A pre-enrolled customer signs in, asks a question and sees an API-generated answer with file, page and supporting text. Keep private chat history.
- If evidence is missing, offer a ticket. Allow manual escalation on any reply. The owner can respond and resolve it. The customer sees the saved reply after refresh.
- Demonstrate two isolated businesses. Run the [access checks](docs/isolation.md) before claiming isolation.

## Day 4 backend coverage

The [backend checks](docs/isolation.md#day-4-backend-checks) verified that each customer received the correct store's shipping excerpt, a second customer could see neither the first customer's messages nor tickets, and only the correct owner could resolve the ticket. The local test uses real authentication, retrieval and storage with generation disabled.

## Day 4 frontend coverage

Owners can upload a text PDF up to 5 MB, check its status and resolve tickets. Customers can reopen a workspace after reload to retrieve private history, expand citations and check replies. Signing out clears the active workspace and unsent drafts.

The [browser checks](docs/isolation.md#browser-session-checks) exercise both roles with simulated services. The [demo script](docs/demo.md) includes the team walkthrough and labeled backup images.

## Delivery limits

A cited excerpt is the fallback if generation fails. Report it separately from generated answers. If workspace checks fail, stop the multi-business demo and disclose the failure. Use Day 4 for repairs and Day 5 for delivery.

Defer public onboarding of customers, invitations, payments, public hosting, OCR, analytics, widgets and multilingual support. Real customer use requires further security review, operational monitoring and recovery testing.

## API budget and privacy

Use [Gemini](https://ai.google.dev/gemini-api/docs/pricing) on a free-tier project with no paid billing. Use [GroqCloud Free](https://console.groq.com/docs/rate-limits) as the second provider. Check model quotas before testing. The original member pipeline used one provider per request. Current public chat supports an [explicitly configured backup](docs/railway-deployment.md#public-chat). Use fictional data only.

## Day 4 evidence

Mudassir completed the AI tasks through [AI-04](ISSUES.md#day-4). The [evaluation](docs/evaluation.md) measured ten fictional cases using local retrieval. Seven required live generation requests and three were resolved locally. See the separate [access checks](docs/isolation.md) for database and session coverage.

## Day 5 release boundary

[AI-05](docs/evaluation.md#ai-05-release-verification) verified the existing pipeline without changing the feature set. The [Day 5 backend verification](docs/isolation.md#day-5-backend-verification) used pre-created fictional accounts and local services. Registration, workspace creation and a timed presentation still belong in the [team rehearsal](docs/ui05.md).
