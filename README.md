# RP Studio

A frontend application for immersive roleplay sessions, character and scenario management, chat history, memory management, and world-state control.

## Project status

This repository contains the frontend product specification and integration guidance. It is not a claim that the backend already implements every described endpoint or feature. Backend capabilities must be inspected and verified before integration.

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

The Vite development server prints its local URL in the terminal. The current UI is a backend-aware foundation: it intentionally displays empty/unconnected states until the real FastAPI contract is inspected and integrated.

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
