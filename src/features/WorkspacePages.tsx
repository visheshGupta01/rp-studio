import { useEffect, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import { api, ApiError, type Scenario, type Message, type ExtractedMemory, type CharacterUpdate, type ScenarioUpdate } from "../lib/api";

type Row = Record<string, unknown>;
const rows = (value: unknown): Row[] => Array.isArray(value)
  ? value.filter((x): x is Row => typeof x === "object" && x !== null)
  : [];
const idOf = (row: Row) => Number(row.id ?? row.character_id ?? row.scenario_id ?? row.memory_id);
const labelOf = (row: Row) => String(row.name ?? row.title ?? row.content ?? `Record #${idOf(row)}`);
const errorText = (error: unknown) => error instanceof ApiError ? error.message : error instanceof Error ? error.message : "Something went wrong.";

function FieldError({ message }: { message?: string }) {
  return message ? <span className="rp-field-error" role="alert">{message}</span> : null;
}

function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <div role={error ? "alert" : "status"} className={error ? "api-notice api-error" : "api-notice"}>{children}</div>;
}
function ScenarioSelect({ scenarios, value, onChange, disabled = false }: { scenarios: Scenario[]; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return <label className="api-field">Scenario<select value={value} disabled={disabled} onChange={e => onChange(e.target.value)}>
    <option value="">Select scenario</option>{scenarios.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
  </select></label>;
}
function formatTimestamp(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function MessageBubble({ message, characterName }: { message: Message; characterName: string }) {
  const assistant = message.role === "assistant";
  return <article className={assistant ? "rp-message rp-message-assistant" : "rp-message rp-message-user"}>
    <div className="rp-message-meta"><strong>{assistant ? characterName : "You"}</strong><time dateTime={message.created_at}>{formatTimestamp(message.created_at)}</time></div>
    <div className="rp-message-content"><ReactMarkdown>{message.content}</ReactMarkdown></div>
  </article>;
}

export function ApiLibraryPage({ kind }: { kind: "characters" | "scenarios" }) {
  const client = useQueryClient();
  const character = kind === "characters";
  const queryKey = [kind];
  const query = useQuery({ queryKey, queryFn: async () => character ? await api.listCharacters() : await api.listScenarios() });
  const createSchema = z.object({
    name: z.string().trim().min(1, "Enter a name.").max(120, "Keep the name under 120 characters."),
    description: z.string().max(4000, "Keep the description under 4,000 characters."),
    extra: z.string().max(6000, "Keep this field under 6,000 characters."),
    appearance: z.string().max(4000, "Keep appearance under 4,000 characters."),
    speechStyle: z.string().max(4000, "Keep speech style under 4,000 characters."),
    background: z.string().max(6000, "Keep background under 6,000 characters."),
    baseGoals: z.string().max(4000, "Keep goals under 4,000 characters."),
    location: z.string().max(300, "Keep location under 300 characters."),
    currentTime: z.string().max(120, "Keep current time under 120 characters."),
  });
  type CreateValues = z.infer<typeof createSchema>;
  const { register, handleSubmit, reset: resetCreate, formState: { errors: createErrors } } = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { name: "", description: "", extra: "", appearance: "", speechStyle: "", background: "", baseGoals: "", location: "", currentTime: "" },
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValues, setEditValues] = useState<Record<string, string>>({});
  const editFields = character
    ? [{ key: "name", label: "Name" }, { key: "description", label: "Description" }, { key: "appearance", label: "Appearance" }, { key: "personality", label: "Personality" }, { key: "speech_style", label: "Speech style" }, { key: "background", label: "Background" }, { key: "base_goals", label: "Base goals" }]
    : [{ key: "name", label: "Name" }, { key: "description", label: "Description" }, { key: "world_rules", label: "World rules" }, { key: "location", label: "Location" }, { key: "current_time", label: "Current time" }];
  const editMutation = useMutation({
    mutationFn: () => character
      ? api.updateCharacter(editingId!, editValues as CharacterUpdate)
      : api.updateScenario(editingId!, editValues as ScenarioUpdate),
    onSuccess: () => { setEditingId(null); setEditValues({}); client.invalidateQueries({ queryKey }); },
  });
  const mutation = useMutation({
    mutationFn: (values: CreateValues) => character
      ? api.createCharacter({ name: values.name.trim(), ...(values.description.trim() ? { description: values.description.trim() } : {}), ...(values.appearance.trim() ? { appearance: values.appearance.trim() } : {}), ...(values.extra.trim() ? { personality: values.extra.trim() } : {}), ...(values.speechStyle.trim() ? { speech_style: values.speechStyle.trim() } : {}), ...(values.background.trim() ? { background: values.background.trim() } : {}), ...(values.baseGoals.trim() ? { base_goals: values.baseGoals.trim() } : {}) })
      : api.createScenario({ name: values.name.trim(), ...(values.description.trim() ? { description: values.description.trim() } : {}), ...(values.extra.trim() ? { world_rules: values.extra.trim() } : {}), ...(values.location.trim() ? { location: values.location.trim() } : {}), ...(values.currentTime.trim() ? { current_time: values.currentTime.trim() } : {}) }),
    onSuccess: () => { resetCreate(); client.invalidateQueries({ queryKey }); },
  });
  const data = rows(query.data);
  return <div className="api-workspace">
    <section className="panel api-form-panel">
      <div className="panel-heading"><div><h3>Create {character ? "character" : "scenario"}</h3><p>Saved directly through your FastAPI backend.</p></div></div>
      <form className="api-form" noValidate onSubmit={handleSubmit(values => mutation.mutate(values))}>
        <label>Name<input {...register("name")} aria-invalid={Boolean(createErrors.name)} aria-describedby={createErrors.name ? "create-name-error" : undefined} placeholder={character ? "Character name" : "Scenario name"} />{createErrors.name && <span className="rp-field-error" id="create-name-error">{createErrors.name.message}</span>}</label>
        <label>Description<textarea {...register("description")} rows={2} /><FieldError message={createErrors.description?.message} /></label>
        <label>{character ? "Personality" : "World rules"}<textarea {...register("extra")} rows={2} /><FieldError message={createErrors.extra?.message} /></label>
        {character ? <>
          <label>Appearance<textarea rows={2} {...register("appearance")} /><FieldError message={createErrors.appearance?.message} /></label>
          <label>Speech style<textarea rows={2} {...register("speechStyle")} /><FieldError message={createErrors.speechStyle?.message} /></label>
          <label>Background<textarea rows={2} {...register("background")} /><FieldError message={createErrors.background?.message} /></label>
          <label>Base goals<textarea rows={2} {...register("baseGoals")} /><FieldError message={createErrors.baseGoals?.message} /></label>
        </> : <>
          <label>Location<input {...register("location")} /><FieldError message={createErrors.location?.message} /></label>
          <label>Current time<input {...register("currentTime")} placeholder="e.g. Friday evening" /><FieldError message={createErrors.currentTime?.message} /></label>
        </>}
        <button className="button button-primary" disabled={mutation.isPending}>{mutation.isPending ? "Saving…" : `Create ${character ? "character" : "scenario"}`}</button>
      </form>
      {mutation.isError && <Notice error>{errorText(mutation.error)}</Notice>}
      {mutation.isSuccess && <Notice>Saved successfully.</Notice>}
    </section>
    <section className="panel api-list-panel">
      <div className="panel-heading"><div><h3>Your {kind}</h3><p>{query.isLoading ? "Loading from backend…" : `${data.length} records returned`}</p></div><button className="button button-quiet" onClick={() => query.refetch()}>Refresh</button></div>
      {query.isLoading && <Notice>Loading records…</Notice>}
      {query.isError && <Notice error>{errorText(query.error)}. Check the API URL, network tunnel and backend availability.</Notice>}
      {query.isSuccess && data.length === 0 && <div className="api-empty">No records returned by the backend.</div>}
      {data.map((item, index) => <article className="api-record" key={idOf(item) || index}><div><strong>{labelOf(item)}</strong><p>{String(item.description ?? item.personality ?? item.world_rules ?? "No description")}</p></div><span>#{idOf(item) || "—"}</span><button className="button button-quiet" onClick={() => { const id = idOf(item); setEditingId(id); setEditValues(Object.fromEntries(editFields.map(field => [field.key, String(item[field.key] ?? "")]))); editMutation.reset(); }}>Edit</button></article>)}
      {editingId !== null && <form className="api-form rp-edit-form" onSubmit={e => { e.preventDefault(); editMutation.mutate(); }}>
        <div className="panel-heading"><div><h3>Edit {character ? "character" : "scenario"} #{editingId}</h3><p>Changes are saved through the existing PATCH endpoint.</p></div><button type="button" className="button button-quiet" onClick={() => { setEditingId(null); setEditValues({}); }}>Cancel</button></div>
        {editFields.map(field => <label key={field.key}>{field.label}
          {["description", "appearance", "personality", "speech_style", "background", "base_goals", "world_rules"].includes(field.key)
            ? <textarea rows={2} value={editValues[field.key] ?? ""} onChange={e => setEditValues(v => ({ ...v, [field.key]: e.target.value }))} />
            : <input value={editValues[field.key] ?? ""} onChange={e => setEditValues(v => ({ ...v, [field.key]: e.target.value }))} />}
        </label>)}
        <button className="button button-primary" disabled={!editValues.name?.trim() || editMutation.isPending}>{editMutation.isPending ? "Saving…" : "Save changes"}</button>
        {editMutation.isError && <Notice error>{errorText(editMutation.error)}</Notice>}
      </form>}
    </section>
    {!character && <ScenarioCharacterManager />}
  </div>;
}

function ScenarioCharacterManager() {
  const client = useQueryClient();
  const scenarios = useQuery({ queryKey: ["scenarios"], queryFn: api.listScenarios });
  const characters = useQuery({ queryKey: ["characters"], queryFn: api.listCharacters });
  const [scenarioId, setScenarioId] = useState("");
  const [characterId, setCharacterId] = useState("");
  const [role, setRole] = useState("");
  const [mood, setMood] = useState("");
  const [outfit, setOutfit] = useState("");
  const [goals, setGoals] = useState("");
  const [background, setBackground] = useState("");
  const [stateRole, setStateRole] = useState("");
  const [stateMood, setStateMood] = useState("");
  const [stateOutfit, setStateOutfit] = useState("");
  const [stateGoals, setStateGoals] = useState("");
  const [stateBackground, setStateBackground] = useState("");
  const add = useMutation({
    mutationFn: () => api.addCharacter(Number(scenarioId), {
      character_id: Number(characterId), role, current_mood: mood, current_outfit: outfit,
      current_goals: goals, scenario_background: background,
    }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["scenarios"] });
      setRole(""); setMood(""); setOutfit(""); setGoals(""); setBackground("");
    },
  });
  const update = useMutation({
    mutationFn: () => api.updateCharacterState(Number(scenarioId), Number(characterId), {
      role: stateRole || undefined, current_mood: stateMood || undefined,
      current_outfit: stateOutfit || undefined, current_goals: stateGoals || undefined,
      scenario_background: stateBackground || undefined,
    }),
    onSuccess: () => { setStateRole(""); setStateMood(""); setStateOutfit(""); setStateGoals(""); setStateBackground(""); },
  });
  const clearCastFields = () => {
    setRole(""); setMood(""); setOutfit(""); setGoals(""); setBackground("");
    setStateRole(""); setStateMood(""); setStateOutfit(""); setStateGoals(""); setStateBackground("");
    add.reset(); update.reset();
  };
  const selectedScenario = scenarios.data?.find(s => String(s.id) === scenarioId);
  const selectedCharacter = characters.data?.find(ch => String(ch.id) === characterId);
  return <section className="panel api-form-panel rp-assignment-panel">
    <div className="panel-heading"><div><h3>Scenario cast</h3><p>Assign a library character and customize their state for this scenario.</p></div></div>
    <div className="api-form">
      <ScenarioSelect scenarios={scenarios.data ?? []} value={scenarioId} disabled={add.isPending || update.isPending} onChange={v => { setScenarioId(v); setCharacterId(""); clearCastFields(); }} />
      <label>Library character<select value={characterId} disabled={add.isPending || update.isPending} onChange={e => { setCharacterId(e.target.value); clearCastFields(); }}>
        <option value="">Select character</option>{(characters.data ?? []).map(ch => <option key={ch.id} value={ch.id}>{ch.name}</option>)}
      </select></label>
    </div>
    {(scenarios.isError || characters.isError) && <Notice error>{errorText(scenarios.error ?? characters.error)}</Notice>}
    {selectedScenario && selectedCharacter && <>
      <div className="rp-assignment-divider" />
      <p className="rp-muted-note">The API cannot check existing assignments. Use Add only for a character you have not already assigned; use the state editor below for an existing assignment.</p>
      <form className="api-form" onSubmit={e => { e.preventDefault(); add.mutate(); }}>
        <strong className="rp-subheading">Add {selectedCharacter.name} to {selectedScenario.name}</strong>
        <label>Scenario role<input value={role} onChange={e => setRole(e.target.value)} placeholder="e.g. Best friend" /></label>
        <label>Current mood<input value={mood} onChange={e => setMood(e.target.value)} /></label>
        <label>Current outfit<input value={outfit} onChange={e => setOutfit(e.target.value)} /></label>
        <label>Current goals<textarea rows={2} value={goals} onChange={e => setGoals(e.target.value)} /></label>
        <label>Scenario background<textarea rows={2} value={background} onChange={e => setBackground(e.target.value)} /></label>
        <button className="button button-primary" disabled={add.isPending || update.isPending}>{add.isPending ? "Adding…" : "Add character to scenario"}</button>
      </form>
      {add.isError && <Notice error>{errorText(add.error)}</Notice>}
      {add.isSuccess && <Notice>Assignment request succeeded. The backend does not currently expose a route to list assigned characters.</Notice>}
      <div className="rp-assignment-divider" />
      <form className="api-form" onSubmit={e => { e.preventDefault(); update.mutate(); }}>
        <strong className="rp-subheading">Update scenario-specific state</strong>
        <p className="rp-muted-note">Uses the same scenario and character IDs. Leave fields blank to leave them unchanged.</p>
        <label>Role<input value={stateRole} onChange={e => setStateRole(e.target.value)} /></label>
        <label>Mood<input value={stateMood} onChange={e => setStateMood(e.target.value)} /></label>
        <label>Outfit<input value={stateOutfit} onChange={e => setStateOutfit(e.target.value)} /></label>
        <label>Goals<textarea rows={2} value={stateGoals} onChange={e => setStateGoals(e.target.value)} /></label>
        <label>Scenario background<textarea rows={2} value={stateBackground} onChange={e => setStateBackground(e.target.value)} /></label>
        <button className="button button-quiet" disabled={add.isPending || update.isPending || ![stateRole,stateMood,stateOutfit,stateGoals,stateBackground].some(v => v.trim())}>{update.isPending ? "Updating…" : "Update character state"}</button>
      </form>
      {update.isError && <Notice error>{errorText(update.error)}</Notice>}
      {update.isSuccess && <Notice>Scenario character state updated.</Notice>}
    </>}
    {(!selectedScenario || !selectedCharacter) && <div className="api-empty">Select both a scenario and a character to manage the cast.</div>}
  </section>;
}

export function ApiMemoryPage() {
  const [scenarioId, setScenarioId] = useState("");
  const [content, setContent] = useState("");
  const [importance, setImportance] = useState("5");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editImportance, setEditImportance] = useState("5");
  const client = useQueryClient();
  const scenarios = useQuery({ queryKey: ["scenarios"], queryFn: api.listScenarios });
  const memories = useQuery({ queryKey: ["memories", scenarioId], queryFn: () => api.getMemories(Number(scenarioId)), enabled: Number(scenarioId) > 0 });
  const add = useMutation({ mutationFn: () => api.addMemory(Number(scenarioId), { content: content.trim(), importance: Number(importance) }), onSuccess: () => { setContent(""); client.invalidateQueries({ queryKey: ["memories", scenarioId] }); } });
  const del = useMutation({ mutationFn: (id: number) => api.deleteMemory(Number(scenarioId), id), onSuccess: () => client.invalidateQueries({ queryKey: ["memories", scenarioId] }) });
  const edit = useMutation({
    mutationFn: () => api.updateMemory(Number(scenarioId), editingId!, { content: editContent.trim(), importance: Number(editImportance) }),
    onSuccess: () => { setEditingId(null); setEditContent(""); client.invalidateQueries({ queryKey: ["memories", scenarioId] }); },
  });
  useEffect(() => {
    setContent(""); setImportance("5"); setEditingId(null); setEditContent(""); setEditImportance("5");
    add.reset(); del.reset(); edit.reset();
  }, [scenarioId]);
  const data = rows(memories.data);
  return <div className="api-workspace">
    <section className="panel api-form-panel"><div className="panel-heading"><div><h3>Memory archive</h3><p>Choose a scenario to inspect its saved memories.</p></div></div>
      <ScenarioSelect scenarios={scenarios.data ?? []} value={scenarioId} onChange={setScenarioId} />
      {scenarios.isError && <Notice error>{errorText(scenarios.error)}</Notice>}
      {scenarioId && <form className="api-form" onSubmit={e => { e.preventDefault(); add.mutate(); }}>
        <label>New memory<textarea required rows={3} value={content} onChange={e => setContent(e.target.value)} /></label>
        <label>Importance (1–10)<input type="number" min="1" max="10" value={importance} onChange={e => setImportance(e.target.value)} /></label>
        <button className="button button-primary" disabled={!content.trim() || add.isPending}>{add.isPending ? "Saving…" : "Save memory"}</button>
      </form>}
      {add.isError && <Notice error>{errorText(add.error)}</Notice>}
      {add.isSuccess && <Notice>Memory saved successfully.</Notice>}
    </section>
    <section className="panel api-list-panel"><div className="panel-heading"><div><h3>Saved memories</h3><p>{memories.isLoading ? "Loading…" : `${data.length} records`}</p></div><button className="button button-quiet" disabled={!scenarioId} onClick={() => memories.refetch()}>Refresh</button></div>
      {!scenarioId && <div className="api-empty">Select a scenario to load memories.</div>}
      {memories.isError && <Notice error>{errorText(memories.error)}</Notice>}
      {data.map((m,i) => <article className="api-record" key={idOf(m) || i}><div><strong>{String(m.content ?? labelOf(m))}</strong><p>Importance: {String(m.importance ?? "—")}</p></div><div className="rp-record-actions"><button type="button" className="button button-quiet" disabled={!idOf(m) || editingId !== null} onClick={() => { setEditingId(idOf(m)); setEditContent(String(m.content ?? "")); setEditImportance(String(m.importance ?? 5)); edit.reset(); }}>Edit</button><button type="button" className="button button-quiet" onClick={() => { const id=idOf(m); if(id && window.confirm("Delete this memory? This cannot be undone.")) del.mutate(id); }} disabled={!idOf(m) || del.isPending}>Delete</button></div></article>)}
      {editingId !== null && <form className="api-form rp-edit-form" onSubmit={e => { e.preventDefault(); edit.mutate(); }}><div className="panel-heading"><div><h3>Edit memory #{editingId}</h3><p>Update the saved content and importance.</p></div><button type="button" className="button button-quiet" onClick={() => setEditingId(null)}>Cancel</button></div><label>Memory content<textarea required rows={3} value={editContent} onChange={e => setEditContent(e.target.value)} /></label><label>Importance (1–10)<input type="number" min="1" max="10" required value={editImportance} onChange={e => setEditImportance(e.target.value)} /></label><button className="button button-primary" disabled={!editContent.trim() || Number(editImportance)<1 || Number(editImportance)>10 || edit.isPending}>{edit.isPending ? "Saving…" : "Save memory"}</button>{edit.isError && <Notice error>{errorText(edit.error)}</Notice>}</form>}
      {scenarioId && memories.isSuccess && data.length===0 && <div className="api-empty">No memories returned for this scenario.</div>}
      {del.isError && <Notice error>{errorText(del.error)}</Notice>}
      {del.isSuccess && <Notice>Memory deleted successfully.</Notice>}
    </section>
  </div>;
}

export function ApiChatPage() {
  const client = useQueryClient();
  const [scenarioId,setScenarioId]=useState("");
  const [characterId,setCharacterId]=useState("");
  const [message,setMessage]=useState("");
  const [latestReply,setLatestReply]=useState("");
  const [latestMemories,setLatestMemories]=useState<ExtractedMemory[]>([]);
  const [memoryRefreshFailed,setMemoryRefreshFailed]=useState(false);
  const scenarios=useQuery({queryKey:["scenarios"],queryFn:api.listScenarios});
  const characters=useQuery({queryKey:["characters"],queryFn:api.listCharacters});
  const history=useQuery({queryKey:["history",scenarioId],queryFn:()=>api.getHistory(Number(scenarioId)),enabled:Number(scenarioId)>0});
  const send=useMutation({
    onMutate: () => { setLatestReply(""); setLatestMemories([]); setMemoryRefreshFailed(false); },
    mutationFn:()=>api.chat(Number(scenarioId),{character_id:Number(characterId),message:message.trim()}),
    onSuccess:async r=>{
      setMessage(""); setLatestReply(r.response); setLatestMemories(r.new_memories ?? []);
      const [, memoryResult] = await Promise.allSettled([
        client.invalidateQueries({queryKey:["history",scenarioId]}),
        api.getMemories(Number(scenarioId)),
      ]);
      if (memoryResult.status === "fulfilled") {
        client.setQueryData(["memories",scenarioId], memoryResult.value);
      } else {
        setMemoryRefreshFailed(true);
      }
    },
  });
  return <section className="panel api-chat-panel">
    <div className="panel-heading"><div><h3>Conversation</h3><p>Non-streaming chat · conversation context is managed by the backend.</p></div><button className="button button-quiet" disabled={!scenarioId} onClick={()=>history.refetch()}>Refresh history</button></div>
    <div className="api-form">
      <ScenarioSelect scenarios={scenarios.data ?? []} value={scenarioId} disabled={send.isPending} onChange={v=>{setScenarioId(v);setCharacterId("");setMessage("");setLatestReply("");setLatestMemories([]);setMemoryRefreshFailed(false);}} />
      <label className="api-field">Character<select value={characterId} disabled={!scenarioId || send.isPending} onChange={e=>setCharacterId(e.target.value)}><option value="">Choose character</option>{(characters.data ?? []).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    </div>
    {scenarios.isError && <Notice error>{errorText(scenarios.error)}</Notice>}
    {characters.isError && <Notice error>{errorText(characters.error)}</Notice>}
    {scenarioId && <p className="rp-muted-note">Choose a character already assigned to this scenario. The current backend API cannot list scenario assignments, so assignment must be managed in the Scenarios page.</p>}

    <div className="rp-chat-thread" aria-live="polite">
      {history.isLoading && <Notice>Loading conversation…</Notice>}
      {history.isError && <Notice error>{errorText(history.error)}</Notice>}
      {history.data?.length===0 && <div className="api-empty">No messages yet. Start the scene below.</div>}
      {(history.data ?? []).map(m=><MessageBubble key={m.id} message={m} characterName={characters.data?.find(character => character.id === m.character_id)?.name ?? (m.character_id ? `Character #${m.character_id}` : "Character")} />)}
      {latestReply && !history.data?.some(item => item.role === "assistant" && item.content === latestReply) && <article className="rp-message rp-message-assistant rp-latest-reply"><div className="rp-message-meta"><strong>{characters.data?.find(character => String(character.id) === characterId)?.name ?? "Character"}</strong><span>Latest reply · history not yet updated</span></div><div className="rp-message-content"><ReactMarkdown>{latestReply}</ReactMarkdown></div></article>}
      {history.data === undefined && !history.isLoading && !scenarioId && <div className="api-empty">Choose a scenario to load its conversation.</div>}
    </div>
    {memoryRefreshFailed && <Notice>Chat reply succeeded, but saved memories could not be refreshed. Open Memories and retry.</Notice>}
    {latestMemories.length>0 && <section className="rp-extracted-memories">
      <strong>New memories detected</strong>
      {latestMemories.map((m,i)=><div className="rp-extracted-memory" key={`${m.memory_type}-${i}`}><span>{m.memory_type.replace("_"," ")}</span><p>{m.content}</p><small>Importance {m.importance}/10 · Confidence {Math.round(m.confidence*100)}%</small></div>)}
      <p className="rp-memory-note">These are extraction results, not database records.</p>
    </section>}
    <form className="rp-composer" onSubmit={e=>{e.preventDefault();send.mutate();}}>
      <label htmlFor="rp-message">Your message</label>
      <textarea id="rp-message" rows={3} disabled={send.isPending} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Write the next line…" />
      <div className="rp-composer-footer"><span>Markdown actions supported · no manual history is sent</span><button className="button button-primary" disabled={!scenarioId || !characterId || !message.trim() || send.isPending}>{send.isPending?"Generating…":"Send message"}</button></div>
    </form>
    {send.isError && <Notice error>{errorText(send.error)}</Notice>}
  </section>;
}

export function ApiHistoryPage() {
  const [scenarioId,setScenarioId]=useState("");
  const scenarios=useQuery({queryKey:["scenarios"],queryFn:api.listScenarios});
  const characters=useQuery({queryKey:["characters"],queryFn:api.listCharacters});
  const history=useQuery({queryKey:["history",scenarioId],queryFn:()=>api.getHistory(Number(scenarioId)),enabled:Number(scenarioId)>0});
  return <section className="panel api-list-panel">
    <div className="panel-heading"><div><h3>Scenario history</h3><p>Persisted messages in chronological order.</p></div><button className="button button-quiet" disabled={!scenarioId} onClick={()=>history.refetch()}>Refresh</button></div>
    <ScenarioSelect scenarios={scenarios.data ?? []} value={scenarioId} onChange={setScenarioId} />
    {history.isLoading && <Notice>Loading history…</Notice>}
    {history.isError && <Notice error>{errorText(history.error)}</Notice>}
    {scenarioId && history.data?.length===0 && <div className="api-empty">This scenario has no saved messages yet.</div>}
    <div className="rp-chat-thread rp-history-thread">{(history.data ?? []).map(m=><MessageBubble key={m.id} message={m} characterName={characters.data?.find(character => character.id === m.character_id)?.name ?? (m.character_id ? `Character #${m.character_id}` : "Character")} />)}</div>
    {!scenarioId && <div className="api-empty">Select a scenario to retrieve its history.</div>}
    <ScenarioResetPanel scenarioId={scenarioId} onReset={() => history.refetch()} />
  </section>;
}

function ScenarioResetPanel({ scenarioId, onReset }: { scenarioId: string; onReset: () => void }) {
  const client = useQueryClient();
  const [clearMessages, setClearMessages] = useState(false);
  const [clearMemories, setClearMemories] = useState(false);
  const [clearWorldState, setClearWorldState] = useState(false);
  const reset = useMutation({
    mutationFn: () => api.resetScenario(Number(scenarioId), {
      clear_messages: clearMessages,
      clear_memories: clearMemories,
      clear_world_state: clearWorldState,
    }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["history", scenarioId] }),
        client.invalidateQueries({ queryKey: ["memories", scenarioId] }),
      ]);
      onReset();
      setClearMessages(false); setClearMemories(false); setClearWorldState(false);
    },
  });
  useEffect(() => {
    setClearMessages(false);
    setClearMemories(false);
    setClearWorldState(false);
    reset.reset();
  }, [scenarioId]);
  const selected = [
    clearMessages && "conversation messages",
    clearMemories && "saved memories",
    clearWorldState && "world-state entries",
  ].filter(Boolean);
  return <section className="panel api-form-panel rp-reset-panel">
    <div className="panel-heading"><div><h3>Reset scenario data</h3><p>Destructive action · choose exactly what should be cleared.</p></div></div>
    {!scenarioId && <div className="api-empty">Select a scenario above to enable reset controls.</div>}
    <fieldset className="rp-reset-options" disabled={!scenarioId || reset.isPending}>
      <legend>Choose data to clear</legend>
      <label><input type="checkbox" checked={clearMessages} onChange={e => setClearMessages(e.target.checked)} /> Clear conversation messages</label>
      <label><input type="checkbox" checked={clearMemories} onChange={e => setClearMemories(e.target.checked)} /> Clear saved memories</label>
      <label><input type="checkbox" checked={clearWorldState} onChange={e => setClearWorldState(e.target.checked)} /> Clear world-state entries</label>
    </fieldset>
    <button className="button button-quiet" disabled={!scenarioId || selected.length === 0 || reset.isPending} onClick={() => {
      const summary = selected.join(", ");
      if (window.confirm(`Permanently clear ${summary} for this scenario? This cannot be undone.`)) reset.mutate();
    }}>{reset.isPending ? "Resetting…" : "Reset selected data"}</button>
    {reset.isError && <Notice error>{errorText(reset.error)}</Notice>}
    {reset.isSuccess && <Notice>Selected scenario data was reset.</Notice>}
  </section>;
}


