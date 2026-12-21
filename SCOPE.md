# Scope and evaluation

Build a local English-language prototype for one organisation using fictional text PDFs. The software and hosting budget is PKR 0. Use existing hardware and free local models.

## Required flows

1. An administrator uploads an approved policy. The system rejects empty or unreadable files.
2. A signed-in customer asks a question, checks the quoted passage and page, and revisits the conversation.
3. When evidence is absent or conflicting, offer staff assistance. A customer may also request help after a cited answer.
4. Staff reply and resolve the ticket. Customers can view only their own conversations and tickets.

## Evaluation

Before tuning, Huzaifa and Zohaib prepare a separate set of 20 answerable and 10 missing or conflicting questions. Agree on expected facts and pages. Keep the questions out of the development examples until week 7. Mudassir runs the frozen pipeline. Two reviewers score each response and resolve disagreements against the PDF.

Target at least 17/20 correct answers with supporting citations and 9/10 appropriate escalations without invented answers. Record median response time, hardware, model and failures. Report actual results even if targets are missed. Any cross-account data exposure blocks release.

## Deferred work

Urdu, OCR, automatic prioritisation, analytics and public hosting are optional future work. If generation is too slow, demonstrate cited excerpts and label that mode clearly in the report.
