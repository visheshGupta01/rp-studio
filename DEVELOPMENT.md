# Development Guide

## Prerequisites

- Node.js version supported by the chosen Vite release.
- npm (or the package manager already selected by the repository).
- Access to the FastAPI development service.
- Access to the backend source/OpenAPI document for contract verification.

## Install and run

Install dependencies and start the Vite development server:

```bash
npm install
npm run dev
```

Run the configured production typecheck/build with `npm run build`.

## Environment configuration

Configure the FastAPI base URL through a Vite environment variable, for example:

```dotenv
VITE_API_BASE_URL=http://localhost:7000
```

Vite variables are bundled into browser code. Never put API keys, passwords, private tokens, or other secrets in variables prefixed with `VITE_`.

## Private network access

If the backend runs on a remote/private host, use the approved SSH port-forwarding setup. Keep FastAPI and llama.cpp private; do not open public inbound access as a workaround.

## Before integrating a feature

1. Check the backend OpenAPI schema.
2. Inspect the implementation and data models.
3. Confirm exact route, method, request, response, and errors.
4. Update the API contract checklist.
5. Implement and test the feature against the real service.

## Data safety

The existing backend uses SQLite. Preserve its data. Do not delete, recreate, or reset the database during frontend development.

## Quality checks

Add and run the lint, typecheck, test, and build scripts that are actually configured in the project. Document any backend-dependent tests that require the private service.
