import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  AudioLines,
  Bot,
  Brain,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Command,
  Compass,
  Database,
  Film,
  FolderKanban,
  Gauge,
  Ghost,
  History,
  Image as ImageIcon,
  Layers3,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  WandSparkles,
  X,
} from "lucide-react";
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useUiStore } from "./store/ui-store";
import { config } from "./lib/config";
import { api } from "./lib/api";
import { ApiLibraryPage, ApiMemoryPage, ApiChatPage, ApiHistoryPage, ApiWorldStatePage } from "./features/WorkspacePages";
import { ImageStudioPage } from "./features/ImageStudioPage";

const navigation = [
  { label: "Overview", path: "/", icon: Gauge, section: "WORKSPACE" },
  { label: "Characters", path: "/characters", icon: Users },
  { label: "Scenarios", path: "/scenarios", icon: Film },
  { label: "Chat", path: "/chat", icon: MessageCircle },
  { label: "Image Studio", path: "/images", icon: ImageIcon },
  { label: "Memories", path: "/memories", icon: Brain, section: "STORY DATA" },
  { label: "World state", path: "/world-state", icon: Layers3 },
  { label: "History", path: "/history", icon: History },
];

const pageMeta: Record<string, { eyebrow: string; title: string; description: string }> = {
  "/": {
    eyebrow: "YOUR CREATIVE WORKSPACE",
    title: "Your stories start here.",
    description: "A quiet space to build worlds, shape characters, and let stories unfold.",
  },
  "/characters": {
    eyebrow: "CAST & PERSONAS",
    title: "Character library",
    description: "Create, refine, and organize the personalities that bring your stories to life.",
  },
  "/scenarios": {
    eyebrow: "WORLDS & SETTINGS",
    title: "Scenario library",
    description: "Set the scene, define the premise, and bring the right characters together.",
  },
  "/chat": {
    eyebrow: "LIVE SESSION",
    title: "The conversation",
    description: "Choose a scenario and character, then continue your story with persistent backend-managed history.",
  },
  "/images": {\n    eyebrow: "VISUAL STORYTELLING",\n    title: "Image Studio",\n    description: "Generate scenes and portraits with consistent character references.",\n  },\n  "/memories": {
    eyebrow: "LONG-TERM CONTEXT",
    title: "Memory studio",
    description: "Review the details and story context your roleplay sessions retain.",
  },
  "/world-state": {
    eyebrow: "SCENE CONTINUITY",
    title: "World state",
    description: "Keep track of the evolving details that make a fictional world feel consistent.",
  },
  "/history": {
    eyebrow: "PAST SESSIONS",
    title: "Conversation history",
    description: "Return to earlier scenes and pick up a story where it left off.",
  },
};

