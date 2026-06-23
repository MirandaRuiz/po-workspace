# GitHub Workflow

## Branches

Use one branch per issue.

```text
feature/pow-009-create-note
feature/pow-019-note-to-task
fix/pow-021-kanban-persistence
docs/pow-002-project-docs
```

## Commits

Use small commits with a clear intent.

```text
feat(brain-dump): persist new notes
feat(backlog): convert notes into tasks
fix(kanban): retain task status after refresh
docs(project): add architecture notes
refactor(tasks): extract status transition service
test(brain-dump): cover note validation
```

## Pull requests

Each pull request should:

- address one issue;
- include verification steps;
- include screenshots for UI changes;
- avoid unrelated formatting or refactors;
- mention migrations and environment variables;
- close the corresponding issue.

## Suggested labels

- feature
- bug
- documentation
- architecture
- ai
- database
- frontend
- backend
- blocked
- ready
- in-progress
- needs-review
- milestone:mvp
- priority:high
- priority:medium
- priority:low

## Suggested milestones

1. Repository Foundation
2. Brain Dump
3. Backlog
4. Daily Log
5. Weekly Log
6. User Story Generator
7. Roadmap
8. Knowledge and Organization
