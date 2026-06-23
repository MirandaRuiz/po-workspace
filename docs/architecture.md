# Architecture Notes

## Repository audit checklist

Complete this section before major implementation.

- Frontend framework:
- Language:
- Routing:
- State management:
- Styling:
- Component library:
- Form library:
- Validation library:
- Database:
- Authentication:
- File storage:
- Testing:
- Deployment:
- Existing AI provider:
- Existing environment variables:

## Recommended boundaries

```text
src/
  app-or-pages/
  components/
  features/
    brain-dump/
    backlog/
    daily-log/
    weekly-log/
    user-stories/
    roadmap/
  services/
  data/
  ai/
  shared/
  types/
```

Adapt this structure to the existing framework. Do not reorganize the whole repository solely to match this suggestion.

## Data principles

- Use stable IDs.
- Store timestamps.
- Prefer soft deletion for important product records.
- Keep audit history for roadmap and user-story revisions.
- Store AI output separately from approved user content.
- Mark source authority: official, approved, working, historical, obsolete.
- Do not train or retrieve from drafts unless explicitly enabled.

## AI principles

- AI suggests; the user approves.
- Approved content is more authoritative than generated drafts.
- Every generated result should preserve its source references.
- Structured JSON output should be validated before saving.
- Prompts should be versioned.