function App() {
  const location = useLocation();
  const { mobileNavOpen, setMobileNavOpen } = useUiStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setSearchOpen(value => !value); }
      if (event.key === "Escape") { if (helpOpen) setHelpOpen(false); else if (searchOpen) setSearchOpen(false); else setMobileNavOpen(false); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [helpOpen, searchOpen, setMobileNavOpen]);
  const backend = useQuery({ queryKey: ["characters"], queryFn: api.listCharacters, retry: false, staleTime: 30_000 });
  const backendLabel = backend.isSuccess ? "Backend connected" : backend.isError ? "Backend unreachable" : "Checking backend…";
  const current = pageMeta[location.pathname] ?? pageMeta["/"];

  return (
    <div className="app-frame">
      {mobileNavOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${mobileNavOpen ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark"><WandSparkles size={19} strokeWidth={2.2} /></div>
          <div className="brand-copy">
            <span className="brand-name">rp studio</span>
            <span className="brand-caption">LOCAL STORY ENGINE</span>
          </div>
          <button className="icon-button sidebar-close" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)}><X size={17} /></button>
        </div>

        <div className="workspace-switcher">
          <div className="workspace-avatar">R</div>
          <div className="workspace-copy"><strong>Personal workspace</strong><span>Private environment</span></div>
          <ChevronDown size={15} className="muted-icon" />
        </div>

        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.path}>
                {item.section && <div className="nav-section">{item.section}</div>}
                <NavLink
                  to={item.path}
                  end={item.path === "/"}
                  onClick={() => setMobileNavOpen(false)}
                  className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}
                >
                  <Icon size={17} strokeWidth={1.8} />
                  <span>{item.label}</span>
                  {item.path === "/chat" && <span className="nav-live-dot" />}
                </NavLink>
              </div>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="backend-card">
            <div className="backend-card-top"><span className={`status-dot ${backend.isSuccess ? "status-online" : backend.isError ? "status-offline" : "status-idle"}`} /><span>{backendLabel}</span><button type="button" className="icon-button backend-retry" aria-label="Retry backend connection" title="Retry connection" onClick={() => backend.refetch()} disabled={backend.isFetching}><RefreshCw size={14} /></button></div>
            <p>{backend.isSuccess ? "Your private FastAPI service is responding." : backend.isError ? "Could not reach FastAPI. Check the URL, SSH tunnel and service." : "Checking your private FastAPI service…"}</p>
            <div className="backend-endpoint"><Database size={12} /><span>FastAPI · {config.apiBaseUrl.replace(/^https?:\/\//, "")}</span></div>
          </div>
          <div className="profile-row">
            <div className="profile-avatar">V</div>
            <div className="profile-copy"><strong>Local user</strong><span>Personal workspace</span></div>
            <MoreHorizontal size={17} className="muted-icon" />
          </div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Menu size={19} /></button>
          <div className="breadcrumb"><span>RP Studio</span><span className="crumb-slash">/</span><strong>{current.title}</strong></div>
          <div className="topbar-actions">
            <button className="search-trigger" type="button" onClick={() => setSearchOpen(true)} aria-haspopup="dialog" aria-expanded={searchOpen}><Search size={15} /><span>Search anything</span><kbd><Command size={10} /> K</kbd></button>
            <span className="topbar-divider" />
            <button className="icon-button help-button" aria-label="Help" onClick={() => setHelpOpen(true)}><CircleHelp size={18} /></button>
            <div className="topbar-avatar">V</div>
          </div>
        </header>

        <div className="page-scroll">
          <div className="page-container">
            <div className="page-heading">
              <div>
                <div className="eyebrow"><span className="eyebrow-line" />{current.eyebrow}</div>
                <h1>{current.title}</h1>
                <p>{current.description}</p>
              </div>
              {location.pathname !== "/chat" && <div className="heading-status"><span className={`status-dot ${backend.isSuccess ? "status-online" : backend.isError ? "status-offline" : "status-idle"}`} /> {backendLabel}</div>}
            </div>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/characters" element={<ApiLibraryPage kind="characters" />} />
              <Route path="/scenarios" element={<ApiLibraryPage kind="scenarios" />} />
              <Route path="/chat" element={<ApiChatPage />} />\n              <Route path="/images" element={<ImageStudioPage />} />
              <Route path="/memories" element={<ApiMemoryPage />} />
              <Route path="/world-state" element={<ApiWorldStatePage />} />
              <Route path="/history" element={<ApiHistoryPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <footer className="page-footer"><span>RP STUDIO <span className="footer-dot">·</span> PRIVATE BY DESIGN</span><span>Frontend foundation <span className="footer-dot">·</span> v0.1.0</span></footer>
          </div>
        </div>
      </main>
      {searchOpen && <GlobalSearch onClose={() => setSearchOpen(false)} />}
      {helpOpen && <HelpDialog onClose={() => setHelpOpen(false)} />}
    </div>
  );
}


function useDialogFocus<T extends HTMLElement>() {
  const dialogRef = useRef<T>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusable = () => Array.from(dialog.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    ));
    (focusable()[0] ?? dialog).focus();
    const keepFocusInside = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const elements = focusable();
      if (!elements.length) { event.preventDefault(); dialog.focus(); return; }
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", keepFocusInside);
    return () => { document.removeEventListener("keydown", keepFocusInside); previousFocus?.focus(); };
  }, []);
  return dialogRef;
}

function HelpDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useDialogFocus<HTMLElement>();
  return <div className="rp-search-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialogRef} tabIndex={-1} className="rp-help-dialog" role="dialog" aria-modal="true" aria-labelledby="rp-help-title">
      <div className="panel-heading"><div><h2 id="rp-help-title">Connect RP Studio</h2><p>Quick setup and troubleshooting for your private backend.</p></div><button type="button" className="button button-quiet" onClick={onClose}>Close</button></div>
      <div className="rp-help-content">
        <div><strong>1. Start FastAPI</strong><p>Run your FastAPI application on the backend host and confirm it is listening on the configured port.</p></div>
        <div><strong>2. Configure the frontend URL</strong><p>Set <code>VITE_API_BASE_URL</code> in the frontend environment. The current value is:</p><code className="rp-help-endpoint">{config.apiBaseUrl}</code><p>Restart the Vite dev server or rebuild the frontend after changing environment variables.</p></div>
        <div><strong>3. Check network access</strong><p>For remote development, keep your SSH port-forward active and allow the frontend origin in FastAPI CORS settings.</p></div>
        <div><strong>Keep inference private</strong><p>The browser should call FastAPI only. Never expose the llama.cpp inference port or point the frontend directly at it.</p></div>
      </div>
      <div className="rp-help-footer"><span>Backend status is checked through the character-list endpoint.</span><button type="button" className="button button-primary" onClick={() => { onClose(); window.location.reload(); }}>Reload workspace</button></div>
    </section>
  </div>;
}

function GlobalSearch({ onClose }: { onClose: () => void }) {
  const dialogRef = useDialogFocus<HTMLElement>();
  const [term, setTerm] = useState("");
  const navigate = useNavigate();
  const characters = useQuery({ queryKey: ["characters"], queryFn: api.listCharacters });
  const scenarios = useQuery({ queryKey: ["scenarios"], queryFn: api.listScenarios });
  const normalized = term.trim().toLowerCase();
  const characterResults = (characters.data ?? []).filter(item => !normalized || `${item.name} ${item.description} ${item.personality}`.toLowerCase().includes(normalized));
  const scenarioResults = (scenarios.data ?? []).filter(item => !normalized || `${item.name} ${item.description} ${item.location}`.toLowerCase().includes(normalized));
  const go = (path: string) => { navigate(path); onClose(); };
  return <div className="rp-search-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialogRef} tabIndex={-1} className="rp-search-dialog" role="dialog" aria-modal="true" aria-label="Search workspace">
      <div className="rp-search-input"><Search size={18} /><input aria-label="Search characters and scenarios" value={term} onChange={event => setTerm(event.target.value)} placeholder="Search characters and scenarios…" /><button type="button" className="button button-quiet" onClick={onClose}>Esc</button></div>
      {characters.isError && <p className="rp-muted-note">Character search unavailable: {characters.error instanceof Error ? characters.error.message : "Request failed"}</p>}
      {scenarios.isError && <p className="rp-muted-note">Scenario search unavailable: {scenarios.error instanceof Error ? scenarios.error.message : "Request failed"}</p>}
      <div className="rp-search-results">
        <div className="rp-search-group"><span>CHARACTERS</span>{characterResults.slice(0,6).map(item => <button type="button" key={item.id} onClick={() => go("/characters")}><Users size={15} /><span><strong>{item.name}</strong><small>{item.description || "Open character library"}</small></span><ArrowRight size={14} /></button>)}{!characters.isLoading && characterResults.length===0 && <p>No matching characters.</p>}</div>
        <div className="rp-search-group"><span>SCENARIOS</span>{scenarioResults.slice(0,6).map(item => <button type="button" key={item.id} onClick={() => go("/scenarios")}><Film size={15} /><span><strong>{item.name}</strong><small>{item.description || item.location || "Open scenario library"}</small></span><ArrowRight size={14} /></button>)}{!scenarios.isLoading && scenarioResults.length===0 && <p>No matching scenarios.</p>}</div>
      </div>
      <div className="rp-search-footer">Search uses your private FastAPI library endpoints.</div>
    </section>
  </div>;
}

