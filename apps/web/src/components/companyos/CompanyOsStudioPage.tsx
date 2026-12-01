/* oxlint-disable t3code/no-untranslated-copy -- CompanyOS Studio is authored natively in Spanish for this fork */
import { useEffect, useState } from "react";
import {
  AlertTriangleIcon,
  BotIcon,
  BrainIcon,
  Building2Icon,
  CheckCircle2Icon,
  CheckIcon,
  FlameIcon,
  MessageSquareIcon,
  PinIcon,
  PlusIcon,
  RefreshCwIcon,
  ShieldAlertIcon,
  SwordsIcon,
  TargetIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";

import { cn } from "../../lib/utils";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { CompanyOsBotEditor } from "./CompanyOsBotEditor";
import { CompanyOsCulturePanel } from "./CompanyOsCulturePanel";
import { notifyCompanyOsUpdated } from "./companyOsSidebarUtils";
import {
  companyOsApi,
  type CompanyOsBotInspection,
  type CompanyOsGuardrail,
  type CompanyOsMemoryEntry,
  type CompanyOsOverview,
  type CompanyOsPortfolio,
} from "./companyOsApi";

type StudioTab =
  | "bots"
  | "culture"
  | "milestones"
  | "approvals"
  | "memory"
  | "warroom"
  | "guardrails";

function healthVariant(status: "healthy" | "degraded" | "critical") {
  if (status === "healthy") return "success" as const;
  if (status === "degraded") return "warning" as const;
  return "error" as const;
}

function milestoneVariant(status: string) {
  if (status === "achieved" || status === "on_track") return "success" as const;
  if (status === "at_risk") return "warning" as const;
  return "error" as const;
}

function parseStudioTab(raw: string | undefined): StudioTab | null {
  if (
    raw === "bots" ||
    raw === "culture" ||
    raw === "milestones" ||
    raw === "approvals" ||
    raw === "memory" ||
    raw === "warroom" ||
    raw === "guardrails"
  ) {
    return raw;
  }
  return null;
}

export function CompanyOsStudioPage({
  embedded = false,
  initialCompany,
  initialTab,
  initialBot,
  initialAction,
}: {
  embedded?: boolean;
  initialCompany?: string | undefined;
  initialTab?: string | undefined;
  initialBot?: string | undefined;
  initialAction?: string | undefined;
}) {
  const [portfolio, setPortfolio] = useState<CompanyOsPortfolio | null>(null);
  const [selectedCompany, setSelectedCompany] = useState<string | null>(initialCompany ?? null);
  const [overview, setOverview] = useState<CompanyOsOverview | null>(null);
  const [activeTab, setActiveTab] = useState<StudioTab>(parseStudioTab(initialTab) ?? "bots");
  const [selectedBot, setSelectedBot] = useState<CompanyOsBotInspection | null>(null);
  const [memories, setMemories] = useState<CompanyOsMemoryEntry[]>([]);
  const [memQuery, setMemQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Quick-create modals / inline forms
  const [showNewCompany, setShowNewCompany] = useState(false);
  const [newCoSlug, setNewCoSlug] = useState("");
  const [newCoName, setNewCoName] = useState("");
  const [newCoPath, setNewCoPath] = useState("");
  const [newCoMission, setNewCoMission] = useState("");

  const [showHireBot, setShowHireBot] = useState(false);
  const [hireSlug, setHireSlug] = useState("");
  const [hireName, setHireName] = useState("");
  const [hireRole, setHireRole] = useState("");
  const [hireModel, setHireModel] = useState("antigravity|gemini-4-neon");

  const [showNewMilestone, setShowNewMilestone] = useState(false);
  const [msTitle, setMsTitle] = useState("");
  const [msTarget, setMsTarget] = useState("100");
  const [msUnit, setMsUnit] = useState("");
  const [msDate, setMsDate] = useState("2027-03-31");
  const [checkinValues, setCheckinValues] = useState<Record<string, string>>({});

  const [ceoNotes, setCeoNotes] = useState<Record<string, string>>({});

  const [newMemScope, setNewMemScope] = useState("company");
  const [newMemKey, setNewMemKey] = useState("");
  const [newMemCat, setNewMemCat] = useState<CompanyOsMemoryEntry["category"]>("rule");
  const [newMemContent, setNewMemContent] = useState("");
  const [newMemPinned, setNewMemPinned] = useState(true);

  const [channelName, setChannelName] = useState("general");
  const [channelText, setChannelText] = useState("");

  const [newGrPattern, setNewGrPattern] = useState("");
  const [newGrPolicy, setNewGrPolicy] = useState<CompanyOsGuardrail["policy"]>("require_ceo");
  const [newGrReason, setNewGrReason] = useState("");

  const refreshCompanyData = async (slug: string, botSlugToReload?: string | null) => {
    const [ov, mem] = await Promise.all([
      companyOsApi.getOverview(slug),
      companyOsApi.listMemory(slug, memQuery.trim() ? { query: memQuery.trim() } : undefined),
    ]);
    setOverview(ov);
    setMemories(mem.entries);
    if (botSlugToReload) {
      const insp = await companyOsApi.inspectBot(slug, botSlugToReload);
      setSelectedBot(insp);
    }
  };

  const refreshAll = async (preferredCompany?: string | null, botSlug?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const port = await companyOsApi.getPortfolio();
      setPortfolio(port);
      notifyCompanyOsUpdated();
      const nextSlug =
        preferredCompany ?? selectedCompany ?? port.companies[0]?.company.slug ?? null;
      setSelectedCompany(nextSlug);
      if (nextSlug) {
        await refreshCompanyData(nextSlug, botSlug);
      } else {
        setOverview(null);
        setMemories([]);
        setSelectedBot(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- syncs Studio data and active view with sidebar navigation query params
  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const port = await companyOsApi.getPortfolio();
        if (cancelled) return;
        const parsedTab = parseStudioTab(initialTab);
        if (parsedTab) {
          setActiveTab(parsedTab);
        }
        if (initialAction === "new-company") {
          setShowNewCompany(true);
        } else if (initialAction === "hire") {
          setActiveTab("bots");
          setShowHireBot(true);
        }
        setPortfolio(port);
        const targetSlug =
          (initialCompany && port.companies.some((c) => c.company.slug === initialCompany)
            ? initialCompany
            : null) ??
          port.companies[0]?.company.slug ??
          null;
        setSelectedCompany(targetSlug);
        if (targetSlug) {
          const [ov, mem, botInsp] = await Promise.all([
            companyOsApi.getOverview(targetSlug),
            companyOsApi.listMemory(targetSlug),
            initialBot
              ? companyOsApi.inspectBot(targetSlug, initialBot).catch(() => null)
              : Promise.resolve(null),
          ]);
          if (cancelled) return;
          setOverview(ov);
          setMemories(mem.entries);
          setSelectedBot(botInsp);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialCompany, initialTab, initialBot, initialAction]);

  const handleSelectCompany = async (slug: string) => {
    setSelectedCompany(slug);
    setSelectedBot(null);
    setNotice(null);
    setError(null);
    try {
      await refreshCompanyData(slug, null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleOpenBot = async (agentSlug: string) => {
    if (!selectedCompany) return;
    setError(null);
    try {
      const insp = await companyOsApi.inspectBot(selectedCompany, agentSlug);
      setSelectedBot(insp);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCreateCompany = async () => {
    if (!newCoSlug.trim() || !newCoName.trim() || !newCoPath.trim()) return;
    setError(null);
    try {
      await companyOsApi.createCompany({
        slug: newCoSlug.trim(),
        name: newCoName.trim(),
        workspacePath: newCoPath.trim(),
        mission: newCoMission.trim(),
      });
      const createdSlug = newCoSlug.trim().toLowerCase();
      setShowNewCompany(false);
      setNewCoSlug("");
      setNewCoName("");
      setNewCoPath("");
      setNewCoMission("");
      await refreshAll(createdSlug, null);
      setNotice(`Empresa "${createdSlug}" creada con su Gerente General.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleHireBot = async () => {
    if (!selectedCompany || !hireSlug.trim() || !hireName.trim() || !hireRole.trim()) return;
    setError(null);
    try {
      const [provider, model] = hireModel.split("|");
      await companyOsApi.hireBot(selectedCompany, {
        slug: hireSlug.trim(),
        name: hireName.trim(),
        role: hireRole.trim(),
        provider: provider || "antigravity",
        model: model || "gemini-4-neon",
      });
      setShowHireBot(false);
      setHireSlug("");
      setHireName("");
      setHireRole("");
      await refreshAll(selectedCompany, null);
      setNotice(`Bot "${hireName.trim()}" contratado.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCreateMilestone = async () => {
    if (!selectedCompany || !msTitle.trim() || !msDate.trim()) return;
    setError(null);
    try {
      await companyOsApi.createMilestone(selectedCompany, {
        title: msTitle.trim(),
        targetValue: Number(msTarget) || 100,
        unit: msUnit.trim(),
        targetDate: msDate.trim(),
      });
      setShowNewMilestone(false);
      setMsTitle("");
      await refreshAll(selectedCompany, null);
      setNotice("Milestone creado.");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCheckin = async (milestoneId: string, fallbackValue: number) => {
    if (!selectedCompany) return;
    setError(null);
    try {
      const val = Number(checkinValues[milestoneId] ?? fallbackValue);
      await companyOsApi.checkinMilestone(milestoneId, { currentValue: val });
      await refreshAll(selectedCompany, null);
      setNotice("Avance de milestone actualizado.");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDecideApproval = async (approvalId: string, decision: "approved" | "rejected") => {
    if (!selectedCompany) return;
    setError(null);
    try {
      await companyOsApi.decideApproval(approvalId, decision, ceoNotes[approvalId]);
      await refreshAll(selectedCompany, null);
      setNotice(
        decision === "approved"
          ? "Aprobación aceptada y pipeline/tarea desbloqueada."
          : "Aprobación rechazada; se guardó lección automática en memoria del bot.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleSearchMemory = async () => {
    if (!selectedCompany) return;
    try {
      const res = await companyOsApi.listMemory(
        selectedCompany,
        memQuery.trim() ? { query: memQuery.trim() } : undefined,
      );
      setMemories(res.entries);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleSaveCompanyMemory = async () => {
    if (!selectedCompany || !newMemKey.trim() || !newMemContent.trim()) return;
    try {
      await companyOsApi.upsertMemory(selectedCompany, {
        scope: newMemScope,
        category: newMemCat,
        key: newMemKey.trim(),
        content: newMemContent.trim(),
        pinned: newMemPinned,
      });
      setNewMemKey("");
      setNewMemContent("");
      await refreshCompanyData(selectedCompany, null);
      setNotice("Memoria guardada en FTS5.");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handlePruneMemory = async () => {
    if (!selectedCompany) return;
    try {
      const res = await companyOsApi.pruneMemory(selectedCompany);
      await refreshCompanyData(selectedCompany, null);
      setNotice(`Higiene completada: ${res.archived} memoria(s) expirada(s) archivada(s).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handlePostChannel = async () => {
    if (!selectedCompany || !channelText.trim()) return;
    try {
      await companyOsApi.postChannel(selectedCompany, {
        channel: channelName.trim() || "general",
        fromAgent: "ceo",
        content: channelText.trim(),
      });
      setChannelText("");
      await refreshCompanyData(selectedCompany, null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleSaveGuardrail = async () => {
    if (!selectedCompany || !newGrPattern.trim()) return;
    try {
      await companyOsApi.setGuardrail(selectedCompany, {
        actionPattern: newGrPattern.trim(),
        policy: newGrPolicy,
        reason: newGrReason.trim(),
      });
      setNewGrPattern("");
      setNewGrReason("");
      await refreshCompanyData(selectedCompany, null);
      setNotice("Guardrail actualizado.");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 bg-background text-foreground",
        embedded ? "h-full" : "h-full overflow-hidden",
      )}
    >
      {/* LEFT RAIL: COMPANIES SWITCHER (SEPARATE FROM CODING CHATS) */}
      <aside className="flex w-64 shrink-0 flex-col border-e border-border bg-sidebar">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Building2Icon className="size-4 text-primary" />
            <span className="text-sm font-semibold">Empresas & Bots</span>
          </div>
          <Button
            size="icon-xs"
            variant="ghost"
            aria-label="Nueva empresa"
            onClick={() => setShowNewCompany((v) => !v)}
          >
            <PlusIcon className="size-4" />
          </Button>
        </div>

        {showNewCompany ? (
          <div className="flex flex-col gap-2 border-b border-border bg-card p-3">
            <span className="text-xs font-semibold">Nueva Empresa</span>
            <Input
              placeholder="slug (ej. adpilot)"
              value={newCoSlug}
              onChange={(e) => setNewCoSlug(e.currentTarget.value)}
            />
            <Input
              placeholder="Nombre (ej. AdPilot)"
              value={newCoName}
              onChange={(e) => setNewCoName(e.currentTarget.value)}
            />
            <Input
              placeholder="Ruta workspace"
              value={newCoPath}
              onChange={(e) => setNewCoPath(e.currentTarget.value)}
            />
            <Input
              placeholder="Misión breve"
              value={newCoMission}
              onChange={(e) => setNewCoMission(e.currentTarget.value)}
            />
            <div className="flex justify-end gap-1.5">
              <Button size="xs" variant="ghost" onClick={() => setShowNewCompany(false)}>
                Cancelar
              </Button>
              <Button size="xs" onClick={() => void handleCreateCompany()}>
                Crear
              </Button>
            </div>
          </div>
        ) : null}

        <div className="flex-1 overflow-y-auto p-2">
          {portfolio && portfolio.companies.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-muted-foreground">
              Sin empresas registradas. Pulsa + para crear tu primera empresa.
            </p>
          ) : null}
          <div className="flex flex-col gap-1">
            {portfolio?.companies.map((item) => {
              const active = item.company.slug === selectedCompany;
              return (
                <button
                  key={item.company.id}
                  type="button"
                  onClick={() => void handleSelectCompany(item.company.slug)}
                  className={cn(
                    "flex w-full flex-col gap-1 rounded-md border px-3 py-2.5 text-start transition-colors",
                    active
                      ? "border-primary/40 bg-accent text-foreground"
                      : "border-transparent hover:bg-accent/50 text-sidebar-foreground",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">{item.company.name}</span>
                    <Badge size="sm" variant={healthVariant(item.health.status)}>
                      {item.health.status}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>
                      {item.counts.activeAgents}/{item.counts.agents} bots
                    </span>
                    <span>·</span>
                    <span>{item.counts.openTasks} tareas</span>
                    {item.counts.pendingApprovals > 0 ? (
                      <Badge size="sm" variant="warning">
                        {item.counts.pendingApprovals} CEO
                      </Badge>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {portfolio ? (
          <div className="border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
            {portfolio.totalCompanies} empresa(s) · {portfolio.totalActiveBots} bots activos ·{" "}
            {portfolio.totalPendingApprovals} aprobaciones
          </div>
        ) : null}
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold">
                {overview ? overview.company.name : "CompanyOS Studio"}
              </h1>
              {overview ? (
                <Badge variant={healthVariant(overview.health.status)}>
                  SLA: {overview.health.status}
                </Badge>
              ) : null}
              {overview
                ? Object.entries(overview.connectors)
                    .filter(([k]) => k !== "telegram")
                    .map(([k, v]) => (
                      <Badge key={k} size="sm" variant={v.configured ? "success" : "outline"}>
                        {k}: {v.configured ? "API" : "T3"}
                      </Badge>
                    ))
                : null}
            </div>
            {overview ? (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {overview.company.mission || overview.company.workspace_path}
              </p>
            ) : null}
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void refreshAll(selectedCompany, selectedBot?.agent.slug)}
          >
            <RefreshCwIcon className="size-3.5" />
            Actualizar
          </Button>
        </header>

        {/* Tabs bar */}
        {overview && !selectedBot ? (
          <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-border px-6 py-2">
            <Button
              size="xs"
              variant={activeTab === "bots" ? "default" : "ghost"}
              onClick={() => setActiveTab("bots")}
            >
              <BotIcon className="size-3.5" />
              Bots & Behaviour ({overview.agents.length})
            </Button>
            <Button
              size="xs"
              variant={activeTab === "culture" ? "default" : "ghost"}
              onClick={() => setActiveTab("culture")}
            >
              <FlameIcon className="size-3.5" />
              Cultura & Estándar
            </Button>
            <Button
              size="xs"
              variant={activeTab === "milestones" ? "default" : "ghost"}
              onClick={() => setActiveTab("milestones")}
            >
              <TargetIcon className="size-3.5" />
              Milestones ({overview.milestones.length})
            </Button>
            <Button
              size="xs"
              variant={activeTab === "approvals" ? "default" : "ghost"}
              onClick={() => setActiveTab("approvals")}
            >
              <CheckCircle2Icon className="size-3.5" />
              Aprobaciones CEO ({overview.pendingApprovals.length})
            </Button>
            <Button
              size="xs"
              variant={activeTab === "memory" ? "default" : "ghost"}
              onClick={() => setActiveTab("memory")}
            >
              <BrainIcon className="size-3.5" />
              Memoria FTS5 ({memories.length})
            </Button>
            <Button
              size="xs"
              variant={activeTab === "warroom" ? "default" : "ghost"}
              onClick={() => setActiveTab("warroom")}
            >
              <SwordsIcon className="size-3.5" />
              War-Room & Canales ({overview.debates.length})
            </Button>
            <Button
              size="xs"
              variant={activeTab === "guardrails" ? "default" : "ghost"}
              onClick={() => setActiveTab("guardrails")}
            >
              <ShieldAlertIcon className="size-3.5" />
              Guardrails ({overview.guardrails.length})
            </Button>
          </div>
        ) : null}

        {/* Scrollable body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {error ? (
            <div className="mb-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive-foreground">
              {error}
            </div>
          ) : null}
          {notice ? (
            <div className="mb-4 flex items-center justify-between rounded-md border border-success/40 bg-success/10 px-3 py-2 text-xs text-success-foreground">
              <span>{notice}</span>
              <button type="button" onClick={() => setNotice(null)}>
                <XIcon className="size-3.5" />
              </button>
            </div>
          ) : null}

          {overview && overview.health.issues.length > 0 && !selectedBot ? (
            <div className="mb-5 rounded-lg border border-warning/40 bg-warning/10 p-3">
              <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-warning-foreground">
                <AlertTriangleIcon className="size-4" />
                Watchdog SLA: {overview.health.issues.length} alerta(s) activa(s)
              </div>
              <div className="flex flex-col gap-1">
                {overview.health.issues.map((iss) => (
                  <div key={`${iss.code}:${iss.detail}`} className="text-xs text-foreground">
                    <Badge
                      size="sm"
                      variant={iss.severity === "critical" ? "error" : "warning"}
                      className="me-1.5"
                    >
                      {iss.code}
                    </Badge>
                    {iss.detail}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {!overview ? (
            <div className="py-16 text-center text-sm text-muted-foreground">
              {loading
                ? "Cargando empresas y bots..."
                : "Selecciona o crea una empresa en el panel izquierdo."}
            </div>
          ) : selectedBot ? (
            <CompanyOsBotEditor
              companySlug={overview.company.slug}
              inspection={selectedBot}
              onBack={() => setSelectedBot(null)}
              onChanged={async () => {
                await refreshAll(overview.company.slug, selectedBot.agent.slug);
              }}
            />
          ) : (
            <>
              {/* BOTS TAB */}
              {activeTab === "bots" ? (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      Haz clic en cualquier bot para supervisar y editar su System Prompt, Behaviour
                      Rules, Anti-Patterns, Golden Examples y Memoria Privada FTS5.
                    </p>
                    <Button size="sm" onClick={() => setShowHireBot((v) => !v)}>
                      <PlusIcon className="size-3.5" />
                      Contratar Bot
                    </Button>
                  </div>

                  {showHireBot ? (
                    <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-4">
                      <Input
                        placeholder="slug (ej. ventas-whatsapp)"
                        value={hireSlug}
                        onChange={(e) => setHireSlug(e.currentTarget.value)}
                      />
                      <Input
                        placeholder="Nombre visible"
                        value={hireName}
                        onChange={(e) => setHireName(e.currentTarget.value)}
                      />
                      <Input
                        placeholder="Rol / especialidad"
                        value={hireRole}
                        onChange={(e) => setHireRole(e.currentTarget.value)}
                      />
                      <select
                        className="h-8 rounded-md border border-input bg-background px-2 text-sm"
                        value={hireModel}
                        onChange={(e) => setHireModel(e.currentTarget.value)}
                      >
                        <option value="antigravity|gemini-4-neon">Gemini 4 Neon (Fast Ops)</option>
                        <option value="claudeAgent|claude-opus-5-5">
                          Claude Opus 5.5 (Strategy/Audit)
                        </option>
                        <option value="claudeAgent|claude-sonnet-5-5">
                          Claude Sonnet 5.5 (Writing)
                        </option>
                        <option value="codex|gpt-6.2-sol">Codex GPT-6.2 Sol (Coding)</option>
                      </select>
                      <div className="flex justify-end gap-2 md:col-span-4">
                        <Button size="xs" variant="ghost" onClick={() => setShowHireBot(false)}>
                          Cancelar
                        </Button>
                        <Button size="xs" onClick={() => void handleHireBot()}>
                          Contratar
                        </Button>
                      </div>
                    </div>
                  ) : null}

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {overview.agents.map((ag) => {
                      const sc = ag.scorecard;
                      return (
                        <div
                          key={ag.id}
                          className={cn(
                            "flex flex-col gap-3 rounded-lg border bg-card p-4 transition-colors hover:border-primary/50",
                            ag.tier === "director"
                              ? "border-primary/40 lg:col-span-2"
                              : "border-border",
                          )}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold">{ag.name}</span>
                                <Badge size="sm" variant="outline">
                                  {ag.tier}
                                </Badge>
                                <Badge
                                  size="sm"
                                  variant={ag.status === "active" ? "success" : "warning"}
                                >
                                  {ag.status}
                                </Badge>
                              </div>
                              <p className="mt-0.5 text-xs text-muted-foreground">{ag.role}</p>
                            </div>
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => void handleOpenBot(ag.slug)}
                            >
                              Supervisar & Editar
                            </Button>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            <Badge variant="info">{sc.model}</Badge>
                            <Badge variant={sc.quotaExceeded ? "error" : "secondary"}>
                              ⚡ {sc.runsToday}/{sc.maxDailyRuns} runs hoy
                            </Badge>
                            <Badge variant="secondary">
                              🎯 First-Pass:{" "}
                              {sc.firstPassYieldPct === null ? "-" : `${sc.firstPassYieldPct}%`}{" "}
                              (meta {sc.efficiencyTargetPct}%)
                            </Badge>
                            <Badge variant="secondary">
                              🧠 {sc.memoryCount} memorias ({sc.lessonsCount} lecciones)
                            </Badge>
                          </div>

                          <div className="text-xs text-muted-foreground">
                            <b>Behaviour:</b> {ag.behaviorRules.length} reglas ·{" "}
                            {ag.antiPatterns.length} anti-patterns · {ag.goldenExamples.length}{" "}
                            golden examples
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* MILESTONES TAB */}
              {activeTab === "milestones" ? (
                <div className="flex flex-col gap-4">
                  <div className="flex justify-end">
                    <Button size="sm" onClick={() => setShowNewMilestone((v) => !v)}>
                      <PlusIcon className="size-3.5" />
                      Nuevo Milestone
                    </Button>
                  </div>

                  {showNewMilestone ? (
                    <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-4">
                      <Input
                        placeholder="Título del objetivo"
                        value={msTitle}
                        onChange={(e) => setMsTitle(e.currentTarget.value)}
                        className="md:col-span-2"
                      />
                      <Input
                        type="number"
                        placeholder="Meta numérica"
                        value={msTarget}
                        onChange={(e) => setMsTarget(e.currentTarget.value)}
                      />
                      <Input
                        placeholder="Unidad (ej. matriculados)"
                        value={msUnit}
                        onChange={(e) => setMsUnit(e.currentTarget.value)}
                      />
                      <Input
                        type="date"
                        value={msDate}
                        onChange={(e) => setMsDate(e.currentTarget.value)}
                      />
                      <div className="flex justify-end gap-2 md:col-span-3">
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => setShowNewMilestone(false)}
                        >
                          Cancelar
                        </Button>
                        <Button size="xs" onClick={() => void handleCreateMilestone()}>
                          Guardar Milestone
                        </Button>
                      </div>
                    </div>
                  ) : null}

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {overview.milestones.map((m) => (
                      <div
                        key={m.id}
                        className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold">{m.title}</h3>
                            <p className="text-xs text-muted-foreground">{m.description}</p>
                          </div>
                          <Badge variant={milestoneVariant(m.status)}>{m.status}</Badge>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${m.progressPct}%` }}
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                          <span>
                            {m.current_value} / {m.target_value} {m.unit} ({m.progressPct}%) · meta{" "}
                            {m.target_date}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <Input
                              type="number"
                              className="h-7 w-20"
                              value={checkinValues[m.id] ?? String(m.current_value)}
                              onChange={(e) =>
                                setCheckinValues((prev) => ({
                                  ...prev,
                                  [m.id]: e.currentTarget.value,
                                }))
                              }
                            />
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => void handleCheckin(m.id, m.current_value)}
                            >
                              Check-in
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* APPROVALS TAB */}
              {activeTab === "approvals" ? (
                <div className="flex flex-col gap-3">
                  {overview.pendingApprovals.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                      No hay aprobaciones del CEO pendientes. Todo al día.
                    </div>
                  ) : (
                    overview.pendingApprovals.map((app) => (
                      <div
                        key={app.id}
                        className="flex flex-col gap-3 rounded-lg border border-warning/40 bg-card p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold">{app.title}</h3>
                            <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">
                              {app.summary}
                            </p>
                          </div>
                          <Badge variant={app.impact === "high" ? "error" : "warning"}>
                            Impacto: {app.impact}
                          </Badge>
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <Input
                            placeholder="Nota opcional del CEO (si rechazas, el bot la guarda como lección)"
                            value={ceoNotes[app.id] ?? ""}
                            onChange={(e) =>
                              setCeoNotes((prev) => ({ ...prev, [app.id]: e.currentTarget.value }))
                            }
                          />
                          <div className="flex shrink-0 gap-2">
                            <Button
                              size="sm"
                              onClick={() => void handleDecideApproval(app.id, "approved")}
                            >
                              <CheckIcon className="size-3.5" />
                              Aprobar
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive-outline"
                              onClick={() => void handleDecideApproval(app.id, "rejected")}
                            >
                              <XIcon className="size-3.5" />
                              Rechazar
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : null}

              {/* MEMORY TAB */}
              {activeTab === "memory" ? (
                <div className="flex flex-col gap-4">
                  <div className="rounded-lg border border-border bg-card p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-sm font-semibold">Agregar conocimiento / regla FTS5</h3>
                      <Button size="xs" variant="outline" onClick={() => void handlePruneMemory()}>
                        Purgar expiradas
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
                      <select
                        className="h-8 rounded-md border border-input bg-background px-2 text-sm"
                        value={newMemScope}
                        onChange={(e) => setNewMemScope(e.currentTarget.value)}
                      >
                        <option value="company">Toda la empresa (company)</option>
                        {overview.agents.map((a) => (
                          <option key={a.slug} value={`agent:${a.slug}`}>
                            Bot: {a.name} (agent:{a.slug})
                          </option>
                        ))}
                      </select>
                      <select
                        className="h-8 rounded-md border border-input bg-background px-2 text-sm"
                        value={newMemCat}
                        onChange={(e) =>
                          setNewMemCat(e.currentTarget.value as CompanyOsMemoryEntry["category"])
                        }
                      >
                        <option value="rule">rule</option>
                        <option value="voice">voice</option>
                        <option value="fact">fact</option>
                        <option value="decision">decision</option>
                        <option value="learning">learning</option>
                        <option value="metric">metric</option>
                      </select>
                      <Input
                        placeholder="Clave (ej. politica-precios)"
                        value={newMemKey}
                        onChange={(e) => setNewMemKey(e.currentTarget.value)}
                      />
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <input
                          type="checkbox"
                          checked={newMemPinned}
                          onChange={(e) => setNewMemPinned(e.currentTarget.checked)}
                        />
                        Fijar (PIN)
                      </label>
                    </div>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                      <Textarea
                        rows={2}
                        placeholder="Contenido..."
                        value={newMemContent}
                        onChange={(e) => setNewMemContent(e.currentTarget.value)}
                      />
                      <Button
                        className="shrink-0 self-end"
                        onClick={() => void handleSaveCompanyMemory()}
                      >
                        Guardar
                      </Button>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Input
                      placeholder="Buscar en FTS5 (BM25)..."
                      value={memQuery}
                      onChange={(e) => setMemQuery(e.currentTarget.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void handleSearchMemory();
                      }}
                    />
                    <Button variant="outline" onClick={() => void handleSearchMemory()}>
                      Buscar
                    </Button>
                  </div>

                  <div className="flex flex-col gap-2">
                    {memories.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-start justify-between gap-3 rounded-lg border border-border bg-card p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="outline">{m.scope}</Badge>
                            <Badge variant={m.pinned ? "warning" : "secondary"}>{m.category}</Badge>
                            {m.pinned ? <Badge variant="info">PIN</Badge> : null}
                            <span className="font-mono text-xs font-medium">{m.key}</span>
                          </div>
                          <p className="mt-1 text-sm">{m.content}</p>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <Button
                            size="icon-xs"
                            variant={m.pinned ? "default" : "ghost"}
                            onClick={async () => {
                              await companyOsApi.toggleMemoryPin(overview.company.slug, m.id);
                              await refreshCompanyData(overview.company.slug, null);
                            }}
                          >
                            <PinIcon className="size-3.5" />
                          </Button>
                          <Button
                            size="icon-xs"
                            variant="ghost-destructive"
                            onClick={async () => {
                              await companyOsApi.archiveMemory(overview.company.slug, m.id);
                              await refreshCompanyData(overview.company.slug, null);
                            }}
                          >
                            <Trash2Icon className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* WAR-ROOM & CHANNELS TAB */}
              {activeTab === "warroom" ? (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <div className="flex flex-col gap-3">
                    <h3 className="text-sm font-semibold">
                      Debates War-Room ({overview.debates.length})
                    </h3>
                    {overview.debates.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-border p-6 text-xs text-muted-foreground">
                        Sin debates todavía. Cuando un milestone entre en riesgo, el Gerente abrirá
                        un War-Room Propuesta vs Red-Team aquí.
                      </div>
                    ) : (
                      overview.debates.map((d) => (
                        <div
                          key={d.id}
                          className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold">{d.topic}</span>
                            <Badge variant={d.status === "converged" ? "success" : "info"}>
                              {d.status} · R{d.current_round}/{d.max_rounds}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">{d.question}</p>
                          {d.entries.slice(-4).map((e) => (
                            <div
                              key={e.id}
                              className="rounded-md border border-border/60 p-2 text-xs"
                            >
                              <div className="mb-1 flex items-center gap-1.5">
                                <Badge size="sm" variant="outline">
                                  {e.agent_slug}
                                </Badge>
                                <Badge size="sm" variant="secondary">
                                  {e.stance}
                                </Badge>
                                <span className="text-muted-foreground">R{e.round}</span>
                              </div>
                              <p>{e.content}</p>
                            </div>
                          ))}
                          {d.decision_summary ? (
                            <div className="rounded-md bg-accent/50 p-2 text-xs">
                              <b>Decisión:</b> {d.decision_summary}
                            </div>
                          ) : null}
                        </div>
                      ))
                    )}
                  </div>

                  <div className="flex flex-col gap-3">
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                      <MessageSquareIcon className="size-4" />
                      Canales internos del equipo
                    </h3>
                    <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
                      <div className="flex max-h-80 flex-col gap-2 overflow-y-auto">
                        {overview.recentChannelMessages.length === 0 ? (
                          <p className="text-xs text-muted-foreground">Sin mensajes todavía.</p>
                        ) : (
                          overview.recentChannelMessages.map((msg) => (
                            <div
                              key={msg.id}
                              className="rounded-md border border-border/60 p-2 text-xs"
                            >
                              <div className="flex items-center gap-1.5 font-medium">
                                <Badge size="sm" variant="outline">
                                  #{msg.channel}
                                </Badge>
                                <span>{msg.from_agent_slug}</span>
                              </div>
                              <p className="mt-1 text-foreground">{msg.content}</p>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="mt-2 flex gap-2 border-t border-border pt-2">
                        <Input
                          className="w-28 shrink-0"
                          placeholder="canal"
                          value={channelName}
                          onChange={(e) => setChannelName(e.currentTarget.value)}
                        />
                        <Input
                          placeholder="Publicar mensaje como CEO..."
                          value={channelText}
                          onChange={(e) => setChannelText(e.currentTarget.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void handlePostChannel();
                          }}
                        />
                        <Button size="sm" onClick={() => void handlePostChannel()}>
                          Enviar
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* CULTURE & BAR RAISER TAB */}
              {activeTab === "culture" && overview.culture ? (
                <CompanyOsCulturePanel
                  key={`${overview.company.slug}:${overview.culture.operatingModel}:${overview.culture.currentBottleneck}`}
                  companySlug={overview.company.slug}
                  culture={overview.culture}
                  barRaiserStats={overview.barRaiserStats}
                  onSaved={async () => {
                    if (selectedCompany) {
                      await refreshCompanyData(selectedCompany, null);
                    }
                  }}
                  onOpenBarRaiser={(agentSlug) => {
                    void handleOpenBot(agentSlug);
                  }}
                />
              ) : null}

              {/* GUARDRAILS TAB */}
              {activeTab === "guardrails" ? (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-card p-4 md:grid-cols-4">
                    <Input
                      placeholder="Patrón (ej. meta_ads.change_budget)"
                      value={newGrPattern}
                      onChange={(e) => setNewGrPattern(e.currentTarget.value)}
                    />
                    <select
                      className="h-8 rounded-md border border-input bg-background px-2 text-sm"
                      value={newGrPolicy}
                      onChange={(e) =>
                        setNewGrPolicy(e.currentTarget.value as CompanyOsGuardrail["policy"])
                      }
                    >
                      <option value="auto">auto</option>
                      <option value="draft_only">draft_only</option>
                      <option value="require_ceo">require_ceo</option>
                      <option value="forbidden">forbidden</option>
                    </select>
                    <Input
                      placeholder="Motivo / explicación"
                      value={newGrReason}
                      onChange={(e) => setNewGrReason(e.currentTarget.value)}
                    />
                    <Button size="sm" onClick={() => void handleSaveGuardrail()}>
                      Guardar regla
                    </Button>
                  </div>

                  <div className="flex flex-col gap-2">
                    {overview.guardrails.map((g) => (
                      <div
                        key={g.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-2.5"
                      >
                        <div>
                          <span className="font-mono text-xs font-semibold">
                            {g.action_pattern}
                          </span>
                          <p className="text-xs text-muted-foreground">{g.reason}</p>
                        </div>
                        <Badge
                          variant={
                            g.policy === "auto"
                              ? "success"
                              : g.policy === "forbidden"
                                ? "error"
                                : "warning"
                          }
                        >
                          {g.policy}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
