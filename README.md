# RP Studio

A frontend application for immersive roleplay sessions, character and scenario management, chat history, memory management, and world-state control.

## Project status

The React frontend foundation and first FastAPI integration pass are implemented. Character/scenario list and create views, scenario memory management, chat submission, and scenario history now call the routes in the supplied OpenAPI document. The full product is not yet complete; see the API contract for missing backend capabilities and response-schema limitations.

## Documentation

- [Product and frontend specification](SPECIFICATION.md)
- [Architecture and integration boundaries](ARCHITECTURE.md)
- [Backend API contract and verification checklist](API_CONTRACT.md)
- [Local development and configuration](DEVELOPMENT.md)

## Run the frontend

```bash
npm install
cp .env.example .env
npm run dev
```

The Vite development server prints its local URL in the terminal. The frontend uses the supplied FastAPI contract. Set `VITE_API_BASE_URL` to the reachable backend URL (for example, an SSH-forwarded localhost port).

## Technology direction

- React, Vite, and TypeScript
- Tailwind CSS and Lucide icons
- React Router
- TanStack Query for server state
- Zustand for client/UI state
- React Hook Form and Zod for forms and validation
- React Markdown for rendered conversation content

## Existing service boundaries

- FastAPI backend: `http://localhost:7000`
- llama.cpp inference service: `http://localhost:9931`
- The browser frontend communicates only with FastAPI. It must not call llama.cpp directly.
- Local development may use SSH port forwarding. Do not expose private backend services publicly.

## Important implementation rule

Treat the running backend and its OpenAPI schema/source as authoritative. Do not invent endpoints, fields, or behaviors. Verify every integration before wiring the UI, preserve backward compatibility, and never reset or destructively migrate the existing database as a shortcut.
