import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle, CheckCircle2, ImagePlus, LoaderCircle, RefreshCw,
  Sparkles, Trash2, UserRound, WandSparkles, XCircle,
} from "lucide-react";
import { api, ApiError, type Character, type CharacterReference, type GeneratedImage, type ImageGenerateRequest, type ImageGenerateResponse, type ImageMode, type ImageModel, type ImageStatus, type Scenario } from "../lib/api";
import { config } from "../lib/config";

const active = (status: ImageStatus) => status === "queued" || status === "running";
const errorText = (error: unknown) => error instanceof ApiError ? error.message : error instanceof Error ? error.message : "Something went wrong.";
const imageUrl = (path: string) => new URL(path, `${config.apiBaseUrl.replace(/\/$/, "")}/`).toString();
const dateLabel = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
};

function StatusPill({ status }: { status: ImageStatus }) {
  const Icon = status === "completed" ? CheckCircle2 : status === "failed" ? XCircle : status === "running" ? LoaderCircle : AlertCircle;
  return <span className={`image-status image-status-${status}`}><Icon size={13} className={status === "running" ? "image-spin" : ""} />{status}</span>;
}

export function ImageStudioPage() {
  const client = useQueryClient();
  const [scenarioId, setScenarioId] = useState("");
  const [characterId, setCharacterId] = useState("");
  const [mode, setMode] = useState<ImageMode>("scene");
  const [model, setModel] = useState<ImageModel>("auto");
  const [prompt, setPrompt] = useState("");
  const [width, setWidth] = useState("1024");
  const [height, setHeight] = useState("1024");
  const [steps, setSteps] = useState("");
  const [seed, setSeed] = useState("");
  const [jobId, setJobId] = useState<string | null>(null);

  const scenarios = useQuery({ queryKey: ["scenarios"], queryFn: api.listScenarios });
  const characters = useQuery({ queryKey: ["characters"], queryFn: api.listCharacters });
  const images = useQuery({
    queryKey: ["images", scenarioId],
    queryFn: () => api.listImages(Number(scenarioId)),
    enabled: Number(scenarioId) > 0,
    refetchInterval: query => query.state.data?.some(image => active(image.status)) ? 1500 : false,
  });
  const selectedCharacter = characters.data?.find(character => String(character.id) === characterId);
  const reference = useQuery<CharacterReference>({
    queryKey: ["character-reference", characterId],
    queryFn: () => api.getCharacterReference(Number(characterId)),
    enabled: Number(characterId) > 0,
    retry: false,
  });
  const referenceAvailable = Boolean(reference.data?.reference_image_id && reference.data.image_url);

  const job = useQuery<ImageGenerateResponse | GeneratedImage>({
    queryKey: ["image-job", jobId],
    queryFn: () => api.getImageJob(jobId!),
    enabled: Boolean(jobId),
    refetchInterval: query => {
      const status = query.state.data?.status;
      return status && active(status) ? 1500 : false;
    },
  });

  const generate = useMutation({
    mutationFn: (payload: ImageGenerateRequest) => api.generateImage(Number(scenarioId), payload),
    onSuccess: response => {
      setJobId(response.job_id);
      client.invalidateQueries({ queryKey: ["images", scenarioId] });
    },
  });
  const setReference = useMutation({
    mutationFn: (imageId: number) => api.setCharacterReference(Number(characterId), imageId),
    onSuccess: () => client.invalidateQueries({ queryKey: ["character-reference", characterId] }),
  });
  const clearReference = useMutation({
    mutationFn: () => api.clearCharacterReference(Number(characterId)),
    onSuccess: () => client.invalidateQueries({ queryKey: ["character-reference", characterId] }),
  });
  const removeImage = useMutation({
    mutationFn: (imageId: number) => api.deleteImage(imageId),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["images", scenarioId] });
      if (characterId) client.invalidateQueries({ queryKey: ["character-reference", characterId] });
    },
  });

  const numericWidth = Number(width);
  const numericHeight = Number(height);
  const numericSteps = steps === "" ? null : Number(steps);
  const numericSeed = seed === "" ? null : Number(seed);
  const areaValid = numericWidth * numericHeight <= 1_572_864;
  const dimensionsValid = Number.isInteger(numericWidth) && Number.isInteger(numericHeight)
    && numericWidth >= 512 && numericWidth <= 1536 && numericHeight >= 512 && numericHeight <= 1536
    && numericWidth % 16 === 0 && numericHeight % 16 === 0 && areaValid;
  const stepsValid = numericSteps === null || (Number.isInteger(numericSteps) && numericSteps >= 4 && numericSteps <= 20);
  const seedValid = numericSeed === null || (Number.isSafeInteger(numericSeed) && numericSeed >= 0);
  const promptValid = mode !== "custom" || Boolean(prompt.trim());
  const canGenerate = Boolean(scenarioId && characterId && dimensionsValid && stepsValid && seedValid && promptValid
    && !(model === "flux-klein-4b" && !referenceAvailable) && !generate.isPending);

  const completedImages = useMemo(() => (images.data ?? []).filter(image => image.status === "completed" && image.image_url), [images.data]);
  const currentJob = job.data;
  const currentJobStatus = currentJob?.status;
  const currentJobIsTerminal = currentJobStatus === "completed" || currentJobStatus === "failed";

  const handleGenerate = () => {
    if (!canGenerate) return;
    const payload: ImageGenerateRequest = {
      character_id: Number(characterId),
      mode,
      model,
      prompt: mode === "custom" ? prompt.trim() : (prompt.trim() || null),
      width: numericWidth,
      height: numericHeight,
      steps: numericSteps,
      seed: numericSeed,
    };
    // Generation POSTs are intentionally never retried automatically.
    generate.mutate(payload);
  };

  return <div className="image-studio">
    <section className="image-studio-hero">
      <div className="image-studio-hero-icon"><WandSparkles size={22} /></div>
      <div><span className="image-studio-kicker">VISUAL STORYTELLING</span><h2>Image Studio</h2><p>Generate scenes and portraits while keeping your character's canonical appearance consistent.</p></div>
      <div className="image-studio-hero-meta"><Sparkles size={14} /> FLUX.2 Klein · Z-Image Turbo</div>
    </section>

    <div className="image-studio-layout">
      <section className="panel image-generate-panel">
        <div className="panel-heading"><div><h3>Generate an image</h3><p>Choose a scenario, character and generation settings.</p></div><ImagePlus size={18} className="panel-heading-icon" /></div>
        <div className="image-form">
          <label>Scenario
            <select value={scenarioId} onChange={event => { setScenarioId(event.target.value); setJobId(null); }}>
              <option value="">Select scenario</option>{(scenarios.data ?? []).map((scenario: Scenario) => <option key={scenario.id} value={scenario.id}>{scenario.name}</option>)}
            </select>
          </label>
          <label>Character
            <select value={characterId} onChange={event => setCharacterId(event.target.value)}>
              <option value="">Select character</option>{(characters.data ?? []).map((character: Character) => <option key={character.id} value={character.id}>{character.name}</option>)}
            </select>
          </label>
          {(scenarios.isError || characters.isError) && <p className="image-inline-error">{errorText(scenarios.error ?? characters.error)}</p>}

          {characterId && <div className="image-reference-card">
            <div className="image-reference-thumb">{referenceAvailable ? <img src={imageUrl(reference.data!.image_url!)} alt={`${selectedCharacter?.name ?? "Character"} canonical reference`} /> : <UserRound size={22} />}</div>
            <div className="image-reference-copy"><strong>Canonical character reference</strong><span>{reference.isLoading ? "Checking reference…" : reference.isError ? "Could not load reference" : referenceAvailable ? "Reference image is active" : "No reference image set"}</span></div>
            {referenceAvailable && <button type="button" className="button button-quiet image-small-button" onClick={() => clearReference.mutate()} disabled={clearReference.isPending}>{clearReference.isPending ? "Clearing…" : "Clear"}</button>}
          </div>}
          {reference.isError && <p className="image-inline-error">{errorText(reference.error)}</p>}
          {clearReference.isError && <p className="image-inline-error">{errorText(clearReference.error)}</p>}
          {clearReference.isSuccess && <p className="image-inline-success">Canonical reference cleared.</p>}

          <div className="image-form-grid">
            <label>Generation mode<select value={mode} onChange={event => setMode(event.target.value as ImageMode)}><option value="scene">Scene</option><option value="portrait">Portrait</option><option value="custom">Custom prompt</option></select></label>
            <label>Model<select value={model} onChange={event => setModel(event.target.value as ImageModel)}><option value="auto">Automatic (recommended)</option><option value="z-image-turbo">Z-Image Turbo</option><option value="flux-klein-4b" disabled={!referenceAvailable}>FLUX.2 Klein 4B{referenceAvailable ? "" : " · needs reference"}</option></select></label>
          </div>
          <label>Prompt {mode === "custom" ? <span className="image-required">Required</span> : <span className="image-optional">Optional override</span>}
            <textarea rows={4} maxLength={4000} value={prompt} onChange={event => setPrompt(event.target.value)} placeholder={mode === "custom" ? "Describe the image you want to create…" : "Optional scene details or visual direction…"} />
            <span className="image-field-hint">{prompt.length}/4000 characters{mode !== "custom" ? " · Leave blank to use the character and scenario context." : ""}</span>
          </label>
          <div className="image-form-grid image-three-columns">
            <label>Width<input type="number" min="512" max="1536" step="16" value={width} onChange={event => setWidth(event.target.value)} /></label>
            <label>Height<input type="number" min="512" max="1536" step="16" value={height} onChange={event => setHeight(event.target.value)} /></label>
            <label>Steps<input type="number" min="4" max="20" value={steps} onChange={event => setSteps(event.target.value)} placeholder="Auto" /></label>
          </div>
          <label>Seed <input type="number" min="0" step="1" value={seed} onChange={event => setSeed(event.target.value)} placeholder="Random seed" /><span className="image-field-hint">Leave blank for a random seed. Manual seeds are limited to JavaScript's safe integer range.</span></label>
          {!dimensionsValid && <p className="image-inline-error">Dimensions must be 512–1536, multiples of 16, with a combined area no greater than 1,572,864 pixels.</p>}
          {!stepsValid && <p className="image-inline-error">Steps must be a whole number from 4 to 20.</p>}
          {!seedValid && <p className="image-inline-error">Seed must be a non-negative safe integer.</p>}
          {!promptValid && <p className="image-inline-error">Custom mode requires a prompt.</p>}
          {model === "flux-klein-4b" && !referenceAvailable && <p className="image-inline-error">FLUX.2 Klein requires a canonical reference image. Choose Automatic or Z-Image Turbo, or set a reference in the gallery.</p>}

          <button type="button" className="button button-primary image-generate-button" disabled={!canGenerate} onClick={handleGenerate}><Sparkles size={15} />{generate.isPending ? "Submitting…" : "Generate image"}</button>
          {generate.isError && <p className="image-inline-error">{errorText(generate.error)}</p>}
          {generate.isSuccess && <p className="image-inline-success">Generation queued. The backend selected {generate.data.model_used === "flux-klein-4b" ? "FLUX.2 Klein 4B" : "Z-Image Turbo"}.</p>}
        </div>
      </section>

      <section className="panel image-jobs-panel">
        <div className="panel-heading"><div><h3>Generation status</h3><p>Jobs are checked every 1.5 seconds until they finish.</p></div><button type="button" className="icon-button" aria-label="Refresh gallery" onClick={() => images.refetch()} disabled={!scenarioId || images.isFetching}><RefreshCw size={15} /></button></div>
        {!scenarioId && <div className="api-empty">Select a scenario to view its image gallery.</div>}
        {jobId && <div className="image-current-job">
          <div className="image-current-job-heading"><strong>Latest generation</strong>{currentJobStatus && <StatusPill status={currentJobStatus} />}</div>
          {job.isLoading && <p>Connecting to generation queue…</p>}
          {job.isError && <p className="image-inline-error">{errorText(job.error)}</p>}
          {currentJobStatus === "queued" && <p>Waiting for an available generation worker.</p>}
          {currentJobStatus === "running" && <p>Image is being generated. This may take a little while.</p>}
          {currentJobStatus === "completed" && <p>Your image is ready and has been added to the gallery.</p>}
          {currentJobStatus === "failed" && <p className="image-inline-error">{(currentJob as GeneratedImage).error || "Image generation failed."}</p>}
          {currentJobIsTerminal && <button type="button" className="button button-quiet image-small-button" onClick={() => setJobId(null)}>Dismiss status</button>}
        </div>}
        {images.isLoading && <div className="api-empty">Loading image jobs…</div>}
        {images.isError && <p className="image-inline-error">{errorText(images.error)}</p>}
        {scenarioId && images.isSuccess && images.data.length === 0 && <div className="api-empty">No images yet. Generate your first scene to start the gallery.</div>}
        {scenarioId && images.data && images.data.length > 0 && <div className="image-gallery">
          {images.data.map((image: GeneratedImage) => <article className="image-gallery-card" key={image.id}>
            {image.status === "completed" && image.image_url ? <img className="image-gallery-art" src={imageUrl(image.image_url)} alt={image.prompt || `Generated ${image.mode} for ${selectedCharacter?.name ?? "character"}`} loading="lazy" /> : <div className={`image-gallery-placeholder image-gallery-placeholder-${image.status}`}>{image.status === "failed" ? <XCircle size={23} /> : <LoaderCircle size={23} className="image-spin" />}<span>{image.status === "failed" ? "Generation failed" : image.status === "queued" ? "Waiting in queue" : "Generating…"}</span></div>}
            <div className="image-gallery-info"><div className="image-gallery-title"><StatusPill status={image.status} /><span>{image.model_used === "flux-klein-4b" ? "FLUX.2 Klein" : "Z-Image Turbo"}</span></div><p>{image.prompt || `${image.mode} · ${image.width} × ${image.height}`}</p><time>{dateLabel(image.created_at)}</time>
              {image.status === "failed" && image.error && <p className="image-inline-error">{image.error}</p>}
              <div className="image-gallery-actions">
                {image.status === "completed" && image.image_url && <button type="button" className="button button-quiet" onClick={() => setReference.mutate(image.id)} disabled={!characterId || Number(characterId) !== image.character_id || setReference.isPending} title={Number(characterId) !== image.character_id ? "Select this image's character to set its reference" : "Use as canonical character reference"}><UserRound size={13} />Use as reference</button>}
                <button type="button" className="button button-quiet image-delete-button" onClick={() => { if (window.confirm("Delete this image permanently?")) removeImage.mutate(image.id); }} disabled={removeImage.isPending}><Trash2 size={13} />Delete</button>
              </div>
            </div>
          </article>)}
        </div>}
        {setReference.isError && <p className="image-inline-error">{errorText(setReference.error)}</p>}
        {setReference.isSuccess && <p className="image-inline-success">Canonical character reference updated.</p>}
        {removeImage.isError && <p className="image-inline-error">{errorText(removeImage.error)}</p>}
      </section>
    </div>
  </div>;
}
