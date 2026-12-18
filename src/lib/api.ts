import { config } from "./config";

export interface Character {
  id: number; name: string; description: string; appearance: string; personality: string;
  speech_style: string; background: string; base_goals: string;
}
export interface Scenario {
  id: number; name: string; description: string; world_rules: string;
  location: string; current_time: string; created_at: string;
}
export type CharacterCreate = { name: string; description?: string; appearance?: string; personality?: string; speech_style?: string; background?: string; base_goals?: string };
export type CharacterUpdate = Partial<CharacterCreate>;
export type ScenarioCreate = { name: string; description?: string; world_rules?: string; location?: string; current_time?: string };
export type ScenarioUpdate = Partial<ScenarioCreate>;
export type AddCharacter = {
  character_id: number; role?: string; current_mood?: string; current_outfit?: string;
  current_goals?: string; scenario_background?: string;
};
export type CharacterStateUpdate = Partial<Omit<AddCharacter, "character_id">>;
export type MemoryCreate = { character_id?: number | null; content: string; importance?: number };
export type MemoryUpdate = { content?: string | null; importance?: number | null };
export type MessageCreate = { character_id: number; message: string };
export type MemoryType = "user_fact" | "character_fact" | "preference" | "relationship" | "event" | "promise" | "world_fact" | "secret" | "plan";
export interface ExtractedMemory {
  content: string; memory_type: MemoryType; source: "user" | "character" | "event" | "system";
  importance: number; confidence: number;
}
export interface ChatResponse { response: string; new_memories: ExtractedMemory[] }
export interface Message {
  id: number; scenario_id: number; character_id: number | null;
  role: "user" | "assistant"; content: string; created_at: string;
}
export type ResetScenario = { clear_messages?: boolean; clear_memories?: boolean; clear_world_state?: boolean };
export type WorldStateUpdate = { value: string };
export type ImageModel = "auto" | "z-image-turbo" | "flux-klein-4b";
export type ImageMode = "portrait" | "scene" | "custom";
export type ImageStatus = "queued" | "running" | "completed" | "failed";
export type ImageGenerateRequest = {
  character_id: number;
  model?: ImageModel;
  mode?: ImageMode;
  prompt?: string | null;
  width?: number;
  height?: number;
  steps?: number | null;
  seed?: number | null;
};
export interface ImageGenerateResponse {
  job_id: string;
  status: "queued";
  seed: number;
  model_used: Exclude<ImageModel, "auto">;
  reference_image_id: number | null;
}
export interface GeneratedImage {
  id: number;
  scenario_id: number;
  character_id: number;
  job_id: string;
  comfy_prompt_id: string | null;
  mode: ImageMode;
  prompt: string;
  filename: string | null;
  width: number;
  height: number;
  seed: number;
  steps: number;
  status: ImageStatus;
  error: string | null;
  created_at: string;
  completed_at: string | null;
  model_used: Exclude<ImageModel, "auto">;
  reference_image_id: number | null;
  image_url?: string;
}
export interface CharacterReference {
  character_id: number;
  reference_image_id: number | null;
  image_url: string | null;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.name = "ApiError"; this.status = status; }
}

