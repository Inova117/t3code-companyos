import { readDesktopPrimaryBearerToken } from "../../environments/primary/desktopAuth";
import { resolvePrimaryEnvironmentHttpUrl } from "../../environments/primary/target";

export interface CompanyOsPortfolioItem {
  company: {
    id: string;
    slug: string;
    name: string;
    workspace_path: string;
    mission: string;
    briefing_hour: string;
    timezone: string;
    status: "active" | "paused";
  };
  health: {
    status: "healthy" | "degraded" | "critical";
    issueCount: number;
    issues: Array<{ severity: "critical" | "warning"; code: string; detail: string }>;
    checkedAt: string;
  };
  counts: {
    agents: number;
    activeAgents: number;
    openTasks: number;
    inReviewTasks: number;
    doneTasks: number;
    pendingApprovals: number;
  };
  activeDebates?: Array<{
    id: string;
    topic: string;
    currentRound: number;
    maxRounds: number;
  }>;
  latestDebate?: {
    id: string;
    topic: string;
    status: string;
    currentRound: number;
    maxRounds: number;
    updatedAt: string;
  } | null;
  connectors: Record<string, { configured: boolean }>;
}

export interface CompanyOsPortfolio {
  totalCompanies: number;
  totalActiveBots: number;
  totalOpenTasks: number;
  totalPendingApprovals: number;
  boundThreadIds?: string[];
  companies: CompanyOsPortfolioItem[];
}

export interface CompanyOsBotScorecard {
  agentId: string;
  agentSlug: string;
  agentName: string;
  tier: "director" | "manager" | "specialist";
  model: string;
  status: "active" | "paused" | "busy";
  totalTasks: number;
  doneTasks: number;
  openTasks: number;
  inReviewTasks: number;
  firstPassApproved: number;
  firstPassYieldPct: number | null;
  efficiencyTargetPct: number;
  avgRevisions: number;
  verifiedEvidencePct: number | null;
  avgConfidence: number | null;
  runsToday: number;
  maxDailyRuns: number;
  quotaExceeded: boolean;
  totalRuns: number;
  failedRuns: number;
  memoryCount: number;
  pinnedRulesCount: number;
  lessonsCount: number;
  lastRunAt: string | null;
}

export interface CompanyOsAgentSummary {
  id: string;
  slug: string;
  name: string;
  role: string;
  department: string;
  tier: "director" | "manager" | "specialist";
  provider: string;
  model: string;
  system_prompt: string;
  responsibilities: string;
  status: "active" | "paused" | "busy";
  max_daily_runs: number;
  efficiency_target_pct: number;
  behaviorRules: string[];
  goldenExamples: string[];
  antiPatterns: string[];
  allowedConnectors: string[];
  eventSubscriptions: string[];
  scorecard: CompanyOsBotScorecard;
}

export interface CompanyOsMemoryEntry {
  id: string;
  scope: string;
  category: "fact" | "rule" | "decision" | "learning" | "metric" | "voice";
  key: string;
  content: string;
  confidence: number;
  status: string;
  expires_at: string | null;
  pinned: number;
  updated_at: string;
}

export interface CompanyOsMilestone {
  id: string;
  title: string;
  description: string;
  metric_name: string;
  target_value: number;
  current_value: number;
  unit: string;
  start_date: string;
  target_date: string;
  owner_agent_id: string | null;
  status: "on_track" | "at_risk" | "off_track" | "achieved" | "cancelled";
  last_checkin_note: string | null;
  progressPct: number;
}

export interface CompanyOsApproval {
  id: string;
  task_id: string | null;
  requested_by_agent_id: string | null;
  title: string;
  summary: string;
  impact: string;
  status: "pending" | "approved" | "rejected";
  ceo_note: string | null;
  created_at: string;
}

export interface CompanyOsGuardrail {
  id: string;
  action_pattern: string;
  policy: "auto" | "draft_only" | "require_ceo" | "forbidden";
  reason: string;
}

export interface CompanyOsDebate {
  id: string;
  topic: string;
  question: string;
  status: string;
  current_round: number;
  max_rounds: number;
  decision_summary: string | null;
  dissenting_notes: string | null;
  created_at: string;
  entries: Array<{
    id: string;
    round: number;
    agent_slug: string;
    stance: string;
    content: string;
    confidence: number;
    created_at: string;
  }>;
}

export type CompanyOsAggressionLevel = "conservative" | "calibrated" | "aggressive";

export interface CompanyOsCulture {
  operatingModel: string;
  aggressionLevel: CompanyOsAggressionLevel;
  currentBottleneck: string;
  pivotMandate: string;
  principles: string[];
  evidenceStandard: string;
  killCriteriaDefault: string;
  barRaiserSlug: string;
  barRaiserProtocol: string[];
}

