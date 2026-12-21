# SupportPilot

AI Engineering project for document-based customer support. Customers can inspect the source of an answer or ask a human to resolve their question.

**Planning stage.** Implementation files are intentionally empty. There is no runnable application yet. Start with your week 1 task in [Role guides](ROLE-GUIDES.md).

| Member | Responsibility | Branch |
|---|---|---|
| Mudassir Munir | AI and integration lead | `feature/ai-mudassir` |
| Muhammad Huzaifa | Backend and database lead | `feature/backend-huzaifa` |
| Syed Zohaib Shah | Frontend and demo lead | `feature/frontend-zohaib` |

## Project documents

- [Weekly planner](PLANNER.md) and [milestone checks](MILESTONES.md)
- [Task checklist](ISSUES.md) and [pull request workflow](CONTRIBUTING.md)
- [Scope and evaluation](SCOPE.md) and [technical design](ARCHITECTURE.md)

## Repository layout

- `ai/` holds document processing, retrieval, generation and evaluation.
- `backend/` holds the API, authentication and database code.
- `frontend/` holds the React app and its tests.
- `tests/` holds Python tests. `data/samples/` is for fictional policies only.
- `docs/` holds the future setup guide, evaluation report and demo script.

The prototype targets existing laptops with no paid services. See [MIT license](LICENSE).
