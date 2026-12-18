# Architecture and Integration Rules

## System boundary

```
Browser (React/Vite)
       |
       | HTTP requests
       v
FastAPI backend :7000
       |
       | backend-owned inference calls
       v
llama.cpp service :9931
```

The browser must communicate only with FastAPI. The FastAPI service owns orchestration, validation, persistence, and inference integration.

## Frontend responsibilities

- Render application workflows and interaction states.
- Validate user input for usability.
- Call verified FastAPI endpoints through a centralized API client.
- Cache and synchronize server data with TanStack Query.
- Keep transient UI state in Zustand.
- Render markdown safely.

## Backend responsibilities

- Own domain validation and persistence.
- Own SQLite access and migrations.
- Own model/inference calls to llama.cpp.
- Enforce authorization and safety constraints.
- Expose the supported API contract through FastAPI/OpenAPI.

## Suggested frontend organization

```
src/
  app/              # app shell, providers, router
  components/       # shared UI components
  features/
    dashboard/
    characters/
    scenarios/
    chat/
    history/
    memories/
    world-state/
  lib/
    api/             # typed API client and error handling
    query/           # TanStack Query setup
    validation/      # shared Zod schemas
  stores/            # Zustand UI state
  types/             # verified API/domain types
```

Adapt this structure to the actual repository rather than forcing a rewrite.

## Integration sequence

1. Inspect backend source and OpenAPI.
2. Build a route/schema inventory.
3. Mark each operation as implemented, missing, or uncertain.
4. Define TypeScript types from verified schemas.
5. Implement the centralized API client.
6. Integrate one feature at a time.
7. Add error, loading, empty, and success states.
8. Test against the real backend in the intended private network setup.

## Non-negotiable constraints

- No direct browser-to-llama.cpp requests.
- No invented endpoints or response fields.
- No destructive SQLite reset.
- No fake production data.
- No secrets in Vite-exposed variables.
