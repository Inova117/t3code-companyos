/* oxlint-disable t3code/no-untranslated-copy -- CompanyOS Studio sidebar panel is authored natively in Spanish for this fork */
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { scopeProjectRef, scopeThreadRef } from "@t3tools/client-runtime/environment";
import type {
  EnvironmentProject,
  EnvironmentThreadShell,
} from "@t3tools/client-runtime/state/models";
import type { ScopedThreadRef } from "@t3tools/contracts";
import {
  BotIcon,
  BrainIcon,
  Building2Icon,
  CheckCircle2Icon,
  ExternalLinkIcon,
  MessageSquarePlusIcon,
  PlusIcon,
  RefreshCwIcon,
  ShieldAlertIcon,
  SwordsIcon,
  TargetIcon,
} from "lucide-react";

import type { NewThreadHandler } from "../../hooks/useHandleNewThread";
import { cn } from "../../lib/utils";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { SidebarContent } from "../ui/sidebar";
import { companyOsApi, type CompanyOsOverview, type CompanyOsPortfolio } from "./companyOsApi";
import {
  buildBotChatStarterPrompt,
  COMPANYOS_UPDATED_EVENT,
  formatShortModelLabel,
  matchProjectToCompanySlug,
} from "./companyOsSidebarUtils";

const SELECTED_COMPANY_STORAGE_KEY = "t3code:companyos-sidebar-company:v1";

function healthDotClass(status: "healthy" | "degraded" | "critical") {
  if (status === "healthy") return "bg-success";
  if (status === "degraded") return "bg-warning";
  return "bg-error";
}

