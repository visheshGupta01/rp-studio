# Backend API Contract — Verification Checklist

This file is deliberately a verification checklist, not an invented API specification. The FastAPI application's OpenAPI document and backend source are authoritative.

## Base service

Development default: `http://localhost:7000`

Inference service: `http://localhost:9931` (backend-only; never call from the browser).

## Resource inventory

| Resource area | Operations to verify |
|---|---|
| Characters | List, detail, create, update, delete |
| Scenarios | List, detail, create, update, delete |
| Scenario-character assignments | Read assignments, add/remove/update assignments |
| Chat | Send message, stream/receive response, retrieve session context |
| History | List conversations/sessions, retrieve details, pagination, delete if supported |
| Memories | List, inspect, create/update/delete if supported |
| World state | Read current state, update supported state fields |
| Reset | Identify exact reset scope and confirmation requirements |

## Contract capture template

For every verified endpoint, record:

- HTTP method and path.
- Authentication requirements.
- Request schema.
- Response schema.
- Success status codes.
- Error status codes and error body.
- Pagination/filtering behavior.
- Side effects and persistence behavior.
- Whether the operation is safe to retry.

## Backend gaps

Create a clearly labeled gap for every operation required by the UI but absent from the backend. GET and DELETE operations are specifically worth checking; do not assume they exist simply because a create/update operation exists.

## Client implementation rules

- Centralize base URL and request handling.
- Derive TypeScript types from the actual OpenAPI schema where practical.
- Handle non-2xx responses consistently.
- Do not silently convert errors into empty successful results.
- Do not fabricate IDs, records, or success responses.
- Invalidate relevant TanStack Query caches after successful mutations.