async function requestBlob(path: string): Promise<Blob> {
  let response: Response;
  try {
    response = await fetch(`${config.apiBaseUrl.replace(/\/$/, "")}${path}`, {
      headers: { Accept: "image/*, application/octet-stream" },
    });
  } catch {
    throw new ApiError("Could not reach the FastAPI backend. Check the configured URL, network access, and SSH tunnel.", 0);
  }
  if (!response.ok) {
    const raw = await response.text();
    let detail = `Request failed (${response.status})`;
    try {
      const parsed = JSON.parse(raw) as { detail?: unknown };
      if (parsed.detail !== undefined) detail = String(parsed.detail);
    } catch { /* Keep the HTTP status message for non-JSON errors. */ }
    throw new ApiError(response.status >= 500 ? "The backend could not retrieve this image. Check the backend logs." : detail, response.status);
  }
  return response.blob();
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${config.apiBaseUrl.replace(/\/$/, "")}${path}`, {
      ...init,
      headers: { Accept: "application/json", ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers },
    });
  } catch {
    throw new ApiError("Could not reach the FastAPI backend. Check the configured URL, network access, and SSH tunnel.", 0);
  }
  const raw = await response.text();
  let data: unknown = null;
  if (raw) { try { data = JSON.parse(raw); } catch { data = raw; } }
  if (!response.ok) {
    if (response.status >= 500) {
      throw new ApiError("The backend could not complete this request. Try again or check the backend logs.", response.status);
    }
    const detail = typeof data === "object" && data !== null && "detail" in data
      ? String((data as { detail: unknown }).detail) : `Request failed (${response.status})`;
    throw new ApiError(detail, response.status);
  }
  return data as T;
}
const body = (value: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(value) });
const patch = (value: unknown): RequestInit => ({ method: "PATCH", body: JSON.stringify(value) });

export const api = {
  listCharacters: () => request<Character[]>("/characters"),
  createCharacter: (data: CharacterCreate) => request<unknown>("/characters", body(data)),
  updateCharacter: (id: number, data: CharacterUpdate) => request<unknown>(`/characters/${id}`, patch(data)),
  listScenarios: () => request<Scenario[]>("/scenarios"),
  createScenario: (data: ScenarioCreate) => request<unknown>("/scenarios", body(data)),
  updateScenario: (id: number, data: ScenarioUpdate) => request<unknown>(`/scenarios/${id}`, patch(data)),
  addCharacter: (scenarioId: number, data: AddCharacter) => request<unknown>(`/scenarios/${scenarioId}/characters`, body(data)),
  updateCharacterState: (scenarioId: number, characterId: number, data: CharacterStateUpdate) =>
    request<unknown>(`/scenarios/${scenarioId}/characters/${characterId}`, patch(data)),
  getMemories: (scenarioId: number) => request<unknown[]>(`/scenarios/${scenarioId}/memories`),
  addMemory: (scenarioId: number, data: MemoryCreate) => request<unknown>(`/scenarios/${scenarioId}/memories`, body(data)),
  updateMemory: (scenarioId: number, memoryId: number, data: MemoryUpdate) =>
    request<unknown>(`/scenarios/${scenarioId}/memories/${memoryId}`, patch(data)),
  deleteMemory: (scenarioId: number, memoryId: number) =>
    request<unknown>(`/scenarios/${scenarioId}/memories/${memoryId}`, { method: "DELETE" }),
  updateWorldState: (scenarioId: number, key: string, data: WorldStateUpdate) =>
    request<unknown>(`/scenarios/${scenarioId}/world/${encodeURIComponent(key)}`, { method: "PUT", body: JSON.stringify(data) }),
  chat: (scenarioId: number, data: MessageCreate) =>
    request<ChatResponse>(`/scenarios/${scenarioId}/chat`, body(data)),
  getHistory: (scenarioId: number) => request<Message[]>(`/scenarios/${scenarioId}/history`),
  resetScenario: (scenarioId: number, data: ResetScenario) =>
    request<unknown>(`/scenarios/${scenarioId}/reset`, body(data)),
  generateImage: (scenarioId: number, data: ImageGenerateRequest) =>
    request<ImageGenerateResponse>(`/scenarios/${scenarioId}/images/generate`, body(data)),
  getImageJob: (jobId: string) =>
    request<GeneratedImage>(`/images/jobs/${encodeURIComponent(jobId)}`),
  listImages: (scenarioId: number) =>
    request<GeneratedImage[]>(`/scenarios/${scenarioId}/images`),
  getImageFile: (imageId: number) =>
    requestBlob(`/images/${imageId}/file`),
  deleteImage: (imageId: number) =>
    request<unknown>(`/images/${imageId}`, { method: "DELETE" }),
  setCharacterReference: (characterId: number, imageId: number) =>
    request<unknown>(`/characters/${characterId}/reference`, { method: "PUT", body: JSON.stringify({ image_id: imageId }) }),
  getCharacterReference: (characterId: number) =>
    request<CharacterReference>(`/characters/${characterId}/reference`),
  clearCharacterReference: (characterId: number) =>
    request<unknown>(`/characters/${characterId}/reference`, { method: "DELETE" }),
};