export interface CompanyOsOverview {
  company: {
    id: string;
    slug: string;
    name: string;
    workspace_path: string;
    mission: string;
    briefing_hour: string;
    timezone: string;
    status: "active" | "paused";
    kpis: string[];
    guardrailsList: string[];
  };
  culture?: CompanyOsCulture;
  barRaiserStats?: {
    active: boolean;
    agentSlug: string;
    agentName: string | null;
    provider: string | null;
    model: string | null;
    critiquesCount: number;
    revisionsTriggered: number;
  };
  health: CompanyOsPortfolioItem["health"];
  connectors: Record<string, { configured: boolean }>;
  agents: CompanyOsAgentSummary[];
  milestones: CompanyOsMilestone[];
  tasks: Array<{
    id: string;
    title: string;
    description: string;
    owner_agent_id: string | null;
    priority: string;
    status: string;
    revision_count: number;
    max_revisions: number;
    due_at: string | null;
    updated_at: string;
  }>;
  pendingApprovals: CompanyOsApproval[];
  guardrails: CompanyOsGuardrail[];
  playbooks: Array<{
    id: string;
    slug: string;
    title: string;
    trigger_description: string;
    owner_role: string;
    version: number;
  }>;
  routines: Array<{
    id: string;
    slug: string;
    title: string;
    trigger_type: string;
    enabled: number;
    last_run_status: string | null;
    last_run_at: string | null;
    run_count: number;
  }>;
  debates: CompanyOsDebate[];
  channels: Array<{ channel: string; messageCount: number; lastAt: string }>;
  recentChannelMessages: Array<{
    id: string;
    channel: string;
    from_agent_slug: string;
    content: string;
    created_at: string;
  }>;
  mainThreadId: string | null;
  threadBindings: Array<{
    threadId: string;
    agentSlug: string;
    isPinned: boolean;
    createdAt: string;
  }>;
}

export interface CompanyOsBotInspection {
  company: { id: string; slug: string; name: string; timezone: string };
  agent: Omit<CompanyOsAgentSummary, "scorecard">;
  scorecard: CompanyOsBotScorecard;
  botMemory: CompanyOsMemoryEntry[];
  companyPinnedRules: CompanyOsMemoryEntry[];
  playbooks: Array<{
    id: string;
    slug: string;
    title: string;
    trigger_description: string;
    version: number;
  }>;
  recentTasks: CompanyOsOverview["tasks"];
  recentRuns: Array<{
    id: string;
    trigger_type: string;
    status: string;
    summary: string | null;
    started_at: string;
  }>;
}

async function companyOsFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const url = resolvePrimaryEnvironmentHttpUrl(`/api/companyos${path}`);
  const sameOrigin =
    typeof window !== "undefined" &&
    window.desktopBridge === undefined &&
    window.location.origin.startsWith("http") &&
    new URL(url).origin === window.location.origin;

  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (!sameOrigin) {
    const bearer = await readDesktopPrimaryBearerToken();
    if (bearer) headers.set("Authorization", `Bearer ${bearer}`);
  }

  const res = await fetch(url, {
    ...init,
    headers,
    credentials: sameOrigin ? "include" : "omit",
  });
  const text = await res.text();
  const data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  if (!res.ok) {
    throw new Error(typeof data.error === "string" ? data.error : `HTTP ${res.status}`);
  }
  return data as T;
}

