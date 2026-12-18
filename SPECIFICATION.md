# RP Studio — Product and Frontend Specification

## 1. Purpose

Build a polished frontend for a local-first roleplay studio. The application should let a user manage characters and scenarios, start immersive conversations, review chat history, inspect/edit memories, and control scenario/world state.

This document records the requirements and technical direction supplied for the project. Where a detail depends on the existing backend, implementation must verify the actual backend rather than assume support.

## 2. Technology stack

- React + Vite + TypeScript.
- Tailwind CSS for styling.
- Lucide for icons.
- React Router for navigation.
- TanStack Query for API/server state and caching.
- Zustand for client-side UI state.
- React Hook Form + Zod for forms and validation.
- React Markdown for rendering markdown in assistant/chat content.

## 3. Existing services and runtime

- FastAPI application at `http://localhost:7000`.
- llama.cpp inference API at `http://localhost:9931`.
- Existing inference model: Qwen 27B Q8.
- Existing runtime context target: 32K.
- The current compute environment includes an A100 GPU.

The frontend must call the FastAPI backend only. It must not call the llama.cpp inference endpoint directly.

## 4. Local development and network access

Use SSH port forwarding where needed to access services running on the private host. Keep the backend and inference service private; do not expose either service directly to the public internet merely to make browser development easier.

## 5. Backend-first integration

Before implementing API calls:
1. Inspect the backend repository and its current source.
2. Inspect the FastAPI OpenAPI document.
3. Confirm the actual request/response models, status codes, and error behavior.
4. Identify which requested operations already exist and which are missing.
5. Keep frontend types aligned with verified backend schemas.

Do not invent API routes, request fields, response fields, or backend capabilities.

## 6. Compatibility and data safety

- Keep additions backward-compatible.
- Do not reset the existing SQLite database.
- Do not use destructive schema changes as a shortcut.
- Do not replace real backend data with mock data in the integrated application.
- If a requested operation is not supported, document it as a backend gap rather than simulating success.

## 7. Application areas

The frontend should provide clear navigation and dedicated workflows for:
- Dashboard / home.
- Character library and character details.
- Scenario library and scenario setup.
- Scenario-to-character assignment.
- Immersive chat.
- Chat history.
- Memory management.
- Scene and world-state controls.

## 8. Dashboard

Provide a useful overview and clear entry points into the primary workflows. Dashboard values must come from verified backend data where available. Do not present fabricated activity, counts, or status as real.

## 9. Character library

Support browsing and managing roleplay characters using the fields and operations that the backend actually exposes. Character create, read, update, and delete behavior must be verified against the backend before being enabled in the UI.

## 10. Scenario library

Support browsing and managing scenarios. Scenario fields, persistence behavior, and CRUD operations must match the actual backend models and routes.

## 11. Scenario setup

Provide a scenario setup workflow that allows the user to configure a scenario and assign the intended characters. Validate the assignment flow against the backend's actual scenario-character relationship model.

## 12. Chat experience

The chat view should prioritize an immersive, readable conversation experience. Render supported markdown safely and preserve the distinction between user and model messages. Use the FastAPI service for chat operations; never send browser requests directly to llama.cpp.

## 13. Chat history

Provide a history view for conversations/sessions when supported by the backend. Verify list, detail, pagination, and deletion capabilities rather than assuming all are implemented.

## 14. Memory management

Provide a dedicated interface for inspecting and managing roleplay memories. Memory categories, editing, deletion, and persistence semantics must follow the backend's real data model and endpoints.

## 15. Scene and world-state controller

Provide a scene/world-state interface for relevant state such as:
- Current scene and setting.
- Characters present.
- Current time or scene progression, if represented by the backend.
- Character state and other world-state attributes.
- Outfit or appearance details when supported by the model.

The UI must not invent world-state fields. Confirm the backend schema first.

## 16. Reset controls

Any reset action must clearly communicate its scope and consequences, require deliberate user confirmation, and call only a verified backend operation. Never silently clear persistent data.

## 17. API resource areas to inspect

Inspect the backend API for the following resource groups:
- Characters.
- Scenarios.
- Scenario-character assignments.
- Chat / message generation.
- Conversation or session history.
- Memories.
- World state.
- Reset operations.

This list is an inspection checklist, not a declaration that every endpoint already exists.

## 18. Missing backend operations

Some list/detail/delete operations may not yet exist. In particular, verify missing GET and DELETE routes for the resource groups above. Record each gap and its impact. Do not fabricate frontend-only endpoints or fake a successful operation.

## 19. API state and caching

Use TanStack Query for server state, including loading, error, empty, and success states. Invalidate or update relevant queries after mutations. Avoid duplicating server data in Zustand.

## 20. Client-side state

Use Zustand for transient client/UI state where appropriate, such as active navigation state, open panels, or local chat presentation preferences. Persistent domain data remains owned by the backend.

## 21. Forms and validation

Use React Hook Form with Zod schemas. Keep validation consistent with verified backend constraints. Show useful field-level errors and accessible labels.

## 22. Markdown rendering

Use React Markdown for message content. Treat all model/user-provided content as untrusted input and configure rendering safely; do not allow arbitrary script execution or unsafe HTML.

## 23. Visual and interaction quality

The application should feel cohesive and production-quality:
- Clear information hierarchy and navigation.
- Responsive layouts.
- Consistent spacing, typography, surfaces, and interaction states.
- Useful loading, empty, error, and confirmation states.
- Accessible labels, keyboard navigation, focus indicators, and adequate contrast.
- Lucide icons used consistently rather than mixing unrelated icon styles.

## 24. Error handling

Handle network failures, backend validation errors, unavailable services, and unexpected responses explicitly. Display actionable feedback without exposing secrets, stack traces, or internal infrastructure details to end users.

## 25. Security

- Do not put secrets or private service credentials in frontend code.
- Do not expose the inference service directly to browsers.
- Treat API responses and model-generated text as untrusted.
- Validate inputs on the frontend for usability, while relying on backend validation for enforcement.
- Avoid logging private conversation content unnecessarily.

## 26. Configuration

Keep environment-specific configuration out of source code. Document required Vite environment variables and ensure browser-exposed variables contain no secrets. The frontend should use a configurable FastAPI base URL appropriate to the development setup.

## 27. Performance

Use query caching and sensible loading boundaries. Avoid unnecessary rerenders and oversized initial bundles. Keep long conversation views responsive and use pagination or incremental loading if the backend supports it.

## 28. Testing

Add tests for important UI flows and API integration behavior. Test loading, empty, error, validation, and successful states. Mock network boundaries in isolated frontend tests, but do not ship mock data as production application data.

## 29. Maintainability

Use TypeScript types, reusable components, a clear feature-oriented structure, and centralized API clients. Keep API schemas and frontend domain types synchronized with the verified backend contract.

## 30. Delivery expectations

Deliver a complete, usable frontend foundation with documentation for setup, configuration, architecture, and API integration. Clearly identify backend dependencies and unimplemented backend capabilities.

## 31. Acceptance criteria

- The application uses the specified React/Vite/TypeScript stack.
- All browser-side domain requests go through FastAPI.
- The frontend does not call llama.cpp directly.
- The existing SQLite data is preserved.
- API routes and schemas are verified against backend source/OpenAPI.
- Unsupported backend operations are identified rather than faked.
- Character, scenario, assignment, chat, history, memory, world-state, and reset workflows are represented according to verified backend capabilities.
- Forms are validated and accessible.
- Loading, empty, error, and success states are handled.
- The application is responsive and has a consistent visual system.
- Setup and integration instructions are documented.
