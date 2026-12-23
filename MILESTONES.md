# Five daily milestones

## AI progress

Mudassir completed AI-01 through AI-05. The [task list](ISSUES.md) tracks individual contributions. The checkboxes below track the integrated team demo.

| AI task | Verified result |
|---|---|
| AI-01 · Complete | Both providers responded and MiniLM produced 384 values per vector. |
| AI-02 · Complete | Four local searches returned the correct store and page. |
| AI-03 · Complete | Gemini and Groq selected the correct return windows. Simulated outages exercised the fallback. |
| AI-04 · Complete | [All ten cases passed](docs/day4-performance.pdf). No retrieval changes were needed. |
| AI-05 · Complete | [Release verification](docs/evaluation.md#ai-05-release-verification) preserved six correct citations and four safe escalations on `0610ed5`. |

## Team verification

Check each item on the integrated branch. Record blockers against the [task ID](ISSUES.md).

- [ ] **Day 1 · Prove the stack** — Create a workspace, sign in and deny a second account access. Confirm model and database feasibility.

- [ ] **Day 2 · Upload and retrieve** — Upload one policy per business and confirm the same query returns the correct store-specific answers.

- [ ] **Day 3 · Complete both journeys** — Answer a question, escalate another and resolve a ticket. Reload and check persistence. Freeze features.

- [ ] **Day 4 · Test and repair** — Review actual scores and access tests. Rehearse from a clean checkout and record limitations.

- [ ] **Day 5 · Release and present** — Submit the tested revision, setup guide, evaluation and demo. Disclose incomplete features.

Day 1 requires a free-access check for Gemini and Groq. Day 3 includes a simulated quota failure without a paid retry.
