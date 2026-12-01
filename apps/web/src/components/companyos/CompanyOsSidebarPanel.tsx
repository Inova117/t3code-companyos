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
  Building2Icon,
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronsUpDownIcon,
  CrownIcon,
  LayoutDashboardIcon,
  PinIcon,
  PlusIcon,
  RefreshCwIcon,
  Settings2Icon,
  SwordsIcon,
  Trash2Icon,
} from "lucide-react";

import type { NewThreadHandler } from "../../hooks/useHandleNewThread";
import { cn } from "../../lib/utils";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { SidebarContent } from "../ui/sidebar";
import { companyOsApi, type CompanyOsOverview, type CompanyOsPortfolio } from "./companyOsApi";
import {
  buildBotChatStarterPrompt,
  buildMainCeoChatStarterPrompt,
  COMPANYOS_UPDATED_EVENT,
  formatShortModelLabel,
  matchProjectToCompanySlug,
  notifyCompanyOsUpdated,
  workspaceFolderLabel,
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
  onDeleteThread,
  onCloseMobile,
}: {
  portfolio: CompanyOsPortfolio | null;
  projects: ReadonlyArray<EnvironmentProject>;
  threads: ReadonlyArray<EnvironmentThreadShell>;
  activeThreadKey: string | null;
  onSelectThread: (threadRef: ScopedThreadRef) => void;
  onNewThread: NewThreadHandler;
  onDeleteThread: (thread: EnvironmentThreadShell, companySlug: string | null) => Promise<void>;
  onCloseMobile: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.searchStr);
  const urlCompany = searchParams.get("company");
  const urlBot = searchParams.get("bot");
  const urlTab = searchParams.get("tab");
  const isOnStudio = location.pathname === "/companyos";

  const companies = portfolio?.companies ?? [];
  const [selectedCompanySlug, setSelectedCompanySlug] = useState<string | null>(() => {
    return urlCompany ?? readStoredCompanySlug();
  });
  const [companyMenuOpen, setCompanyMenuOpen] = useState(false);
  const [overview, setOverview] = useState<CompanyOsOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [collapsedBots, setCollapsedBots] = useState<Record<string, boolean>>({});
  const [otherChatsOpen, setOtherChatsOpen] = useState(true);

  const effectiveCompanySlug =
    (selectedCompanySlug && companies.some((c) => c.company.slug === selectedCompanySlug)
      ? selectedCompanySlug
      : null) ??
    (urlCompany && companies.some((c) => c.company.slug === urlCompany) ? urlCompany : null) ??
    companies[0]?.company.slug ??
    null;

  const activeCompanyItem =
    companies.find((item) => item.company.slug === effectiveCompanySlug) ?? null;

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- loads selected company bots and thread bindings from CompanyOS API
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
    setCompanyMenuOpen(false);
    if (isOnStudio) {
      void navigate({
        to: "/companyos",
        search: { company: slug, tab: "bots" },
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
    setCompanyMenuOpen(false);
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

  // Match ONLY projects belonging to the selected company (never mix old HQ noise into a company).
  const projectMatches = projects.map((project) => ({
    project,
    companySlug: matchProjectToCompanySlug(project, companies),
  }));
  const companyProject =
    projectMatches.find((m) => effectiveCompanySlug && m.companySlug === effectiveCompanySlug)
      ?.project ??
    projectMatches.find((m) => m.companySlug === "__hq__")?.project ??
    null;
  const strictCompanyProjectKeys = new Set(
    projectMatches
      .filter((m) => effectiveCompanySlug && m.companySlug === effectiveCompanySlug)
      .map((m) => `${m.project.environmentId}:${m.project.id}`),
  );

  // Build thread lookup maps from SQLite bindings
  const bindingsByThreadId = new Map(
    (activeOverview?.threadBindings ?? []).map((b) => [b.threadId, b] as const),
  );
  const liveThreadsById = new Map<string, EnvironmentThreadShell>(
    threads
      .filter((thread) => !thread.archivedAt && !thread.deletedAt)
      .map((thread) => [String(thread.id), thread] as const),
  );

  const mainThread = activeOverview?.mainThreadId
    ? (liveThreadsById.get(activeOverview.mainThreadId) ?? null)
    : null;

  // Threads bound to each specific bot
  const threadsByBotSlug = new Map<string, EnvironmentThreadShell[]>();
  for (const binding of activeOverview?.threadBindings ?? []) {
    if (binding.agentSlug === "__main__") continue;
    const thread = liveThreadsById.get(binding.threadId);
    if (!thread) continue;
    const bucket = threadsByBotSlug.get(binding.agentSlug) ?? [];
    bucket.push(thread);
    threadsByBotSlug.set(binding.agentSlug, bucket);
  }
  for (const bucket of threadsByBotSlug.values()) {
    bucket.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  // Unassigned threads inside this company's workspace (excluding main chat and bot-bound chats)
  const unassignedCompanyThreads = threads
    .filter(
      (thread) =>
        !thread.archivedAt &&
        !thread.deletedAt &&
        strictCompanyProjectKeys.has(`${thread.environmentId}:${thread.projectId}`) &&
        thread.id !== mainThread?.id &&
        !bindingsByThreadId.has(thread.id),
    )
    .toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const openOrCreateMainChat = async () => {
    if (mainThread) {
      onCloseMobile();
      onSelectThread(scopeThreadRef(mainThread.environmentId, mainThread.id));
      return;
    }
    if (!companyProject || !activeOverview) {
      openStudio({ tab: "bots" });
      return;
    }
    onCloseMobile();
    const prompt = buildMainCeoChatStarterPrompt(
      activeOverview.company.slug,
      activeOverview.company.name,
    );
    const created = await onNewThread(
      scopeProjectRef(companyProject.environmentId, companyProject.id),
      { prompt },
    );
    if (created?.threadId) {
      try {
        await companyOsApi.bindThread(activeOverview.company.slug, {
          threadId: created.threadId,
          isMain: true,
        });
        notifyCompanyOsUpdated();
      } catch {
        // Thread is still open even if binding fails transiently.
      }
    }
  };

  const pinThreadAsMain = async (threadId: string) => {
    if (!effectiveCompanySlug) return;
    try {
      await companyOsApi.bindThread(effectiveCompanySlug, {
        threadId,
        isMain: true,
      });
      notifyCompanyOsUpdated();
    } catch {
      // Ignore transient errors.
    }
  };

  const startChatWithBot = async (bot: CompanyOsOverview["agents"][number]) => {
    if (!companyProject || !activeOverview) {
      openStudio({ company: effectiveCompanySlug ?? undefined, tab: "bots", bot: bot.slug });
      return;
    }
    onCloseMobile();
    setCollapsedBots((prev) => ({ ...prev, [bot.slug]: false }));
    const prompt = buildBotChatStarterPrompt(
      activeOverview.company.slug,
      activeOverview.company.name,
      bot,
    );
    const created = await onNewThread(
      scopeProjectRef(companyProject.environmentId, companyProject.id),
      { prompt },
    );
    if (created?.threadId) {
      try {
        await companyOsApi.bindThread(activeOverview.company.slug, {
          threadId: created.threadId,
          agentSlug: bot.slug,
        });
        notifyCompanyOsUpdated();
      } catch {
        // Thread is still open even if binding fails transiently.
      }
    }
  };

  const toggleBotFolder = (botSlug: string, hasThreads: boolean) => {
    if (!hasThreads) {
      openStudio({ tab: "bots", bot: botSlug });
      return;
    }
    setCollapsedBots((prev) => ({ ...prev, [botSlug]: !prev[botSlug] }));
  };

  const openNewGeneralChatInCompany = async () => {
    if (!companyProject) return;
    onCloseMobile();
    setOtherChatsOpen(true);
    await onNewThread(scopeProjectRef(companyProject.environmentId, companyProject.id));
  };

  const pendingApprovalsCount = activeOverview?.pendingApprovals.length ?? 0;
  const openDebatesCount = activeOverview?.debates.filter((d) => d.status === "open").length ?? 0;
  const isMainChatActive =
    mainThread !== null && activeThreadKey === `${mainThread.environmentId}:${mainThread.id}`;
  const isMainChatRunning =
    mainThread?.runtime?.status === "running" || mainThread?.runtime?.status === "starting";

  return (
    <SidebarContent className="min-h-full">
      <div className="space-y-2.5 px-2 pb-3">
        {/* 1. Selector de Empresa (Workspace Switcher) */}
        <div className="relative">
          {activeCompanyItem ? (
            <button
              type="button"
              onClick={() => setCompanyMenuOpen((open) => !open)}
              className="flex w-full items-center gap-2 rounded-lg border border-border/70 bg-background/60 px-2.5 py-1.5 text-left transition-colors hover:bg-accent/70"
            >
              <span
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  healthDotClass(activeCompanyItem.health.status),
                )}
              />
              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground">
                {activeCompanyItem.company.name}
              </span>
              {companies.length > 1 ? (
                <span className="rounded bg-accent px-1 text-3xs text-muted-foreground">
                  {companies.length}
                </span>
              ) : null}
              <ChevronsUpDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openStudio({ action: "new-company" })}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border px-2.5 py-2 text-xs text-muted-foreground hover:border-foreground/30 hover:text-foreground"
            >
              <Building2Icon className="size-3.5" />
              <span>Crear primera empresa</span>
            </button>
          )}

          {companyMenuOpen ? (
            <div className="mt-1 space-y-0.5 rounded-lg border border-border bg-popover p-1 shadow-md">
              {companies.map((item) => {
                const selected = item.company.slug === effectiveCompanySlug;
                return (
                  <button
                    key={item.company.id}
                    type="button"
                    onClick={() => selectCompany(item.company.slug)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors",
                      selected
                        ? "bg-accent font-medium text-foreground"
                        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "size-1.5 shrink-0 rounded-full",
                        healthDotClass(item.health.status),
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate">{item.company.name}</div>
                      {workspaceFolderLabel(item.company.workspace_path) ? (
                        <div className="truncate text-3xs text-muted-foreground/80">
                          {workspaceFolderLabel(item.company.workspace_path)}
                        </div>
                      ) : null}
                    </div>
                    {item.counts.pendingApprovals > 0 ? (
                      <span className="rounded-full bg-warning-surface px-1.5 text-3xs text-warning-foreground">
                        {item.counts.pendingApprovals}
                      </span>
                    ) : null}
                  </button>
                );
              })}
              <div className="my-1 border-t border-border/60" />
              <button
                type="button"
                onClick={() => openStudio({ action: "new-company" })}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-muted-foreground hover:bg-accent/60 hover:text-foreground"
              >
                <PlusIcon className="size-3.5 shrink-0" />
                <span>Nueva empresa</span>
              </button>
            </div>
          ) : null}
        </div>

        {/* 2. Chat Principal Pinned + Sala de Debate + Panel de Empresa */}
        {effectiveCompanySlug ? (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => void openOrCreateMainChat()}
              className={cn(
                "flex w-full items-center gap-2 rounded-lg border border-l-2 px-2 py-2 text-left transition-colors",
                mainThread
                  ? isMainChatActive
                    ? "border-warning/70 border-l-warning bg-warning-surface/40 text-foreground ring-1 ring-warning/30"
                    : "border-warning/35 border-l-warning bg-warning-surface/20 text-foreground hover:border-warning/60 hover:bg-warning-surface/35"
                  : "border-dashed border-warning/40 border-l-warning bg-warning-surface/10 text-foreground/90 hover:bg-warning-surface/20",
              )}
            >
              <span
                className={cn(
                  "relative flex size-6 shrink-0 items-center justify-center rounded-md",
                  mainThread
                    ? "bg-warning-surface text-warning-foreground ring-1 ring-warning/40"
                    : "bg-background/70 text-warning",
                )}
              >
                <CrownIcon className="size-3.5" />
                {isMainChatRunning ? (
                  <span className="absolute -top-0.5 -right-0.5 size-2 animate-pulse rounded-full bg-success ring-2 ring-sidebar" />
                ) : null}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-warning-surface px-1 py-0.25 text-3xs font-semibold uppercase tracking-wide text-warning-foreground">
                    Principal
                  </span>
                  {isMainChatRunning ? (
                    <span className="text-3xs font-medium text-success">En vivo</span>
                  ) : !mainThread ? (
                    <span className="text-3xs text-muted-foreground">Crear</span>
                  ) : null}
                </div>
                <div className="mt-0.5 truncate text-xs font-semibold text-foreground">
                  {mainThread ? mainThread.title : "Chat principal CEO"}
                </div>
              </div>
              <PinIcon className="size-3 shrink-0 text-warning/80" />
            </button>

            <button
              type="button"
              onClick={() => openStudio({ tab: "warroom" })}
              className={cn(
                "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors",
                isOnStudio && urlTab === "warroom"
                  ? "bg-accent font-medium text-foreground"
                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
              )}
            >
              <SwordsIcon className="size-3.5 shrink-0" />
              <span className="min-w-0 flex-1 truncate">Sala de Debate (Grupo)</span>
              {openDebatesCount > 0 ? (
                <span className="rounded-full bg-warning-surface px-1.5 text-3xs font-medium text-warning-foreground">
                  {openDebatesCount}
                </span>
              ) : activeOverview && activeOverview.debates.length > 0 ? (
                <span className="text-3xs text-muted-foreground">
                  {activeOverview.debates.length}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => openStudio({ tab: "bots" })}
              className={cn(
                "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors",
                isOnStudio && !urlBot && urlTab !== "warroom"
                  ? "bg-accent font-medium text-foreground"
                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
              )}
            >
              <LayoutDashboardIcon className="size-3.5 shrink-0" />
              <span className="min-w-0 flex-1 truncate">
                Panel de {activeCompanyItem?.company.name ?? effectiveCompanySlug}
              </span>
              {pendingApprovalsCount > 0 ? (
                <span className="rounded-full bg-warning-surface px-1.5 text-3xs font-medium text-warning-foreground">
                  {pendingApprovalsCount}
                </span>
              ) : null}
            </button>
          </div>
        ) : null}

        {/* 3. Bots de la empresa (carpetas desplegables con SUS chats adentro) */}
        {effectiveCompanySlug ? (
          <div className="space-y-1 border-t border-border/50 pt-2">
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

            <div className="space-y-1">
              {(activeOverview?.agents ?? []).map((bot) => {
                const sc = bot.scorecard;
                const botThreads = threadsByBotSlug.get(bot.slug) ?? [];
                const isExpanded = !collapsedBots[bot.slug] && botThreads.length > 0;
                const isSelectedBot = isOnStudio && urlBot === bot.slug;
                const statusDot =
                  bot.status === "paused"
                    ? "bg-muted-foreground/50"
                    : sc?.quotaExceeded
                      ? "bg-error"
                      : "bg-success";

                return (
                  <div key={bot.id} className="space-y-0.5">
                    <div
                      className={cn(
                        "group flex items-center gap-0.5 rounded-md px-1 py-1 transition-colors",
                        isSelectedBot
                          ? "bg-accent text-foreground"
                          : "text-foreground/90 hover:bg-accent/60",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => toggleBotFolder(bot.slug, botThreads.length > 0)}
                        className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                      >
                        <span className="flex size-3.5 shrink-0 items-center justify-center text-muted-foreground">
                          {botThreads.length > 0 ? (
                            isExpanded ? (
                              <ChevronDownIcon className="size-3" />
                            ) : (
                              <ChevronRightIcon className="size-3" />
                            )
                          ) : null}
                        </span>
                        <span className="relative flex size-5 shrink-0 items-center justify-center rounded-md bg-background/70 text-muted-foreground ring-1 ring-border/60">
                          <BotIcon className="size-3" />
                          <span
                            className={cn(
                              "absolute -right-0.5 -bottom-0.5 size-2 rounded-full ring-2 ring-sidebar",
                              statusDot,
                            )}
                          />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-medium">{bot.name}</div>
                          <div className="flex items-center gap-1 text-3xs text-muted-foreground">
                            <span className="truncate">{formatShortModelLabel(bot.model)}</span>
                            {botThreads.length > 0 ? (
                              <span className="shrink-0">· {botThreads.length}</span>
                            ) : null}
                          </div>
                        </div>
                      </button>

                      <SharedTooltipTrigger
                        label={`Configurar ${bot.name} (Behaviour y Memoria)`}
                        render={
                          <button
                            type="button"
                            aria-label={`Configurar ${bot.name}`}
                            onClick={() => openStudio({ tab: "bots", bot: bot.slug })}
                            className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 hover:bg-background hover:text-foreground group-hover:opacity-100"
                          >
                            <Settings2Icon className="size-3.5" />
                          </button>
                        }
                      />
                      <SharedTooltipTrigger
                        label={`Nuevo chat con ${bot.name}`}
                        render={
                          <button
                            type="button"
                            aria-label={`Nuevo chat con ${bot.name}`}
                            onClick={() => void startChatWithBot(bot)}
                            className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-70 hover:bg-background hover:text-foreground group-hover:opacity-100"
                          >
                            <PlusIcon className="size-3.5" />
                          </button>
                        }
                      />
                    </div>

                    {isExpanded ? (
                      <div className="ml-4 space-y-0.5 border-l border-border/60 pl-2">
                        {botThreads.slice(0, 8).map((thread) => {
                          const key = `${thread.environmentId}:${thread.id}`;
                          const isActive = activeThreadKey === key;
                          const isRunning =
                            thread.runtime?.status === "running" ||
                            thread.runtime?.status === "starting";
                          return (
                            <div
                              key={key}
                              className={cn(
                                "group/thread flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors",
                                isActive
                                  ? "bg-accent font-medium text-foreground"
                                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                              )}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  onCloseMobile();
                                  onSelectThread(scopeThreadRef(thread.environmentId, thread.id));
                                }}
                                className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-xs"
                              >
                                {isRunning ? (
                                  <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-success" />
                                ) : null}
                                <span className="min-w-0 flex-1 truncate">{thread.title}</span>
                              </button>
                              <SharedTooltipTrigger
                                label="Fijar como chat principal"
                                render={
                                  <button
                                    type="button"
                                    aria-label="Fijar como chat principal"
                                    onClick={() => void pinThreadAsMain(thread.id)}
                                    className="inline-flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground opacity-0 hover:bg-background hover:text-foreground group-hover/thread:opacity-100"
                                  >
                                    <PinIcon className="size-3" />
                                  </button>
                                }
                              />
                              <SharedTooltipTrigger
                                label="Borrar conversación"
                                render={
                                  <button
                                    type="button"
                                    aria-label="Borrar conversación"
                                    onClick={() =>
                                      void onDeleteThread(thread, effectiveCompanySlug)
                                    }
                                    className="inline-flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground opacity-0 hover:bg-destructive/15 hover:text-destructive group-hover/thread:opacity-100"
                                  >
                                    <Trash2Icon className="size-3" />
                                  </button>
                                }
                              />
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* 4. Otros chats de esta empresa sin bot asignado */}
        {effectiveCompanySlug && (unassignedCompanyThreads.length > 0 || companyProject) ? (
          <div className="space-y-1 border-t border-border/50 pt-2">
            <div className="flex items-center justify-between gap-1 px-1">
              <button
                type="button"
                onClick={() => setOtherChatsOpen((open) => !open)}
                className="flex min-w-0 flex-1 items-center gap-1.5 py-0.5 text-left text-2xs font-medium text-muted-foreground hover:text-foreground"
              >
                {otherChatsOpen ? (
                  <ChevronDownIcon className="size-3 shrink-0" />
                ) : (
                  <ChevronRightIcon className="size-3 shrink-0" />
                )}
                <span className="truncate uppercase tracking-wide">
                  Otros chats ({unassignedCompanyThreads.length})
                </span>
              </button>
              {companyProject ? (
                <SharedTooltipTrigger
                  label={`Nuevo chat en ${activeCompanyItem?.company.name ?? effectiveCompanySlug}`}
                  render={
                    <button
                      type="button"
                      aria-label="Nuevo chat en empresa"
                      onClick={() => void openNewGeneralChatInCompany()}
                      className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                      <PlusIcon className="size-3.5" />
                    </button>
                  }
                />
              ) : null}
            </div>

            {otherChatsOpen && unassignedCompanyThreads.length > 0 ? (
              <div className="space-y-0.5 pl-1">
                {unassignedCompanyThreads.slice(0, 25).map((thread) => {
                  const key = `${thread.environmentId}:${thread.id}`;
                  const isActive = activeThreadKey === key;
                  return (
                    <div
                      key={key}
                      className={cn(
                        "group/other flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors",
                        isActive
                          ? "bg-accent font-medium text-foreground"
                          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onCloseMobile();
                          onSelectThread(scopeThreadRef(thread.environmentId, thread.id));
                        }}
                        className="min-w-0 flex-1 truncate text-left text-xs"
                      >
                        {thread.title}
                      </button>
                      <SharedTooltipTrigger
                        label="Fijar como chat principal"
                        render={
                          <button
                            type="button"
                            aria-label="Fijar como chat principal"
                            onClick={() => void pinThreadAsMain(thread.id)}
                            className="inline-flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground opacity-0 hover:bg-background hover:text-foreground group-hover/other:opacity-100"
                          >
                            <PinIcon className="size-3" />
                          </button>
                        }
                      />
                      <SharedTooltipTrigger
                        label="Borrar conversación"
                        render={
                          <button
                            type="button"
                            aria-label="Borrar conversación"
                            onClick={() => void onDeleteThread(thread, effectiveCompanySlug)}
                            className="inline-flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground opacity-0 hover:bg-destructive/15 hover:text-destructive group-hover/other:opacity-100"
                          >
                            <Trash2Icon className="size-3" />
                          </button>
                        }
                      />
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </SidebarContent>
  );
}