function readStoredCompanySlug(): string | null {
  try {
    return window.localStorage.getItem(SELECTED_COMPANY_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredCompanySlug(slug: string): void {
  try {
    window.localStorage.setItem(SELECTED_COMPANY_STORAGE_KEY, slug);
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

export function CompanyOsSidebarPanel({
  portfolio,
  projects,
  threads,
  activeThreadKey,
  onSelectThread,
  onNewThread,
  onCloseMobile,
}: {
  portfolio: CompanyOsPortfolio | null;
  projects: ReadonlyArray<EnvironmentProject>;
  threads: ReadonlyArray<EnvironmentThreadShell>;
  activeThreadKey: string | null;
  onSelectThread: (threadRef: ScopedThreadRef) => void;
  onNewThread: NewThreadHandler;
  onCloseMobile: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.searchStr);
  const urlCompany = searchParams.get("company");
  const urlTab = searchParams.get("tab");
  const urlBot = searchParams.get("bot");
  const isOnStudio = location.pathname === "/companyos";

  const companies = portfolio?.companies ?? [];
  const [selectedCompanySlug, setSelectedCompanySlug] = useState<string | null>(() => {
    return urlCompany ?? readStoredCompanySlug();
  });
  const [overview, setOverview] = useState<CompanyOsOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  const effectiveCompanySlug =
    (selectedCompanySlug && companies.some((c) => c.company.slug === selectedCompanySlug)
      ? selectedCompanySlug
      : null) ??
    (urlCompany && companies.some((c) => c.company.slug === urlCompany) ? urlCompany : null) ??
    companies[0]?.company.slug ??
    null;

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- loads selected company bots and counts from CompanyOS API
  useEffect(() => {
    if (!effectiveCompanySlug) {
      return;
    }
    let cancelled = false;
    const loadOverview = async () => {
      try {
        const next = await companyOsApi.getOverview(effectiveCompanySlug);
        if (!cancelled) {
          setOverview(next);
          setLoadingOverview(false);
        }
      } catch {
        if (!cancelled) {
          setLoadingOverview(false);
        }
      }
    };
    void loadOverview();
    const onUpdated = () => {
      void loadOverview();
    };
    window.addEventListener(COMPANYOS_UPDATED_EVENT, onUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener(COMPANYOS_UPDATED_EVENT, onUpdated);
    };
  }, [effectiveCompanySlug]);

  const activeOverview =
    effectiveCompanySlug && overview?.company.slug === effectiveCompanySlug ? overview : null;

  const selectCompany = (slug: string) => {
    setSelectedCompanySlug(slug);
    writeStoredCompanySlug(slug);
    if (isOnStudio) {
      void navigate({
        to: "/companyos",
        search: { company: slug, tab: urlTab ?? "bots" },
      });
    }
  };

  const openStudio = (opts?: {
    company?: string | undefined;
    tab?: string | undefined;
    bot?: string | undefined;
    action?: string | undefined;
  }) => {
    onCloseMobile();
    const targetCompany = opts?.company ?? effectiveCompanySlug ?? undefined;
    void navigate({
      to: "/companyos",
      search: {
        ...(targetCompany ? { company: targetCompany } : {}),
        ...(opts?.tab ? { tab: opts.tab } : {}),
        ...(opts?.bot ? { bot: opts.bot } : {}),
        ...(opts?.action ? { action: opts.action } : {}),
      },
    });
  };

  // Match T3 projects belonging to the selected company or CompanyOS HQ.
  const projectMatches = projects.map((project) => ({
    project,
    companySlug: matchProjectToCompanySlug(project, companies),
  }));
  const companyProject =
    projectMatches.find((m) => effectiveCompanySlug && m.companySlug === effectiveCompanySlug)
      ?.project ??
    projectMatches.find((m) => m.companySlug === "__hq__")?.project ??
    null;
  const companyProjectKeys = new Set(
    projectMatches
      .filter(
        (m) =>
          m.companySlug !== null &&
          (m.companySlug === effectiveCompanySlug || m.companySlug === "__hq__"),
      )
      .map((m) => `${m.project.environmentId}:${m.project.id}`),
  );
  const hqProjectKeys = new Set(
    projectMatches
      .filter((m) => m.companySlug === "__hq__")
      .map((m) => `${m.project.environmentId}:${m.project.id}`),
  );

  const botThreads = threads
    .filter(
      (thread) =>
        !thread.archivedAt &&
        !thread.deletedAt &&
        companyProjectKeys.has(`${thread.environmentId}:${thread.projectId}`),
    )
    .toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const startChatWithBot = (bot: CompanyOsOverview["agents"][number]) => {
    if (!companyProject || !activeOverview) {
      openStudio({ company: effectiveCompanySlug ?? undefined, tab: "bots", bot: bot.slug });
      return;
    }
    onCloseMobile();
    const prompt = buildBotChatStarterPrompt(
      activeOverview.company.slug,
      activeOverview.company.name,
      bot,
    );
    void onNewThread(scopeProjectRef(companyProject.environmentId, companyProject.id), {
      prompt,
    });
  };

  const startNewCompanyChat = () => {
    if (!companyProject) {
      openStudio({ tab: "bots" });
      return;
    }
    onCloseMobile();
    void onNewThread(scopeProjectRef(companyProject.environmentId, companyProject.id));
  };

  const pendingApprovalsCount = activeOverview?.pendingApprovals.length ?? 0;
  const openDebatesCount =
    activeOverview?.debates.filter((debate) => debate.status === "open").length ?? 0;

  return (
    <SidebarContent className="min-h-full">
      <div className="px-2 pb-3">
        {/* Selector de empresas */}
        <div className="mb-2.5 space-y-1.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-2xs font-medium tracking-wide text-muted-foreground uppercase">
              Empresas
            </span>
            <div className="flex items-center gap-0.5">
              <SharedTooltipTrigger
                label="Abrir CompanyOS Studio"
                render={
                  <button
                    type="button"
                    aria-label="Abrir CompanyOS Studio"
                    onClick={() => openStudio({ tab: "bots" })}
                    className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <ExternalLinkIcon className="size-3.5" />
                  </button>
                }
              />
              <SharedTooltipTrigger
                label="Nueva empresa"
                render={
                  <button
                    type="button"
                    aria-label="Nueva empresa"
                    onClick={() => openStudio({ action: "new-company" })}
                    className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <PlusIcon className="size-3.5" />
                  </button>
                }
              />
            </div>
          </div>

          {companies.length === 0 ? (
            <button
              type="button"
              onClick={() => openStudio({ action: "new-company" })}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border px-2.5 py-2 text-xs text-muted-foreground hover:border-foreground/30 hover:text-foreground"
            >
              <Building2Icon className="size-3.5" />
              <span>Crear primera empresa</span>
            </button>
          ) : (
            <div className="flex flex-wrap gap-1">
              {companies.map((item) => {
                const active = item.company.slug === effectiveCompanySlug;
                return (
                  <button
                    key={item.company.id}
                    type="button"
                    onClick={() => selectCompany(item.company.slug)}
                    className={cn(
                      "inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition-colors",
                      active
                        ? "border-foreground/25 bg-accent text-foreground"
                        : "border-border/60 bg-background/40 text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "size-1.5 shrink-0 rounded-full",
                        healthDotClass(item.health.status),
                      )}
                    />
                    <span className="truncate">{item.company.name}</span>
                    {item.counts.pendingApprovals > 0 ? (
                      <span className="rounded-full bg-warning-surface px-1 text-3xs text-warning-foreground">
                        {item.counts.pendingApprovals}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Equipo de Bots */}
        {effectiveCompanySlug ? (
          <div className="mb-3 space-y-1">
            <div className="flex items-center justify-between px-1">
              <span className="text-2xs font-medium tracking-wide text-muted-foreground uppercase">
                Bots {activeOverview ? `(${activeOverview.agents.length})` : ""}
              </span>
              <div className="flex items-center gap-0.5">
                {loadingOverview ? (
                  <RefreshCwIcon className="size-3 animate-spin text-muted-foreground" />
                ) : null}
                <SharedTooltipTrigger
                  label="Contratar nuevo bot"
                  render={
                    <button
                      type="button"
                      aria-label="Contratar nuevo bot"
                      onClick={() => openStudio({ tab: "bots", action: "hire" })}
                      className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                      <PlusIcon className="size-3.5" />
                    </button>
                  }
                />
              </div>
            </div>

            <div className="space-y-0.5">
              {(activeOverview?.agents ?? []).map((bot) => {
                const sc = bot.scorecard;
                const isSelectedBot = isOnStudio && urlBot === bot.slug;
                const statusDot =
                  bot.status === "paused"
                    ? "bg-muted-foreground/50"
                    : sc?.quotaExceeded
                      ? "bg-error"
                      : "bg-success";
                return (
                  <div
                    key={bot.id}
                    className={cn(
                      "group flex items-center gap-1 rounded-md px-1.5 py-1.5 transition-colors",
                      isSelectedBot
                        ? "bg-accent text-foreground"
                        : "text-foreground/90 hover:bg-accent/60",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => openStudio({ tab: "bots", bot: bot.slug })}
                      className="flex min-w-0 flex-1 items-start gap-2 text-left"
                    >
                      <span className="relative mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md bg-background/70 text-muted-foreground ring-1 ring-border/60">
                        <BotIcon className="size-3" />
                        <span
                          className={cn(
                            "absolute -right-0.5 -bottom-0.5 size-2 rounded-full ring-2 ring-sidebar",
                            statusDot,
                          )}
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="truncate text-xs font-medium">{bot.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-3xs text-muted-foreground">
                          <span className="truncate">{formatShortModelLabel(bot.model)}</span>
                          {sc?.firstPassYieldPct !== null && sc?.firstPassYieldPct !== undefined ? (
                            <span className="shrink-0 text-success">{sc.firstPassYieldPct}%</span>
                          ) : null}
                        </div>
                      </div>
                    </button>

                    <SharedTooltipTrigger
                      label={`Iniciar chat con ${bot.name}`}
                      render={
                        <button
                          type="button"
                          aria-label={`Iniciar chat con ${bot.name}`}
                          onClick={() => startChatWithBot(bot)}
                          className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-70 hover:bg-background hover:text-foreground group-hover:opacity-100"
                        >
                          <MessageSquarePlusIcon className="size-3.5" />
                        </button>
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Chats de Bots / Empresa */}
        <div className="mb-3 space-y-1">
          <div className="flex items-center justify-between px-1">
            <span className="text-2xs font-medium tracking-wide text-muted-foreground uppercase">
              Chats de Bots ({botThreads.length})
            </span>
            <SharedTooltipTrigger
              label="Nuevo chat de empresa"
              render={
                <button
                  type="button"
                  aria-label="Nuevo chat de empresa"
                  onClick={startNewCompanyChat}
                  className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <PlusIcon className="size-3.5" />
                </button>
              }
            />
          </div>

          {botThreads.length === 0 ? (
            <p className="px-2 py-1.5 text-2xs text-muted-foreground">
              Sin chats activos todavía. Usa el botón de chat en cualquier bot para arrancar.
            </p>
          ) : (
            <div className="space-y-0.5">
              {botThreads.slice(0, 15).map((thread) => {
                const key = `${thread.environmentId}:${thread.id}`;
                const isActive = activeThreadKey === key;
                const isRunning =
                  thread.runtime?.status === "running" || thread.runtime?.status === "starting";
                const isHq = hqProjectKeys.has(`${thread.environmentId}:${thread.projectId}`);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      onCloseMobile();
                      onSelectThread(scopeThreadRef(thread.environmentId, thread.id));
                    }}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors",
                      isActive
                        ? "bg-accent font-medium text-foreground"
                        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "size-1.5 shrink-0 rounded-full",
                        isRunning
                          ? "animate-pulse bg-success"
                          : isHq
                            ? "bg-info"
                            : "bg-muted-foreground/40",
                      )}
                    />
                    <span className="min-w-0 flex-1 truncate">{thread.title}</span>
                    {isHq ? (
                      <span className="shrink-0 rounded bg-background/70 px-1 text-3xs text-muted-foreground">
                        HQ
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Control de Empresa (Accesos directos al Studio) */}
        {effectiveCompanySlug ? (
          <div className="space-y-0.5 border-t border-border/50 pt-2">
            <div className="px-1 pb-1">
              <span className="text-2xs font-medium tracking-wide text-muted-foreground uppercase">
                Control CEO
              </span>
            </div>

            {(
              [
                {
                  tab: "milestones",
                  label: "Milestones",
                  icon: TargetIcon,
                  count: activeOverview?.milestones.length ?? 0,
                  highlight: false,
                },
                {
                  tab: "approvals",
                  label: "Aprobaciones CEO",
                  icon: CheckCircle2Icon,
                  count: pendingApprovalsCount,
                  highlight: pendingApprovalsCount > 0,
                },
                {
                  tab: "warroom",
                  label: "War-Room y Canales",
                  icon: SwordsIcon,
                  count: openDebatesCount,
                  highlight: false,
                },
                {
                  tab: "memory",
                  label: "Memoria FTS5",
                  icon: BrainIcon,
                  count: null,
                  highlight: false,
                },
                {
                  tab: "guardrails",
                  label: "Guardrails",
                  icon: ShieldAlertIcon,
                  count: activeOverview?.guardrails.length ?? 0,
                  highlight: false,
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = isOnStudio && (urlTab ?? "bots") === item.tab;
              return (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => openStudio({ tab: item.tab })}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors",
                    active
                      ? "bg-accent font-medium text-foreground"
                      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
                  {item.count !== null && item.count > 0 ? (
                    <span
                      className={cn(
                        "rounded-full px-1.5 text-3xs font-medium",
                        item.highlight
                          ? "bg-warning-surface text-warning-foreground"
                          : "bg-background/70 text-muted-foreground",
                      )}
                    >
                      {item.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </SidebarContent>
  );
}
