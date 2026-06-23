# MVP Backlog

## Milestone 0 — Repository foundation

### POW-001 Audit the existing repository
Document the current stack, routes, components, state management, data sources, and technical debt.

### POW-002 Add project documentation
Add CLAUDE.md and the initial files under `/docs`.

### POW-003 Define local development setup
Document installation, environment variables, start command, build command, and test command.

### POW-004 Establish code quality checks
Add or confirm formatting, linting, type checking, and a build validation command.

## Milestone 1 — Workspace foundation

### POW-005 Create the application shell
Implement persistent navigation, page container, header, and responsive desktop behavior.

### POW-006 Define shared UI states
Create reusable loading, empty, error, confirmation, and toast patterns.

### POW-007 Configure persistence
Connect the application to the selected database and document environment variables.

### POW-008 Create a default workspace
Allow the user to create or initialize one workspace.

## Milestone 2 — Brain Dump

### POW-009 Create a note
Create and persist a Brain Dump note.

### POW-010 List notes
Display notes ordered by most recent.

### POW-011 Edit and delete notes
Support editing and safe deletion.

### POW-012 Create categories
Create, rename, and delete a category.

### POW-013 Create nested categories
Allow one level of parent and child categories.

### POW-014 Assign a category to a note
Categorize and recategorize notes.

### POW-015 Filter Brain Dump
Filter by date, category, and note type.

### POW-016 Suggest a note title
Generate or infer a concise title from the note content.

### POW-017 Suggest a note type
Suggest note, idea, task, decision, or risk without automatically changing the user's content.

## Milestone 3 — Backlog

### POW-018 Create a task manually
Create and persist a backlog task.

### POW-019 Convert a note into a task
Create a task from a note while preserving the relationship.

### POW-020 Display the three-column Kanban
Show Todo, In Progress, and Done.

### POW-021 Move tasks between columns
Persist status changes after drag and drop.

### POW-022 Edit task details
Edit title, description, priority, due date, and status.

### POW-023 Delete or archive a task
Safely remove a task from active views.

### POW-024 Filter the backlog
Filter by priority, due date, status, and source.

## Milestone 4 — Daily Log

### POW-025 Create today's Daily Log
Create one log per workspace and date.

### POW-026 Select top three priorities
Choose up to three backlog tasks.

### POW-027 Display today's Brain Dump
Show notes created on the selected date.

### POW-028 Complete daily priorities
Update task status from the Daily Log.

### POW-029 Close the day
Save completed work, pending work, blockers, and a closing summary.

### POW-030 Carry unfinished priorities forward
Offer to add incomplete priorities to the next working day.

## Milestone 5 — Weekly Log

### POW-031 Create weekly planning
Define Product Owner and team priorities for the week.

### POW-032 Track weekly status
Show owner, expected date, confidence, and status.

### POW-033 Generate planned-versus-completed summary
Compare the beginning and end of the week.

### POW-034 Create executive weekly view
Generate a clean one-page visual summary.

## Milestone 6 — User Story Generator

### POW-035 Create the user-story input form
Capture requirement, product, epic, context, and expected outcome.

### POW-036 Generate a structured user story
Return title, story statement, context, scope, acceptance criteria, rules, dependencies, and risks.

### POW-037 Edit and save a generated story
Save user edits without overwriting the original AI draft.

### POW-038 Version user stories
Track draft, reviewed, approved, final, and implemented states.

### POW-039 Build approved-story examples
Use only approved or final stories as style references.

### POW-040 Add quality checks
Detect missing error behavior, analytics, dependencies, exceptions, or conflicting rules.

## Milestone 7 — Roadmap

### POW-041 Create roadmap lanes
Create editable lanes by squad, product, or workstream.

### POW-042 Create roadmap items
Add epics, features, releases, or milestones.

### POW-043 Move and resize roadmap items
Persist changes to dates and lanes.

### POW-044 Save roadmap baseline
Create an immutable planning snapshot.

### POW-045 Compare baseline with current roadmap
Show delays, additions, removals, and scope changes.

### POW-046 Record roadmap change reasons
Require or request a reason for meaningful date changes.

## Milestone 8 — Knowledge and organization

### POW-047 Add manual document upload
Upload and index supported files.

### POW-048 Add global keyword search
Search notes, tasks, stories, roadmap items, and documents.

### POW-049 Add semantic search
Return synthesized answers with sources and missing-information warnings.

### POW-050 Create people profiles
Store role, team, responsibilities, approvals, and related product areas.

### POW-051 Create a basic organization chart
Build reporting relationships with drag and drop.

### POW-052 Add stakeholder views
Create influence-interest, squad, and RACI views.
