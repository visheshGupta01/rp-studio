# Backend API Contract — Supplied OpenAPI 3.1

The frontend API client is based on the OpenAPI JSON supplied in the project conversation. FastAPI base URL defaults to `http://localhost:7000`; configure `VITE_API_BASE_URL` for the actual forwarded/local address. The browser calls FastAPI only, never llama.cpp.

## Implemented client routes

| Method | Path | Frontend usage |
|---|---|---|
| GET | `/characters` | Character library |
| POST | `/characters` | Create character |
| PATCH | `/characters/{character_id}` | Update character client method |
| GET | `/scenarios` | Scenario library and selectors |
| POST | `/scenarios` | Create scenario |
| PATCH | `/scenarios/{scenario_id}` | Update scenario client method |
| POST | `/scenarios/{scenario_id}/characters` | Add character to scenario client method |
| PATCH | `/scenarios/{scenario_id}/characters/{character_id}` | Update scenario-specific character state client method |
| GET/POST | `/scenarios/{scenario_id}/memories` | List and create memories |
| PATCH/DELETE | `/scenarios/{scenario_id}/memories/{memory_id}` | Update/delete memory client methods; delete wired in UI |
| PUT | `/scenarios/{scenario_id}/world/{key}` | Update world-state value client method |
| POST | `/scenarios/{scenario_id}/chat` | Send chat message |
| GET | `/scenarios/{scenario_id}/history` | Read scenario history |
| POST | `/scenarios/{scenario_id}/reset` | Reset scenario client method |

## Schema facts and limitations

The supplied OpenAPI defines request bodies for the operations above, including CharacterCreate/Update, ScenarioCreate/Update, AddCharacter, CharacterStateUpdate, MemoryCreate/Update, MessageCreate, WorldStateUpdate and ResetScenario.

**Important:** Every successful response schema in the supplied document is an empty object (`{}`). The frontend therefore cannot reliably infer record identifiers, response fields, message formats, or exact list envelopes from this document. The UI currently uses defensive response handling and displays raw chat/history payloads where applicable. Confirm actual response examples or add response models to OpenAPI before polishing those views or generating strict response types.

## Backend gaps visible in the supplied schema

- No DELETE endpoint for characters or scenarios.
- No GET endpoint for a single character or scenario.
- No GET endpoint to read current world-state entries; only keyed PUT is declared.
- No GET endpoint to read scenario-character assignments and no remove-assignment endpoint.
- No global chat/session listing endpoint; history is scoped to a scenario.
- No health/readiness endpoint is declared, so the UI must not claim a verified service-health status.
- Reset is supported, but its exact persistence semantics should be confirmed before exposing a destructive UI action.

## Safety and integration rules

- Do not invent routes or response fields.
- Do not reset or destructively migrate the existing SQLite database.
- Keep the inference service private and backend-only.
- Display API/network/validation errors instead of treating failures as empty success.
- Verify CORS and SSH port-forwarding/network reachability in the target environment.
