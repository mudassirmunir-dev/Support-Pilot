# SupportPilot

AI Engineering project for document-based customer support. Customers can inspect the source of an answer or ask a human to resolve their question.

**Planning stage.** Implementation files are intentionally empty. There is no runnable application yet. Start with your Day 1 task in [Role guides](ROLE-GUIDES.md).

| Member | Responsibility | Branch |
|---|---|---|
| Mudassir Munir | AI and integration lead | `feature/ai-mudassir` |
| Muhammad Huzaifa | Backend and database lead | `feature/backend-huzaifa` |
| Syed Zohaib Shah | Frontend and demo lead | `feature/frontend-zohaib` |

## Five-day delivery plan

Build one local demo with fictional data. A customer asks about a policy, checks the PDF citation and opens a ticket when evidence is missing. Staff reply and resolve it. Aim for a working flow by Day 3, testing on Day 4 and submission on Day 5. Local LLM generation is optional.

## Project documents

- [Five-day planner](PLANNER.md) and [milestone checks](MILESTONES.md)
- [Task checklist](ISSUES.md) and [pull request workflow](CONTRIBUTING.md)
- [Scope and evaluation](SCOPE.md) and [technical design](ARCHITECTURE.md)

## Repository layout

- `ai/` holds document processing, retrieval, generation and evaluation.
- `backend/` holds the API, authentication and database code.
- `frontend/` holds the React app and its tests.
- `tests/` holds Python tests. `data/samples/` is for fictional policies only.
- `docs/` holds the future setup guide, evaluation report and demo script.

The prototype targets existing laptops with no paid services. See [MIT license](LICENSE).