export const companyOsApi = {
  getPortfolio: () => companyOsFetch<CompanyOsPortfolio>("/portfolio"),

  createCompany: (input: {
    slug: string;
    name: string;
    workspacePath: string;
    mission?: string;
    briefingHour?: string;
    timezone?: string;
  }) =>
    companyOsFetch("/companies", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  getOverview: (company: string) =>
    companyOsFetch<CompanyOsOverview>(`/companies/${encodeURIComponent(company)}/overview`),

  updateCulture: (company: string, patch: Partial<CompanyOsCulture>) =>
    companyOsFetch<CompanyOsCulture>(`/companies/${encodeURIComponent(company)}/culture`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),

  inspectBot: (company: string, agent: string) =>
    companyOsFetch<CompanyOsBotInspection>(
      `/companies/${encodeURIComponent(company)}/bots/${encodeURIComponent(agent)}`,
    ),

  hireBot: (
    company: string,
    input: {
      slug: string;
      name: string;
      role: string;
      department?: string;
      tier?: "director" | "manager" | "specialist";
      provider?: string;
      model?: string;
      responsibilities?: string;
      systemPrompt?: string;
    },
  ) =>
    companyOsFetch(`/companies/${encodeURIComponent(company)}/bots`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  updateBot: (
    company: string,
    agent: string,
    patch: Partial<{
      name: string;
      role: string;
      department: string;
      provider: string;
      model: string;
      status: "active" | "paused" | "busy";
      maxDailyRuns: number;
      efficiencyTargetPct: number;
      systemPrompt: string;
      responsibilities: string;
      behaviorRules: string[];
      goldenExamples: string[];
      antiPatterns: string[];
      allowedConnectors: string[];
      eventSubscriptions: string[];
    }>,
  ) =>
    companyOsFetch(`/companies/${encodeURIComponent(company)}/bots/${encodeURIComponent(agent)}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),

  removeBot: (company: string, agent: string) =>
    companyOsFetch(`/companies/${encodeURIComponent(company)}/bots/${encodeURIComponent(agent)}`, {
      method: "DELETE",
    }),

  listMemory: (company: string, opts?: { query?: string; scope?: string; category?: string }) => {
    const qs = new URLSearchParams();
    if (opts?.query) qs.set("query", opts.query);
    if (opts?.scope) qs.set("scope", opts.scope);
    if (opts?.category) qs.set("category", opts.category);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return companyOsFetch<{ entries: CompanyOsMemoryEntry[] }>(
      `/companies/${encodeURIComponent(company)}/memory${suffix}`,
    );
  },

  upsertMemory: (
    company: string,
    input: {
      scope?: string;
      category: CompanyOsMemoryEntry["category"];
      key: string;
      content: string;
      pinned?: boolean;
    },
  ) =>
    companyOsFetch<CompanyOsMemoryEntry>(`/companies/${encodeURIComponent(company)}/memory`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  toggleMemoryPin: (company: string, memoryId: string) =>
    companyOsFetch<CompanyOsMemoryEntry>(
      `/companies/${encodeURIComponent(company)}/memory/${encodeURIComponent(memoryId)}/pin`,
      { method: "PATCH" },
    ),

  archiveMemory: (company: string, memoryId: string) =>
    companyOsFetch(
      `/companies/${encodeURIComponent(company)}/memory/${encodeURIComponent(memoryId)}`,
      {
        method: "DELETE",
      },
    ),

  pruneMemory: (company: string) =>
    companyOsFetch<{ archived: number }>(`/companies/${encodeURIComponent(company)}/memory/prune`, {
      method: "POST",
    }),

  createMilestone: (
    company: string,
    input: {
      title: string;
      description?: string;
      targetValue: number;
      currentValue?: number;
      unit?: string;
      targetDate: string;
      ownerAgent?: string | null;
    },
  ) =>
    companyOsFetch(`/companies/${encodeURIComponent(company)}/milestones`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  checkinMilestone: (milestoneId: string, input: { currentValue: number; note?: string }) =>
    companyOsFetch(`/milestones/${encodeURIComponent(milestoneId)}/checkin`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  decideApproval: (approvalId: string, decision: "approved" | "rejected", ceoNote?: string) =>
    companyOsFetch(`/approvals/${encodeURIComponent(approvalId)}/decide`, {
      method: "POST",
      body: JSON.stringify({ decision, ceoNote }),
    }),

  setGuardrail: (
    company: string,
    input: { actionPattern: string; policy: CompanyOsGuardrail["policy"]; reason?: string },
  ) =>
    companyOsFetch(`/companies/${encodeURIComponent(company)}/guardrails`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  postChannel: (company: string, input: { channel: string; fromAgent: string; content: string }) =>
    companyOsFetch(`/companies/${encodeURIComponent(company)}/channels`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  startDebate: (company: string, input: { topic: string; question: string; maxRounds?: number }) =>
    companyOsFetch<CompanyOsDebate>(`/companies/${encodeURIComponent(company)}/debates`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  postDebateEntry: (
    debateId: string,
    input: { agentSlug?: string; stance?: string; content: string; round?: number },
  ) =>
    companyOsFetch(`/debates/${encodeURIComponent(debateId)}/entries`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  createTask: (
    company: string,
    input: {
      title: string;
      description?: string;
      ownerAgent?: string | null;
      milestoneId?: string | null;
      priority?: string;
    },
  ) =>
    companyOsFetch(`/companies/${encodeURIComponent(company)}/tasks`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  bindThread: (
    company: string,
    input: { threadId: string; agentSlug?: string; isMain?: boolean },
  ) =>
    companyOsFetch<{ threadId: string; companySlug: string; agentSlug: string; isPinned: boolean }>(
      `/companies/${encodeURIComponent(company)}/threads`,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    ),

  unbindThread: (company: string, threadId: string) =>
    companyOsFetch<{ ok: boolean; threadId: string }>(
      `/companies/${encodeURIComponent(company)}/threads/${encodeURIComponent(threadId)}`,
      { method: "DELETE" },
    ),
};
