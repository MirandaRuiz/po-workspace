# Prompt for each Claude task

Copy this prompt and replace the bracketed sections.

## Task

Work only on GitHub issue `[POW-XXX — ISSUE TITLE]`.

## Objective

[Observable user outcome.]

## Context

[Where this fits in the product flow.]

## In scope

- [Behavior 1]
- [Behavior 2]
- [Behavior 3]

## Out of scope

- [Excluded behavior 1]
- [Excluded behavior 2]

## Acceptance criteria

1. [Given / when / then criterion.]
2. [Persistence criterion.]
3. [Validation criterion.]
4. [Error-state criterion.]
5. [Regression criterion.]

## Technical constraints

- Inspect the repository before editing.
- Reuse existing components and conventions.
- Do not change unrelated files.
- Do not introduce a new library unless necessary.
- Do not refactor the entire module.
- Preserve existing behavior.
- Add only the minimum data-model changes required by this issue.

## Before coding

Return:

1. Your understanding of the issue.
2. Files you will create.
3. Files you will modify.
4. Data-model or migration changes.
5. Implementation steps.
6. Risks or assumptions.

Then implement the task.

## After coding

Return:

1. Summary of the implementation.
2. Files changed.
3. Exact verification steps.
4. Tests or checks executed and their results.
5. Known limitations.
6. Suggested branch name.
7. Suggested commit message.
8. Suggested pull-request description.
