import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import { api, ApiError, type Scenario, type Message, type ExtractedMemory } from "../lib/api";

type Row = Record<string, unknown>;
const rows = (value: unknown): Row[] => Array.isArray(value)
  ? value.filter((x): x is Row => typeof x === "object" && x !== null)
  : [];
const idOf = (row: Row) => Number(row.id ?? row.character_id ?? row.scenario_id ?? row.memory_id);
const labelOf = (row: Row) => String(row.name ?? row.title ?? row.content ?? `Record #${idOf(row)}`);
const errorText = (error: unknown) => error instanceof ApiError ? error.message : error instanceof Error ? error.message : "Something went wrong.";

function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <div role={error ? "alert" : "status"} className={error ? "api-notice api-error" : "api-notice"}>{children}</div>;
}
function ScenarioSelect({ scenarios, value, onChange }: { scenarios: Scenario[]; value: string; onChange: (v: string) => void }) {
  return <label className="api-field">Scenario<select value={value} onChange={e => onChange(e.target.value)}>
    <option value="">Select scenario</option>{scenarios.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
  </select></label>;
}
function MessageBubble({ message, characterName }: { message: Message; characterName: string }) {
  const assistant = message.role === "assistant";
  return <article className={assistant ? "rp-message rp-message-assistant" : "rp-message rp-message-user"}>
    <div className="rp-message-meta"><strong>{assistant ? characterName : "You"}</strong><time>{message.created_at}</time></div>
    <div className="rp-message-content"><ReactMarkdown>{message.content}</ReactMarkdown></div>
  </article>;
}

export function ApiLibraryPage({ kind }: { kind: "characters" | "scenarios" }) {
  const client = useQueryClient();
  const character = kind === "characters";
  const queryKey = [kind];
  const query = useQuery({ queryKey, queryFn: async () => character ? await api.listCharacters() : await api.listScenarios() });
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [extra, setExtra] = useState("");
  const mutation = useMutation({
    mutationFn: () => character
      ? api.createCharacter({ name: name.trim(), description, personality: extra })
      : api.createScenario({ name: name.trim(), description, world_rules: extra }),
    onSuccess: () => { setName(""); setDescription(""); setExtra(""); client.invalidateQueries({ queryKey }); },
  });
  const data = rows(query.data);
  return <div className="api-workspace">
    <section className="panel api-form-panel">
      <div className="panel-heading"><div><h3>Create {character ? "character" : "scenario"}</h3><p>Saved directly through your FastAPI backend.</p></div></div>
      <form className="api-form" onSubmit={e => { e.preventDefault(); mutation.mutate(); }}>
        <label>Name<input required value={name} onChange={e => setName(e.target.value)} placeholder={character ? "Character name" : "Scenario name"} /></label>
        <label>Description<textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} /></label>
        <label>{character ? "Personality" : "World rules"}<textarea value={extra} onChange={e => setExtra(e.target.value)} rows={2} /></label>
        <button className="button button-primary" disabled={!name.trim() || mutation.isPending}>{mutation.isPending ? "Saving…" : `Create ${character ? "character" : "scenario"}`}</button>
      </form>
      {mutation.isError && <Notice error>{errorText(mutation.error)}</Notice>}
      {mutation.isSuccess && <Notice>Saved successfully.</Notice>}
    </section>
    <section className="panel api-list-panel">
      <div className="panel-heading"><div><h3>Your {kind}</h3><p>{query.isLoading ? "Loading from backend…" : `${data.length} records returned`}</p></div><button className="button button-quiet" onClick={() => query.refetch()}>Refresh</button></div>
      {query.isLoading && <Notice>Loading records…</Notice>}
      {query.isError && <Notice error>{errorText(query.error)}. Check the API URL, network tunnel and backend availability.</Notice>}
      {query.isSuccess && data.length === 0 && <div className="api-empty">No records returned by the backend.</div>}
      {data.map((item, index) => <article className="api-record" key={idOf(item) || index}><div><strong>{labelOf(item)}</strong><p>{String(item.description ?? item.personality ?? item.world_rules ?? "No description")}</p></div><span>#{idOf(item) || "—"}</span></article>)}
    </section>
  </div>;
}

export function ApiMemoryPage() {
  const [scenarioId, setScenarioId] = useState("");
  const [content, setContent] = useState("");
  const [importance, setImportance] = useState("5");
  const client = useQueryClient();
  const scenarios = useQuery({ queryKey: ["scenarios"], queryFn: api.listScenarios });
  const memories = useQuery({ queryKey: ["memories", scenarioId], queryFn: () => api.getMemories(Number(scenarioId)), enabled: Number(scenarioId) > 0 });
  const add = useMutation({ mutationFn: () => api.addMemory(Number(scenarioId), { content: content.trim(), importance: Number(importance) }), onSuccess: () => { setContent(""); client.invalidateQueries({ queryKey: ["memories", scenarioId] }); } });
  const del = useMutation({ mutationFn: (id: number) => api.deleteMemory(Number(scenarioId), id), onSuccess: () => client.invalidateQueries({ queryKey: ["memories", scenarioId] }) });
  const data = rows(memories.data);
  return <div className="api-workspace">
    <section className="panel api-form-panel"><div className="panel-heading"><div><h3>Memory archive</h3><p>Choose a scenario to inspect its saved memories.</p></div></div>
      <ScenarioSelect scenarios={scenarios.data ?? []} value={scenarioId} onChange={setScenarioId} />
      {scenarios.isError && <Notice error>{errorText(scenarios.error)}</Notice>}
      {scenarioId && <form className="api-form" onSubmit={e => { e.preventDefault(); add.mutate(); }}>
        <label>New memory<textarea required rows={3} value={content} onChange={e => setContent(e.target.value)} /></label>
        <label>Importance (1–10)<input type="number" min="1" max="10" value={importance} onChange={e => setImportance(e.target.value)} /></label>
        <button className="button button-primary" disabled={!content.trim() || add.isPending}>Save memory</button>
      </form>}
      {add.isError && <Notice error>{errorText(add.error)}</Notice>}
    </section>
    <section className="panel api-list-panel"><div className="panel-heading"><div><h3>Saved memories</h3><p>{memories.isLoading ? "Loading…" : `${data.length} records`}</p></div><button className="button button-quiet" disabled={!scenarioId} onClick={() => memories.refetch()}>Refresh</button></div>
      {!scenarioId && <div className="api-empty">Select a scenario to load memories.</div>}
      {memories.isError && <Notice error>{errorText(memories.error)}</Notice>}
      {data.map((m,i) => <article className="api-record" key={idOf(m) || i}><div><strong>{String(m.content ?? labelOf(m))}</strong><p>Importance: {String(m.importance ?? "—")}</p></div><button className="button button-quiet" onClick={() => { const id=idOf(m); if(id && confirm("Delete this memory?")) del.mutate(id); }} disabled={!idOf(m) || del.isPending}>Delete</button></article>)}
      {scenarioId && memories.isSuccess && data.length===0 && <div className="api-empty">No memories returned for this scenario.</div>}
      {del.isError && <Notice error>{errorText(del.error)}</Notice>}
    </section>
  </div>;
}

export function ApiChatPage() {
  const client = useQueryClient();
  const [scenarioId,setScenarioId]=useState("");
  const [characterId,setCharacterId]=useState("");
  const [message,setMessage]=useState("");
  const [latestMemories,setLatestMemories]=useState<ExtractedMemory[]>([]);
  const scenarios=useQuery({queryKey:["scenarios"],queryFn:api.listScenarios});
  const characters=useQuery({queryKey:["characters"],queryFn:api.listCharacters});
  const history=useQuery({queryKey:["history",scenarioId],queryFn:()=>api.getHistory(Number(scenarioId)),enabled:Number(scenarioId)>0});
  const selectedCharacter=characters.data?.find(c=>String(c.id)===characterId);
  const send=useMutation({
    mutationFn:()=>api.chat(Number(scenarioId),{character_id:Number(characterId),message:message.trim()}),
    onSuccess:async r=>{
      setMessage(""); setLatestMemories(r.new_memories ?? []);
      const [, savedMemories] = await Promise.all([
        client.invalidateQueries({queryKey:["history",scenarioId]}),
        api.getMemories(Number(scenarioId)),
      ]);
      client.setQueryData(["memories",scenarioId], savedMemories);
      await history.refetch();
    },
  });
  return <section className="panel api-chat-panel">
    <div className="panel-heading"><div><h3>Conversation</h3><p>Non-streaming chat · conversation context is managed by the backend.</p></div><button className="button button-quiet" disabled={!scenarioId} onClick={()=>history.refetch()}>Refresh history</button></div>
    <div className="api-form">
      <ScenarioSelect scenarios={scenarios.data ?? []} value={scenarioId} onChange={v=>{setScenarioId(v);setLatestMemories([]);}} />
      <label className="api-field">Character<select value={characterId} onChange={e=>setCharacterId(e.target.value)}><option value="">Choose character</option>{(characters.data ?? []).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    </div>
    {scenarios.isError && <Notice error>{errorText(scenarios.error)}</Notice>}
    {characters.isError && <Notice error>{errorText(characters.error)}</Notice>}
    <div className="rp-chat-thread" aria-live="polite">
      {history.isLoading && <Notice>Loading conversation…</Notice>}
      {history.isError && <Notice error>{errorText(history.error)}</Notice>}
      {history.data?.length===0 && <div className="api-empty">No messages yet. Start the scene below.</div>}
      {(history.data ?? []).map(m=><MessageBubble key={m.id} message={m} characterName={selectedCharacter?.name ?? "Character"} />)}
      {history.data === undefined && !history.isLoading && !scenarioId && <div className="api-empty">Choose a scenario to load its conversation.</div>}
    </div>
    {latestMemories.length>0 && <section className="rp-extracted-memories">
      <strong>New memories detected</strong>
      {latestMemories.map((m,i)=><div className="rp-extracted-memory" key={`${m.memory_type}-${i}`}><span>{m.memory_type.replace("_"," ")}</span><p>{m.content}</p><small>Importance {m.importance}/10 · Confidence {Math.round(m.confidence*100)}%</small></div>)}
      <p className="rp-memory-note">These are extraction results, not database records. The saved memory archive has been refreshed.</p>
    </section>}
    <form className="rp-composer" onSubmit={e=>{e.preventDefault();send.mutate();}}>
      <label htmlFor="rp-message">Your message</label>
      <textarea id="rp-message" rows={3} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Write the next line…" />
      <div className="rp-composer-footer"><span>Markdown actions supported · no manual history is sent</span><button className="button button-primary" disabled={!scenarioId || !characterId || !message.trim() || send.isPending}>{send.isPending?"Generating…":"Send message"}</button></div>
    </form>
    {send.isError && <Notice error>{errorText(send.error)}</Notice>}
  </section>;
}

export function ApiHistoryPage() {
  const [scenarioId,setScenarioId]=useState("");
  const scenarios=useQuery({queryKey:["scenarios"],queryFn:api.listScenarios});
  const history=useQuery({queryKey:["history",scenarioId],queryFn:()=>api.getHistory(Number(scenarioId)),enabled:Number(scenarioId)>0});
  return <section className="panel api-list-panel">
    <div className="panel-heading"><div><h3>Scenario history</h3><p>Persisted messages in chronological order.</p></div><button className="button button-quiet" disabled={!scenarioId} onClick={()=>history.refetch()}>Refresh</button></div>
    <ScenarioSelect scenarios={scenarios.data ?? []} value={scenarioId} onChange={setScenarioId} />
    {history.isLoading && <Notice>Loading history…</Notice>}
    {history.isError && <Notice error>{errorText(history.error)}</Notice>}
    {scenarioId && history.data?.length===0 && <div className="api-empty">This scenario has no saved messages yet.</div>}
    <div className="rp-chat-thread rp-history-thread">{(history.data ?? []).map(m=><MessageBubble key={m.id} message={m} characterName={`Character #${m.character_id ?? "—"}`} />)}</div>
    {!scenarioId && <div className="api-empty">Select a scenario to retrieve its history.</div>}
  </section>;
}
