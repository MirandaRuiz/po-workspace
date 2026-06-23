# Claude Project Instructions

## Product
Product Owner Workspace is an intelligent operating system for Product Owners. It centralizes notes, tasks, user stories, priorities, roadmaps, decisions, stakeholders, and product knowledge.

## Core product principle
Capture information once, connect it to the relevant product context, and convert it into actionable work.

## Current MVP flow
Brain Dump → Categorization → Convert to Task → Kanban Backlog → Daily Log → Weekly Summary.

## Working rules

1. Inspect the existing repository before proposing code.
2. Do not rewrite working modules unless the task explicitly requires it.
3. Work on one issue at a time.
4. Before coding, provide:
   - files to create;
   - files to modify;
   - data model changes;
   - implementation steps;
   - risks.
5. Wait for explicit approval only when the requested implementation would destroy or migrate existing data. Otherwise proceed with the smallest safe implementation.
6. Reuse existing components, styles, utilities, and conventions.
7. Do not introduce a new library when the existing stack can solve the problem.
8. Do not change unrelated files.
9. Keep domain logic separate from UI components.
10. Every feature must include loading, empty, success, and error states where applicable.
11. Persist real data. Mock data is allowed only when the issue explicitly requests a prototype.
12. Add validation and clear user-facing error messages.
13. Add or update tests for business-critical behavior.
14. Update documentation when architecture, data models, environment variables, or setup steps change.
15. At the end, report:
    - what changed;
    - files changed;
    - how to test;
    - known limitations;
    - suggested commit message.

## Definition of Done

A task is complete only when:

- Acceptance criteria pass.
- Data persists after refresh when persistence is part of the feature.
- Existing flows still work.
- Loading, empty, and error states are covered.
- No obvious console errors remain.
- Code follows the current project conventions.
- Relevant tests pass.
- Documentation is updated.
- The task can be demonstrated in a short end-to-end flow.

## Architecture boundaries

Prefer these conceptual layers:

- UI/components: rendering and user interaction.
- Features/modules: feature-specific orchestration.
- Domain/services: business rules.
- Data/repositories: database and external integrations.
- AI/prompts: prompt templates, schemas, retrieval, and evaluation.
- Shared: reusable types, utilities, validation, and design system.

## Product entities

- Workspace
- Product
- User
- Note
- Category
- Task
- Epic
- UserStory
- DailyLog
- WeeklyLog
- Roadmap
- RoadmapItem
- Person
- Team
- Decision
- Risk
- Source
- Document
- EntityRelation

Do not create all entities at once. Add only what the current issue needs.
