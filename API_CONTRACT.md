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

## Image API response-schema limitation

The supplied OpenAPI declares the image endpoints and the ImageGenerate request fields, but successful response schemas are empty objects ({ }). The API client therefore keeps job, image-list, and character-reference response payloads opaque rather than inventing fields. The image-file route is handled as binary data. A usable image gallery and asynchronous job-progress UI still require representative successful response bodies for:
- POST /scenarios/{scenario_id}/images/generate (202 body, including the returned job identifier).
- GET /images/jobs/{job_id} (status/progress and any generated image identifier).
- GET /scenarios/{scenario_id}/images (image records and identifiers).
- GET /characters/{character_id}/reference (reference record shape).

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
