# Initial Data Model

Implement only the entities required by the current issue.

## Note

- id
- workspace_id
- product_id, optional
- title, optional
- content
- category_id, optional
- note_type: note | idea | task_candidate | decision_candidate | risk_candidate
- source: manual | voice | import
- created_at
- updated_at
- deleted_at, optional

## Category

- id
- workspace_id
- name
- parent_id, optional
- created_at
- updated_at

## Task

- id
- workspace_id
- product_id, optional
- title
- description, optional
- status: todo | in_progress | done
- priority: low | medium | high | urgent
- due_date, optional
- assignee_id, optional
- source_note_id, optional
- created_at
- updated_at
- completed_at, optional
- deleted_at, optional

## DailyLog

- id
- workspace_id
- log_date
- priority_task_ids
- closing_summary, optional
- created_at
- updated_at

## EntityRelation

Use only when direct foreign keys become insufficient.

- id
- workspace_id
- source_type
- source_id
- target_type
- target_id
- relationship_type
- created_at