function Dashboard() {
  const characters = useQuery({ queryKey: ["characters"], queryFn: api.listCharacters, retry: false, staleTime: 30_000 });
  const backend = characters;
  const scenarios = useQuery({ queryKey: ["scenarios"], queryFn: api.listScenarios });
  const characterValue = characters.isLoading ? "…" : characters.isError ? "!" : String(characters.data?.length ?? 0);
  const scenarioValue = scenarios.isLoading ? "…" : scenarios.isError ? "!" : String(scenarios.data?.length ?? 0);
  const libraryNote = characters.isError || scenarios.isError ? "Check backend connection" : "Live API count";
  return (
    <div className="dashboard-content">
      <section className="welcome-banner">
        <div className="welcome-orb orb-one" /><div className="welcome-orb orb-two" />
        <div className="welcome-content">
          <div className="banner-kicker"><Sparkles size={13} /> A WORLD OF YOUR OWN</div>
          <h2>Every great story<br /><span>has a beginning.</span></h2>
          <p>{backend.isSuccess ? "Your local engine is responding. Explore your characters, worlds, and conversations." : backend.isError ? "Your workspace is ready. Start your private FastAPI service or check its connection to load your stories." : "Your creative space is ready. Checking the private engine connection…"}</p>
          <div className="banner-actions"><NavLink to="/characters" className="button button-primary">Explore workspace <ArrowRight size={15} /></NavLink><NavLink to="/scenarios" className="button button-quiet">Browse scenarios</NavLink></div>
        </div>
        <div className="banner-art" aria-hidden="true">
          <div className="art-ring ring-a" /><div className="art-ring ring-b" /><div className="art-center"><Ghost size={39} strokeWidth={1.1} /></div>
          <div className="art-chip chip-top"><AudioLines size={14} /> STORY ENGINE</div>
          <div className="art-chip chip-bottom"><span className={`status-dot ${backend.isSuccess ? "status-online" : backend.isError ? "status-offline" : "status-idle"}`} /> {backend.isSuccess ? "ENGINE CONNECTED" : backend.isError ? "ENGINE OFFLINE" : "CHECKING ENGINE"}</div>
          <div className="art-star star-a">✳</div><div className="art-star star-b">✦</div>
        </div>
      </section>

      <div className="section-heading">
        <div><h2>Your workspace</h2><p>Counts are fetched from the live character and scenario endpoints.</p></div>
        <span className="section-note"><ShieldCheck size={13} /> No demo data</span>
      </div>

      <section className="metric-grid">
        <MetricCard icon={Users} label="Characters" value={characterValue} note={libraryNote} accent="violet" />
        <MetricCard icon={Film} label="Scenarios" value={scenarioValue} note={libraryNote} accent="blue" />
        <MetricCard icon={MessageCircle} label="Conversations" value="—" note="No global API endpoint" accent="amber" />
        <MetricCard icon={Brain} label="Memories" value="—" note="Scenario-specific API only" accent="green" />
      </section>

      <div className="dashboard-lower">
        <section className="panel quick-panel">
          <div className="panel-heading"><div><h3>Pick up a thread</h3><p>Jump into any part of your creative process.</p></div><Compass size={18} className="panel-heading-icon" /></div>
          <div className="quick-links">
            <QuickLink icon={Users} title="Shape a character" detail="Build your cast and personas" to="/characters" />
            <QuickLink icon={Film} title="Set the scene" detail="Create a world and premise" to="/scenarios" />
            <QuickLink icon={MessageCircle} title="Start a conversation" detail="Enter the immersive chat space" to="/chat" />
            <QuickLink icon={Brain} title="Review story memory" detail="Explore retained context" to="/memories" />
          </div>
        </section>
        <section className="panel connection-panel">
          <div className="panel-heading"><div><h3>System connection</h3><p>Your local services, at a glance.</p></div><Activity size={18} className="panel-heading-icon" /></div>
          <div className="service-row"><div className="service-icon"><Database size={16} /></div><div className="service-copy"><strong>FastAPI backend</strong><span>{config.apiBaseUrl}</span></div><span className={`service-status ${backend.isSuccess ? "service-online" : backend.isError ? "service-offline" : "service-muted"}`}><i /> {backend.isSuccess ? "Reachable" : backend.isError ? "Offline" : "Checking"}</span></div>
          <div className="service-row"><div className="service-icon"><Bot size={16} /></div><div className="service-copy"><strong>Inference engine</strong><span>Managed by FastAPI</span></div><span className="service-status service-muted"><i /> Unverified</span></div>
          <div className="connection-foot"><ShieldCheck size={14} /><span>Inference stays behind your private backend. The browser never connects to it directly.</span></div>
        </section>
      </div>

      <section className="integration-strip">
        <div className="integration-icon"><FolderKanban size={18} /></div>
        <div className="integration-copy"><strong>FastAPI API client configured</strong><span>Character, scenario, cast, chat, memory, history, world-state and reset workflows use the supplied routes.</span></div>
        <div className="integration-tag"><Clock3 size={13} /> API workflows connected</div>
      </section>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, note, accent }: { icon: typeof Users; label: string; value: string; note: string; accent: string }) {
  return <div className="metric-card"><div className={`metric-icon metric-${accent}`}><Icon size={17} /></div><div className="metric-label">{label}</div><div className="metric-bottom"><strong>{value}</strong><span>{note}</span></div></div>;
}

