/* oxlint-disable t3code/no-untranslated-copy -- CompanyOS Studio is authored natively in Spanish for this fork */
import { useState } from "react";
import {
  ArrowLeftIcon,
  BotIcon,
  BrainIcon,
  CheckIcon,
  PinIcon,
  PlusIcon,
  SaveIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
} from "lucide-react";

import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import {
  companyOsApi,
  type CompanyOsBotInspection,
  type CompanyOsMemoryEntry,
} from "./companyOsApi";

const MODEL_PRESETS = [
  {
    provider: "claudeAgent",
    model: "claude-opus-5-5",
    label: "Claude Opus 5.5 (Estrategia / Auditoría)",
  },
  {
    provider: "claudeAgent",
    model: "claude-sonnet-5-5",
    label: "Claude Sonnet 5.5 (Redacción / Equilibrio)",
  },
  {
    provider: "antigravity",
    model: "gemini-4-neon",
    label: "Gemini 4 Neon (Operación rápida / Browser)",
  },
  { provider: "codex", model: "gpt-6.2-sol", label: "Codex GPT-6.2 Sol (Ingeniería / Código)" },
];

const CONNECTOR_OPTIONS = ["kommo", "meta_ads", "gmail", "calendar", "telegram"];

interface BotEditorProps {
  companySlug: string;
  inspection: CompanyOsBotInspection;
  onBack: () => void;
  onChanged: () => Promise<void>;
}

