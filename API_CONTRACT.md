# Backend API Contract — Supplied OpenAPI 3.1

The frontend API client is based on the OpenAPI JSON supplied in the project conversation. FastAPI base URL defaults to `http://localhost:7000`; configure `VITE_API_BASE_URL` for the actual forwarded/local address. The browser calls FastAPI only, never llama.cpp.

## Implemented client routes

| Method | Path | Frontend usage |
|---|---|---|
| GET | `/characters` | Character library |
| POST | `/characters` | Create character |
| PATCH | `/characters/{character_id}` | Edit character fields in the character library |
| GET | `/scenarios` | Scenario library and selectors |
| POST | `/scenarios` | Create scenario |
| PATCH | `/scenarios/{scenario_id}` | Edit scenario fields in the scenario library |
| POST | `/scenarios/{scenario_id}/characters` | Add a library character to a scenario cast |
| PATCH | `/scenarios/{scenario_id}/characters/{character_id}` | Edit scenario-specific character state |
| GET/POST | `/scenarios/{scenario_id}/memories` | List and create memories |
| PATCH/DELETE | `/scenarios/{scenario_id}/memories/{memory_id}` | Edit and delete saved memories |
| PUT | `/scenarios/{scenario_id}/world/{key}` | Write a world-state value |
| POST | `/scenarios/{scenario_id}/chat` | Send chat message |
| GET | `/scenarios/{scenario_id}/history` | Read scenario history |
| POST | `/scenarios/{scenario_id}/reset` | Selectively reset messages, memories, and/or world state |
| POST | `/scenarios/{scenario_id}/images/generate` | Queue image generation (202 Accepted) |
| GET | `/images/jobs/{job_id}` | Inspect an image-generation job |
| GET | `/scenarios/{scenario_id}/images` | List images for a scenario |
| GET | `/images/{image_id}/file` | Retrieve image bytes |
| DELETE | `/images/{image_id}` | Delete an image |
| PUT/GET/DELETE | `/characters/{character_id}/reference` | Set, inspect, or clear a character reference image |

## Confirmed response shapes

The frontend uses the concrete response examples supplied after the original OpenAPI document:

- `GET /characters` returns `Character[]` with `id`, `name`, `description`, `appearance`, `personality`, `speech_style`, `background`, and `base_goals`.
- `GET /scenarios` returns `Scenario[]` with `id`, `name`, `description`, `world_rules`, `location`, `current_time`, and `created_at`. It does not include assigned characters, memories, relationships, or world-state entries.
- `POST /scenarios/{scenario_id}/chat` accepts `{ character_id, message }` and returns `{ response, new_memories }`. Extracted memories include `content`, `memory_type`, `source`, `importance`, and `confidence`; they are extraction results, not persisted memory IDs.
- `GET /scenarios/{scenario_id}/history` returns chronological `Message[]` records with `id`, `scenario_id`, `character_id`, `role`, `content`, and `created_at`. Empty history is an empty array; a missing scenario returns 404.
- Chat is non-streaming. The backend owns conversation context; the frontend sends only the new message and refreshes history and saved memories after a successful turn.
- The frontend does not expect `state_changes` in chat responses because the unified state analyzer is not yet integrated.

## Image generation contract

The image API's response examples are now integrated as typed frontend contracts:

- POST /scenarios/{scenario_id}/images/generate returns HTTP 202 with job_id, status: queued, a backend-generated seed, model_used, and reference_image_id.
- GET /images/jobs/{job_id} returns the complete job record. Status is queued, running, completed, or failed. Completed records include image_url; failed records include error.
- GET /scenarios/{scenario_id}/images returns newest-first image job records, including unfinished and failed jobs.
- GET /characters/{character_id}/reference returns the global canonical reference for a reusable character, with nullable reference_image_id and image_url.
- PUT /characters/{character_id}/reference accepts { image_id }; DELETE clears the canonical reference.

The Image Studio defaults to model: auto and sends steps: null so the backend applies model-specific defaults. Automatic selection uses FLUX.2 Klein when a canonical character reference exists and Z-Image Turbo otherwise. Explicit FLUX.2 Klein selection is blocked in the UI when no reference is available.

Generation polling runs every 1.5 seconds and stops when the job reaches completed or failed. There is no percentage progress contract. Queued/running images are represented by status placeholders and are never rendered as image files. The scenario gallery refreshes while jobs remain active and after a generation request.

Validation enforced by the UI: dimensions 512–1536, multiples of 16, maximum area 1,572,864 pixels; steps 4–20; custom mode requires a non-empty prompt. Manual seeds are restricted to JavaScript's safe integer range because JSON numbers cannot preserve every 63-bit backend seed exactly. Generation POSTs are not automatically retried.

Image URLs are resolved against the configured FastAPI base URL. This repository currently uses direct API URLs, not a Vite /api proxy; if a proxy is introduced, image URL construction must be switched to the documented /api prefix alongside proxy configuration.

## Backend gaps visible in the supplied schema

- No DELETE endpoint for characters or scenarios.
- No GET endpoint for a single character or scenario.
- No GET endpoint to read current world-state entries; only keyed PUT is declared.
- No GET endpoint to read scenario-character assignments and no remove-assignment endpoint.
- No global chat/session listing endpoint; history is scoped to a scenario, so dashboard conversation totals cannot be computed.
- No health/readiness endpoint is declared, so the UI must not claim a verified service-health status.
- No global memory-count endpoint is declared; memories can only be fetched per scenario.
- Reset is exposed with an explicit browser confirmation and independently selected clear flags. Confirm its exact persistence semantics against the live backend before production use.

## Safety and integration rules

- Do not invent routes or response fields.
- Do not reset or destructively migrate the existing SQLite database.
- Keep the inference service private and backend-only.
- Display API/network/validation errors instead of treating failures as empty success.
- Verify CORS and SSH port-forwarding/network reachability in the target environment.
