import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "../lib/api";

type Row = Record<string, unknown>;
const rows = (value: unknown): Row[] => {
  if (Array.isArray(value)) return value.filter((x): x is Row => typeof x === "object" && x !== null);
  if (value && typeof value === "object") {
    const v = value as Record<string, unknown>;
    for (const key of ["items", "results", "data", "characters", "scenarios", "memories"]) {
      if (Array.isArray(v[key])) return (v[key] as unknown[]).filter((x): x is Row => typeof x === "object" && x !== null);
    }
  }
  return [];
};
const idOf = (row: Row) => Number(row.id ?? row.character_id ?? row.scenario_id ?? row.memory_id);
const labelOf = (row: Row) => String(row.name ?? row.title ?? row.content ?? `Record #${idOf(row)}`);
const errorText = (error: unknown) => error instanceof ApiError ? error.message : error instanceof Error ? error.message : "Something went wrong.";

function Notice({ children, error = false }: { children: React.ReactNode; error?: boolean }) {
  return <div role={error ? "alert" : "status"} className={error ? "api-notice api-error" : "api-notice"}>{children}</div>;
}

export function ApiLibraryPage({ kind }: { kind: "characters" | "scenarios" }) {
  const client = useQueryClient();
  const character = kind === "characters";
  const queryKey = [kind];
  const query = useQuery({ queryKey, queryFn: character ? api.listCharacters : api.listScenarios });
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
      {query.isSuccess && data.length === 0 && query.data && rows(query.data).length === 0 && typeof query.data === "object" && !Array.isArray(query.data) && <Notice>The endpoint responded, but its response shape is not described in the supplied OpenAPI schema. Inspect the backend response model to render these records accurately.</Notice>}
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
      <label className="api-field">Scenario<select value={scenarioId} onChange={e => setScenarioId(e.target.value)}><option value="">Select scenario</option>{rows(scenarios.data).map((s,i) => <option key={idOf(s) || i} value={idOf(s)}>{labelOf(s)}</option>)}</select></label>
      {scenarios.isError && <Notice error>{errorText(scenarios.error)}</Notice>}
      {scenarioId && <form className="api-form" onSubmit={e => { e.preventDefault(); add.mutate(); }}>
        <label>New memory<textarea required rows={3} value={content} onChange={e => setContent(e.target.value)} /></label>
        <label>Importance (1–10)<input type="number" min="1" max="10" value={importance} onChange={e => setImportance(e.target.value)} /></label>
        <button className="button button-primary" disabled={!content.trim() || add.isPending}>Save memory</button>
      </form>}
      {add.isError && <Notice error>{errorText(add.error)}</Notice>}
    </section>
    <section className="panel api-list-panel"><div className="panel-heading"><div><h3>Saved memories</h3><p>{memories.isLoading ? "Loading…" : `${data.length} records`}</p></div></div>
      {!scenarioId && <div className="api-empty">Select a scenario to load memories.</div>}
      {memories.isError && <Notice error>{errorText(memories.error)}</Notice>}
      {data.map((m,i) => <article className="api-record" key={idOf(m) || i}><div><strong>{String(m.content ?? labelOf(m))}</strong><p>Importance: {String(m.importance ?? "—")}</p></div><button className="button button-quiet" onClick={() => { const id=idOf(m); if(id && confirm("Delete this memory?")) del.mutate(id); }} disabled={!idOf(m) || del.isPending}>Delete</button></article>)}
      {scenarioId && memories.isSuccess && data.length===0 && <div className="api-empty">No memories returned for this scenario.</div>}
      {del.isError && <Notice error>{errorText(del.error)}</Notice>}
    </section>
  </div>;
}

export function ApiChatPage() {
  const [scenarioId,setScenarioId]=useState("");
  const [characterId,setCharacterId]=useState("");
  const [message,setMessage]=useState("");
  const [reply,setReply]=useState<unknown>(null);
  const scenarios=useQuery({queryKey:["scenarios"],queryFn:api.listScenarios});
  const characters=useQuery({queryKey:["characters"],queryFn:api.listCharacters});
  const send=useMutation({mutationFn:()=>api.chat(Number(scenarioId),{character_id:Number(characterId),message:message.trim()}),onSuccess:r=>{setReply(r);setMessage("");}});
  return <section className="panel api-chat-panel">
    <div className="panel-heading"><div><h3>Start a conversation</h3><p>Messages are sent to the FastAPI chat endpoint.</p></div></div>
    <div className="api-form">
      <label>Scenario<select value={scenarioId} onChange={e=>setScenarioId(e.target.value)}><option value="">Choose scenario</option>{rows(scenarios.data).map((s,i)=><option key={idOf(s)||i} value={idOf(s)}>{labelOf(s)}</option>)}</select></label>
      <label>Character<select value={characterId} onChange={e=>setCharacterId(e.target.value)}><option value="">Choose character</option>{rows(characters.data).map((c,i)=><option key={idOf(c)||i} value={idOf(c)}>{labelOf(c)}</option>)}</select></label>
      <label>Your message<textarea rows={4} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Write the next line…" /></label>
      <button className="button button-primary" disabled={!scenarioId || !characterId || !message.trim() || send.isPending} onClick={()=>send.mutate()}>{send.isPending?"Sending…":"Send message"}</button>
    </div>
    {send.isError && <Notice error>{errorText(send.error)}</Notice>}
    {reply !== null && <div className="api-response"><strong>Backend response</strong><pre>{JSON.stringify(reply,null,2)}</pre></div>}
  </section>;
}

export function ApiHistoryPage() {
  const [scenarioId,setScenarioId]=useState("");
  const scenarios=useQuery({queryKey:["scenarios"],queryFn:api.listScenarios});
  const history=useQuery({queryKey:["history",scenarioId],queryFn:()=>api.getHistory(Number(scenarioId)),enabled:Number(scenarioId)>0});
  return <section className="panel api-list-panel">
    <div className="panel-heading"><div><h3>Scenario history</h3><p>History is available per scenario in this API.</p></div></div>
    <label className="api-field">Scenario<select value={scenarioId} onChange={e=>setScenarioId(e.target.value)}><option value="">Select scenario</option>{rows(scenarios.data).map((s,i)=><option key={idOf(s)||i} value={idOf(s)}>{labelOf(s)}</option>)}</select></label>
    {history.isLoading && <Notice>Loading history…</Notice>}
    {history.isError && <Notice error>{errorText(history.error)}</Notice>}
    {history.data !== undefined && <div className="api-response"><pre>{JSON.stringify(history.data,null,2)}</pre></div>}
    {!scenarioId && <div className="api-empty">Select a scenario to retrieve its history.</div>}
  </section>;
}
