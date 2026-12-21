# Five-day SaaS scope

Build a local multi-business prototype on existing equipment with no paid APIs or hosting. Use fictional English text PDFs only.

## Required by Day 3

- An owner signs up, signs in, creates a workspace and uploads a PDF from the dashboard.
- A pre-enrolled customer signs in, asks a question and sees a API-generated answer with file, page and supporting text. Keep private chat history.
- If evidence is missing, offer a ticket. Allow manual escalation on any reply. The owner can respond and resolve it. The customer sees the saved reply after refresh.
- Demonstrate two isolated businesses. Run the [access checks](docs/isolation.md) before claiming isolation.

## Delivery limits

A cited excerpt is the fallback if generation fails. Report it separately from generated answers. If workspace checks fail, stop the multi-business demo and disclose the failure. Use Day 4 for repairs and Day 5 for delivery.

Defer public onboarding of customers, invitations, payments, public hosting, OCR, analytics, widgets and multilingual support. Real customer use requires further security review, operational monitoring and recovery testing.

## API budget and privacy

Use [Gemini](https://ai.google.dev/gemini-api/docs/pricing) on a free-tier project with no paid billing. Keep [Grok](https://docs.x.ai/developers/models) disabled unless confirmed no-cost access covers the test without paid overage. Select one provider per request. Never switch automatically to a paid service. On quota exhaustion or timeout show a cited excerpt or offer a ticket. Use fictional data only.