export function CompanyOsBotEditor({ companySlug, inspection, onBack, onChanged }: BotEditorProps) {
  const { agent, scorecard, botMemory, companyPinnedRules, playbooks, recentTasks, recentRuns } =
    inspection;

  const [tab, setTab] = useState<"profile" | "memory" | "activity">("profile");
  const [name, setName] = useState(agent.name);
  const [role, setRole] = useState(agent.role);
  const [provider, setProvider] = useState(agent.provider);
  const [model, setModel] = useState(agent.model);
  const [status, setStatus] = useState<"active" | "paused" | "busy">(agent.status);
  const [maxDailyRuns, setMaxDailyRuns] = useState(String(agent.max_daily_runs));
  const [effTarget, setEffTarget] = useState(String(agent.efficiency_target_pct ?? 85));
  const [systemPrompt, setSystemPrompt] = useState(agent.system_prompt);
  const [responsibilities, setResponsibilities] = useState(agent.responsibilities);
  const [behaviorText, setBehaviorText] = useState(agent.behaviorRules.join("\n"));
  const [antiPatternsText, setAntiPatternsText] = useState(agent.antiPatterns.join("\n"));
  const [goldenExamplesText, setGoldenExamplesText] = useState(
    agent.goldenExamples.join("\n---\n"),
  );
  const [connectors, setConnectors] = useState<string[]>(agent.allowedConnectors);

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Memory management state
  const [memSearch, setMemSearch] = useState("");
  const [newMemKey, setNewMemKey] = useState("");
  const [newMemCategory, setNewMemCategory] = useState<CompanyOsMemoryEntry["category"]>("rule");
  const [newMemContent, setNewMemContent] = useState("");
  const [newMemPinned, setNewMemPinned] = useState(true);
  const [memBusy, setMemBusy] = useState(false);

  const filteredMemories = memSearch.trim()
    ? botMemory.filter(
        (m) =>
          m.key.toLowerCase().includes(memSearch.toLowerCase()) ||
          m.content.toLowerCase().includes(memSearch.toLowerCase()) ||
          m.category.toLowerCase().includes(memSearch.toLowerCase()),
      )
    : botMemory;

  const handleSaveProfile = async () => {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const behaviorRules = behaviorText
        .split("\n")
        .map((l) => l.trim().replace(/^-\s*/, ""))
        .filter(Boolean);
      const antiPatterns = antiPatternsText
        .split("\n")
        .map((l) => l.trim().replace(/^-\s*/, ""))
        .filter(Boolean);
      const goldenExamples = goldenExamplesText
        .split(/\n---\n/)
        .map((s) => s.trim())
        .filter(Boolean);

      await companyOsApi.updateBot(companySlug, agent.slug, {
        name: name.trim(),
        role: role.trim(),
        provider: provider.trim(),
        model: model.trim(),
        status,
        maxDailyRuns: Math.max(1, Number(maxDailyRuns) || 25),
        efficiencyTargetPct: Math.max(10, Math.min(100, Number(effTarget) || 85)),
        systemPrompt,
        responsibilities,
        behaviorRules,
        antiPatterns,
        goldenExamples,
        allowedConnectors: connectors,
      });
      await onChanged();
      setNotice("Configuración del bot guardada en CompanyOS SQLite.");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAddMemory = async () => {
    if (!newMemKey.trim() || !newMemContent.trim()) return;
    setMemBusy(true);
    setError(null);
    try {
      await companyOsApi.upsertMemory(companySlug, {
        scope: `agent:${agent.slug}`,
        category: newMemCategory,
        key: newMemKey.trim(),
        content: newMemContent.trim(),
        pinned: newMemPinned,
      });
      setNewMemKey("");
      setNewMemContent("");
      await onChanged();
      setNotice(`Memoria "${newMemKey.trim()}" guardada en agent:${agent.slug}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setMemBusy(false);
    }
  };

  const handleTogglePin = async (id: string) => {
    setMemBusy(true);
    try {
      await companyOsApi.toggleMemoryPin(companySlug, id);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setMemBusy(false);
    }
  };

  const handleArchiveMemory = async (id: string) => {
    setMemBusy(true);
    try {
      await companyOsApi.archiveMemory(companySlug, id);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setMemBusy(false);
    }
  };

  const toggleConnector = (conn: string) => {
    setConnectors((prev) =>
      prev.includes(conn) ? prev.filter((c) => c !== conn) : [...prev, conn],
    );
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeftIcon className="size-4" />
            Equipo
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <BotIcon className="size-4 text-primary" />
              <h2 className="text-base font-semibold text-foreground">{agent.name}</h2>
              <Badge variant="outline">{agent.slug}</Badge>
              <Badge variant={agent.status === "active" ? "success" : "warning"}>
                {agent.status}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">{agent.role}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={tab === "profile" ? "default" : "outline"}
            onClick={() => setTab("profile")}
          >
            <SlidersHorizontalIcon className="size-3.5" />
            Behaviour & Prompt
          </Button>
          <Button
            size="sm"
            variant={tab === "memory" ? "default" : "outline"}
            onClick={() => setTab("memory")}
          >
            <BrainIcon className="size-3.5" />
            Memoria ({botMemory.length})
          </Button>
          <Button
            size="sm"
            variant={tab === "activity" ? "default" : "outline"}
            onClick={() => setTab("activity")}
          >
            Playbooks & Runs
          </Button>
        </div>
      </div>

      {/* Efficiency Scorecard Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="text-xs text-muted-foreground">First-Pass Yield</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-semibold text-foreground">
              {scorecard.firstPassYieldPct === null ? "-" : `${scorecard.firstPassYieldPct}%`}
            </span>
            <span className="text-xs text-muted-foreground">
              meta ≥ {scorecard.efficiencyTargetPct}%
            </span>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="text-xs text-muted-foreground">Evidencia verificada</div>
          <div className="mt-1 text-xl font-semibold text-foreground">
            {scorecard.verifiedEvidencePct === null ? "-" : `${scorecard.verifiedEvidencePct}%`}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="text-xs text-muted-foreground">Cuota hoy</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-semibold text-foreground">
              {scorecard.runsToday}/{scorecard.maxDailyRuns}
            </span>
            {scorecard.quotaExceeded ? <Badge variant="error">Tope</Badge> : null}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="text-xs text-muted-foreground">Memoria privada</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-semibold text-foreground">{scorecard.memoryCount}</span>
            <span className="text-xs text-muted-foreground">
              {scorecard.pinnedRulesCount} PIN · {scorecard.lessonsCount} lecciones
            </span>
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive-foreground">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="flex items-center gap-2 rounded-md border border-success/40 bg-success/10 px-3 py-2 text-xs text-success-foreground">
          <CheckIcon className="size-3.5" />
          {notice}
        </div>
      ) : null}

      {/* TAB 1: PROFILE & BEHAVIOUR */}
      {tab === "profile" ? (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 rounded-lg border border-border bg-card p-4 md:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-xs font-medium">
              Nombre del Bot
              <Input value={name} onChange={(e) => setName(e.currentTarget.value)} />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium">
              Rol / Especialidad
              <Input value={role} onChange={(e) => setRole(e.currentTarget.value)} />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium">
              Modelo recomendado (preset rápido)
              <select
                className="h-8 rounded-md border border-input bg-background px-2.5 text-sm text-foreground"
                value={`${provider}|${model}`}
                onChange={(e) => {
                  const [p, m] = e.currentTarget.value.split("|");
                  if (p && m) {
                    setProvider(p);
                    setModel(m);
                  }
                }}
              >
                {MODEL_PRESETS.map((opt) => (
                  <option
                    key={`${opt.provider}|${opt.model}`}
                    value={`${opt.provider}|${opt.model}`}
                  >
                    {opt.label}
                  </option>
                ))}
                {!MODEL_PRESETS.some((o) => o.provider === provider && o.model === model) ? (
                  <option value={`${provider}|${model}`}>
                    {provider} / {model}
                  </option>
                ) : null}
              </select>
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1.5 text-xs font-medium">
                Estado
                <select
                  className="h-8 rounded-md border border-input bg-background px-2 text-sm text-foreground"
                  value={status}
                  onChange={(e) => setStatus(e.currentTarget.value as "active" | "paused")}
                >
                  <option value="active">active</option>
                  <option value="paused">paused</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium">
                Runs/día
                <Input
                  type="number"
                  min={1}
                  value={maxDailyRuns}
                  onChange={(e) => setMaxDailyRuns(e.currentTarget.value)}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium">
                Meta Yield %
                <Input
                  type="number"
                  min={10}
                  max={100}
                  value={effTarget}
                  onChange={(e) => setEffTarget(e.currentTarget.value)}
                />
              </label>
            </div>
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <span className="text-xs font-medium">Conectores autorizados</span>
              <div className="flex flex-wrap gap-2">
                {CONNECTOR_OPTIONS.map((conn) => {
                  const active = connectors.includes(conn);
                  return (
                    <Button
                      key={conn}
                      type="button"
                      size="xs"
                      variant={active ? "default" : "outline"}
                      onClick={() => toggleConnector(conn)}
                    >
                      {conn}
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-1.5 rounded-lg border border-border bg-card p-4 text-xs font-medium">
              System Prompt (identidad y tono del bot)
              <Textarea
                rows={4}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.currentTarget.value)}
                placeholder="Define cómo piensa, qué prioriza y cómo se comunica..."
              />
            </label>
            <label className="flex flex-col gap-1.5 rounded-lg border border-border bg-card p-4 text-xs font-medium">
              Responsibilities (alcance operativo)
              <Textarea
                rows={4}
                value={responsibilities}
                onChange={(e) => setResponsibilities(e.currentTarget.value)}
                placeholder="Qué procesos opera cada día..."
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-1.5 rounded-lg border border-border bg-card p-4 text-xs font-medium">
              Behaviour Rules (1 regla por línea)
              <Textarea
                rows={5}
                value={behaviorText}
                onChange={(e) => setBehaviorText(e.currentTarget.value)}
                placeholder="Separa siempre Puembo y Santa Clara..."
              />
            </label>
            <label className="flex flex-col gap-1.5 rounded-lg border border-border bg-card p-4 text-xs font-medium">
              Anti-Patterns: PROHIBIDO (1 error por línea)
              <Textarea
                rows={5}
                value={antiPatternsText}
                onChange={(e) => setAntiPatternsText(e.currentTarget.value)}
                placeholder="Nunca enviar correos externos sin aprobación CEO..."
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5 rounded-lg border border-border bg-card p-4 text-xs font-medium">
            Golden Examples: Entregables 10/10 (separa múltiples ejemplos con una línea ---)
            <Textarea
              rows={6}
              value={goldenExamplesText}
              onChange={(e) => setGoldenExamplesText(e.currentTarget.value)}
              placeholder="Pega aquí un ejemplo exacto de reporte o entregable 10/10..."
            />
          </label>

          <div className="flex justify-end">
            <Button onClick={() => void handleSaveProfile()} disabled={saving}>
              <SaveIcon className="size-4" />
              {saving ? "Guardando..." : "Guardar cambios del bot"}
            </Button>
          </div>
        </div>
      ) : null}

      {/* TAB 2: PRIVATE BOT MEMORY */}
      {tab === "memory" ? (
        <div className="flex flex-col gap-4">
          <div className="rounded-lg border border-border bg-card p-4">
            <h3 className="mb-3 text-sm font-semibold">
              Enseñar nueva regla, voz o dato a {agent.name}
            </h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <Input
                placeholder="Clave corta (ej. tono-familias)"
                value={newMemKey}
                onChange={(e) => setNewMemKey(e.currentTarget.value)}
              />
              <select
                className="h-8 rounded-md border border-input bg-background px-2.5 text-sm text-foreground"
                value={newMemCategory}
                onChange={(e) =>
                  setNewMemCategory(e.currentTarget.value as CompanyOsMemoryEntry["category"])
                }
              >
                <option value="rule">rule (regla obligatoria)</option>
                <option value="voice">voice (tono / estilo)</option>
                <option value="learning">learning (lección aprendida)</option>
                <option value="fact">fact (hecho de negocio)</option>
                <option value="decision">decision (decisión)</option>
                <option value="metric">metric (métrica / meta)</option>
              </select>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={newMemPinned}
                  onChange={(e) => setNewMemPinned(e.currentTarget.checked)}
                />
                Fijar siempre en cada turno (PIN)
              </label>
            </div>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Textarea
                rows={2}
                placeholder="Contenido exacto que este bot debe recordar siempre..."
                value={newMemContent}
                onChange={(e) => setNewMemContent(e.currentTarget.value)}
              />
              <Button
                className="shrink-0 self-end"
                disabled={memBusy || !newMemKey.trim() || !newMemContent.trim()}
                onClick={() => void handleAddMemory()}
              >
                <PlusIcon className="size-4" />
                Guardar en memoria
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <SearchIcon className="size-4 text-muted-foreground" />
            <Input
              placeholder={`Buscar en la memoria privada de ${agent.slug}...`}
              value={memSearch}
              onChange={(e) => setMemSearch(e.currentTarget.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            {filteredMemories.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                Este bot aún no tiene memorias privadas (scope <code>agent:{agent.slug}</code>).
                Agrega una arriba o se irán generando automáticamente con feedback y revisiones.
              </div>
            ) : (
              filteredMemories.map((m) => (
                <div
                  key={m.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-border bg-card p-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={m.pinned ? "warning" : "secondary"}>{m.category}</Badge>
                      {m.pinned ? <Badge variant="info">PIN</Badge> : null}
                      <span className="font-mono text-xs font-medium text-foreground">{m.key}</span>
                      <span className="text-xs text-muted-foreground">
                        · conf {Math.round(m.confidence * 100)}%
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-foreground">{m.content}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      size="icon-xs"
                      variant={m.pinned ? "default" : "ghost"}
                      aria-label="Fijar o desfijar memoria"
                      disabled={memBusy}
                      onClick={() => void handleTogglePin(m.id)}
                    >
                      <PinIcon className="size-3.5" />
                    </Button>
                    <Button
                      size="icon-xs"
                      variant="ghost-destructive"
                      aria-label="Archivar memoria"
                      disabled={memBusy}
                      onClick={() => void handleArchiveMemory(m.id)}
                    >
                      <Trash2Icon className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>

          {companyPinnedRules.length > 0 ? (
            <div className="rounded-lg border border-border bg-card/60 p-4">
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Reglas fijadas de la empresa (heredadas automáticamente)
              </h4>
              <div className="flex flex-col gap-1.5">
                {companyPinnedRules.map((r) => (
                  <div key={r.id} className="text-xs text-muted-foreground">
                    <span className="font-mono font-medium text-foreground">{r.key}:</span>{" "}
                    {r.content}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* TAB 3: PLAYBOOKS, TASKS & RUNS */}
      {tab === "activity" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-lg border border-border bg-card p-4">
            <h3 className="mb-2 text-sm font-semibold">Playbooks asignados ({playbooks.length})</h3>
            {playbooks.length === 0 ? (
              <p className="text-xs text-muted-foreground">Sin playbooks asignados aún.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {playbooks.map((p) => (
                  <div key={p.id} className="rounded-md border border-border/70 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{p.title}</span>
                      <Badge variant="outline">v{p.version}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{p.trigger_description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-border bg-card p-4">
            <h3 className="mb-2 text-sm font-semibold">
              Últimas tareas ({recentTasks.length}) y ejecuciones ({recentRuns.length})
            </h3>
            {recentTasks.length === 0 ? (
              <p className="text-xs text-muted-foreground">Sin tareas ejecutadas todavía.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {recentTasks.map((t) => (
                  <div key={t.id} className="rounded-md border border-border/70 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">{t.title}</span>
                      <Badge
                        variant={
                          t.status === "done"
                            ? "success"
                            : t.status === "needs_ceo"
                              ? "error"
                              : "secondary"
                        }
                      >
                        {t.status}
                      </Badge>
                    </div>
                    <div className="mt-1 font-mono text-xs text-muted-foreground">
                      {t.priority.toUpperCase()} · rev {t.revision_count}/{t.max_revisions}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
