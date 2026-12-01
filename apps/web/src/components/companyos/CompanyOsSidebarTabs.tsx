/* oxlint-disable t3code/no-untranslated-copy -- CompanyOS Studio sidebar tabs are authored natively in Spanish for this fork */
import { useEffect, useState } from "react";
import { BotIcon, MessageSquareIcon } from "lucide-react";

import { cn } from "../../lib/utils";
import { companyOsApi, type CompanyOsPortfolio } from "./companyOsApi";
import { COMPANYOS_UPDATED_EVENT, type SidebarModeTab } from "./companyOsSidebarUtils";

export function useCompanyOsPortfolioSummary() {
  const [portfolio, setPortfolio] = useState<CompanyOsPortfolio | null>(null);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- subscribes to companyos:updated events and periodic refresh timer
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const next = await companyOsApi.getPortfolio();
        if (!cancelled) {
          setPortfolio(next);
        }
      } catch {
        // Silently ignore if CompanyOS DB is not yet initialized or server is restarting.
      }
    };
    void load();
    const onUpdated = () => {
      void load();
    };
    window.addEventListener(COMPANYOS_UPDATED_EVENT, onUpdated);
    const timer = window.setInterval(() => {
      void load();
    }, 15_000);
    return () => {
      cancelled = true;
      window.removeEventListener(COMPANYOS_UPDATED_EVENT, onUpdated);
      window.clearInterval(timer);
    };
  }, []);

  const companies = portfolio?.companies ?? [];
  const companyWorkspacePaths = companies
    .map((item) => item.company.workspace_path)
    .filter((value) => value.trim().length > 0);
  const alertCount =
    (portfolio?.totalPendingApprovals ?? 0) +
    companies.reduce(
      (sum, item) => sum + (item.health.status === "healthy" ? 0 : item.health.issueCount),
      0,
    );

  return {
    portfolio,
    companies,
    companyWorkspacePaths,
    boundThreadIds: portfolio?.boundThreadIds ?? [],
    alertCount,
    botCount: portfolio?.totalActiveBots ?? 0,
  };
}

export function CompanyOsSidebarTabs({
  activeTab,
  onSelectTab,
  botAlertCount,
  botCount,
  botsLiveState = "idle",
}: {
  activeTab: SidebarModeTab;
  onSelectTab: (tab: SidebarModeTab) => void;
  botAlertCount: number;
  botCount: number;
  botsLiveState?: "working" | "debating" | "done" | "idle";
}) {
  return (
    <div className="shrink-0 px-2 pb-1.5">
      <div
        role="tablist"
        aria-label="Modo del panel lateral"
        className="grid grid-cols-2 gap-1 rounded-lg border border-border/60 bg-background/50 p-0.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "chats"}
          onClick={() => onSelectTab("chats")}
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors",
            activeTab === "chats"
              ? "bg-accent text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <MessageSquareIcon className="size-3.5 shrink-0" />
          <span>Chats</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "bots"}
          onClick={() => onSelectTab("bots")}
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors",
            activeTab === "bots"
              ? "bg-accent text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <span className="relative flex items-center">
            <BotIcon className="size-3.5 shrink-0" />
            {botsLiveState === "working" ? (
              <span className="absolute -top-0.5 -right-1 size-1.5 animate-pulse rounded-full bg-info" />
            ) : botsLiveState === "debating" ? (
              <span className="absolute -top-0.5 -right-1 size-1.5 animate-pulse rounded-full bg-warning" />
            ) : botsLiveState === "done" ? (
              <span className="absolute -top-0.5 -right-1 size-1.5 rounded-full bg-success" />
            ) : null}
          </span>
          <span>Bots</span>
          {botsLiveState === "working" ? (
            <span className="rounded bg-info/15 px-1 text-3xs font-medium text-info">Working</span>
          ) : botsLiveState === "debating" ? (
            <span className="rounded bg-warning-surface px-1 text-3xs font-medium text-warning-foreground">
              Debate
            </span>
          ) : botsLiveState === "done" ? (
            <span className="rounded bg-success/15 px-1 text-3xs font-medium text-success">
              Done
            </span>
          ) : botAlertCount > 0 ? (
            <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-warning-surface px-1 text-3xs font-semibold text-warning-foreground">
              {botAlertCount}
            </span>
          ) : botCount > 0 ? (
            <span className="text-3xs text-muted-foreground">{botCount}</span>
          ) : null}
        </button>
      </div>
    </div>
  );
}