function QuickLink({ icon: Icon, title, detail, to }: { icon: typeof Users; title: string; detail: string; to: string }) {
  return <NavLink to={to} className="quick-link"><div className="quick-link-icon"><Icon size={17} /></div><div className="quick-link-copy"><strong>{title}</strong><span>{detail}</span></div><ArrowDownRight size={16} className="quick-arrow" /></NavLink>;
}

function LibraryPage({ kind }: { kind: "characters" | "scenarios" }) {
  const isCharacters = kind === "characters";
  const Icon = isCharacters ? Users : Film;
  return (
    <div className="library-content">
      <div className="toolbar-row">
        <div className="filter-placeholder"><Search size={15} /><span>Search {kind}...</span></div>
        <button className="button button-disabled" disabled title="Create actions will be enabled after the backend API is verified"><Plus size={15} /> New {isCharacters ? "character" : "scenario"}</button>
      </div>
      <div className="empty-state panel">
        <div className="empty-illustration"><div className="empty-orbit orbit-one" /><div className="empty-orbit orbit-two" /><div className="empty-icon"><Icon size={27} strokeWidth={1.5} /></div><span className="empty-spark spark-left">✦</span><span className="empty-spark spark-right">✳</span></div>
        <div className="empty-eyebrow">YOUR LIBRARY AWAITS</div>
        <h2>No {kind} loaded yet</h2>
        <p>This space will show your saved {kind}. Connect the FastAPI backend and verify its data contract to load and manage your real records.</p>
        <div className="empty-note"><ShieldCheck size={14} /> No placeholder records have been created.</div>
      </div>
    </div>
  );
}

function ChatPage() {
  return (
    <div className="chat-layout">
      <aside className="chat-sessions panel">
        <div className="chat-session-heading"><div><strong>Sessions</strong><span>Conversation list</span></div><button className="icon-button" disabled aria-label="New session" title="Available after API integration"><Plus size={17} /></button></div>
        <div className="session-empty"><MessageCircle size={20} /><span>Your sessions will appear here.</span></div>
        <div className="session-footer"><span className="status-dot status-idle" /> Backend connection required</div>
      </aside>
      <section className="chat-main panel">
        <div className="chat-topline"><div className="chat-scene-icon"><WandSparkles size={16} /></div><div><strong>New scene</strong><span>Waiting for a scenario</span></div><button className="icon-button" disabled aria-label="Chat options"><MoreHorizontal size={18} /></button></div>
        <div className="chat-welcome"><div className="chat-welcome-icon"><Sparkles size={23} /></div><span className="empty-eyebrow">THE NEXT CHAPTER</span><h2>Where should<br />the story go?</h2><p>Choose a scenario and characters to begin. Your conversation will be powered by the private FastAPI service.</p><div className="chat-prerequisites"><span><Check size={13} /> Private backend only</span><span><Check size={13} /> Persistent session history</span><span><Check size={13} /> Context-aware memory</span></div></div>
        <div className="chat-composer"><div className="composer-input"><span>Connect the backend to start writing...</span><button disabled aria-label="Send message"><ArrowRight size={16} /></button></div><div className="composer-caption"><span><ShieldCheck size={12} /> Your messages stay within your configured backend.</span><span>Markdown supported</span></div></div>
      </section>
    </div>
  );
}


void LibraryPage;
void ChatPage;

export default App;