export function ApiWorldStatePage() {
  const [scenarioId, setScenarioId] = useState("");
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const scenarios = useQuery({ queryKey: ["scenarios"], queryFn: api.listScenarios });
  const save = useMutation({
    mutationFn: () => api.updateWorldState(Number(scenarioId), key.trim(), { value }),
    onSuccess: () => { setKey(""); setValue(""); },
  });
  return <div className="api-workspace">
    <section className="panel api-form-panel">
      <div className="panel-heading"><div><h3>Update world state</h3><p>Save a single key/value entry to a scenario.</p></div></div>
      <form className="api-form" onSubmit={e => { e.preventDefault(); save.mutate(); }}>
        <ScenarioSelect scenarios={scenarios.data ?? []} value={scenarioId} onChange={v => { setScenarioId(v); setKey(""); setValue(""); save.reset(); }} />
        <label>State key<input required value={key} onChange={e => setKey(e.target.value)} placeholder="e.g. current_weather" /></label>
        <label>Value<textarea required rows={3} value={value} onChange={e => setValue(e.target.value)} placeholder="Describe the current value…" /></label>
        <button className="button button-primary" disabled={!scenarioId || !key.trim() || !value.trim() || save.isPending}>{save.isPending ? "Saving…" : "Save world state"}</button>
      </form>
      {scenarios.isError && <Notice error>{errorText(scenarios.error)}</Notice>}
      {save.isError && <Notice error>{errorText(save.error)}</Notice>}
      {save.isSuccess && <Notice>World-state value saved for this scenario.</Notice>}
    </section>
    <section className="panel api-list-panel">
      <div className="panel-heading"><div><h3>About world-state records</h3><p>Read access is not part of the supplied API contract.</p></div></div>
      <p className="rp-muted-note">The backend currently exposes a PUT route for writing a known key, but no GET route for listing saved keys or values. This page therefore confirms writes without inventing or displaying records it cannot retrieve.</p>
    </section>
  </div>;
}
