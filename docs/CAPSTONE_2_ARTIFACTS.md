# Capstone 2 artifacts for Chapters 3–5

The supplied Final Manuscript is a **structure reference only**. Its law-office facts, participants, results, figures, scores, and conclusions must not be copied into Rent2Go. Use the revised Rent2Go manuscript for project requirements and the VSME interview for validated operational facts.

## Chapter 3 · Methodology

Produce these before formal evaluation:

1. Approved requirements specification and objective traceability matrix.
2. VSME interview guide, consent/communication letter, transcript or coded summary, and client-validation minutes.
3. Agile/Scrum evidence: product backlog, sprint goal, acceptance criteria, task board exports, review notes, retrospectives, and release definition of done.
4. Context diagram, use-case diagram, DFDs, booking state diagram, deployment diagram, and ERD matching the current schema.
5. Data dictionary, API contract, security/RBAC matrix, privacy data inventory, retention proposal, and backup/restore procedure.
6. UI design system, responsive prototypes, accessibility criteria, and role-specific navigation map.
7. Test plan and prepared datasets for unit, integration, end-to-end, authorization, concurrency, receipt review, provider failure, performance, accessibility, compatibility, backup, and UAT.
8. Evaluation design for efficiency, effectiveness, satisfaction, and accessibility: respondent groups, sampling rationale, tasks, success/error/time measures, SUS instrument, scoring formula, ethics/consent, and analysis method.
9. Hardware/software and provider requirements based on measured deployment needs—not copied desktop specifications from an unrelated system.

## Chapter 4 · Results and discussion

Collect actual evidence after the evaluation release is frozen:

- Information-requirement tables corresponding to Objectives 1a–1f, with source and validation date.
- Feature results corresponding to Objectives 2a–2i, with numbered screenshots from the deployed evaluation build and concise workflow explanations.
- Test result register: case ID, objective, role, build/database version, precondition, steps, expected, actual, pass/fail, evidence link, tester, date, and defect.
- Measured booking conflict, permission denial, private receipt/file access, receipt-approval replay, OCR human-review, GPS source, ledger reconciliation, backup/restore, page speed, responsive, keyboard, and accessibility results.
- UAT sign-off and defect-resolution summary.
- Raw anonymized task metrics and SUS responses; calculation workbook; respondent summary; efficiency/effectiveness/satisfaction/accessibility tables with defensible interpretation.
- Limits encountered: provider sandbox behavior, tracker coverage/accuracy, OCR quality, sample size, testing duration, and client-policy dependencies.

Never write a Chapter 4 result from seeded data, a mocked provider response, or an expected outcome. Seeded records are demonstration fixtures only.

## Chapter 5 · Conclusions and recommendations

- Summarize findings objective-by-objective and state whether each was met based on Chapter 4 evidence.
- Separate technical completion from measured usability/acceptance.
- Draw conclusions only from validated requirements, test evidence, and evaluation statistics.
- Recommend prioritized improvements with evidence, business owner, feasibility, and proposed release—not generic future features.
- Retain explicit study limitations and areas for further work.

## Required appendices and handoff bundle

- Communication/consent letters and approved instruments
- Traceability matrix, product backlog, sprint evidence, and acceptance sign-offs
- ERD/DFD/use-case/deployment diagrams and data dictionary
- Test cases, anonymized raw results, SUS calculation workbook, defect register, and UAT sign-off
- Numbered screenshot inventory mapped to build tag and figure caption
- Installation/deployment guide, environment-variable list without values, migration/rollback/backup guide, and provider runbooks
- Role-based user manual with error handling, FAQ, privacy/support process, and screenshots
- Source repository URL, protected branch policy, commit/tag used for evaluation, dependency lockfile, license/asset attribution, and release notes
- Approved agreement/privacy/policy versions and redacted GCash receipt/GPS/payment evidence
