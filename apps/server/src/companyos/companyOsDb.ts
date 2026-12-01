// @effect-diagnostics nodeBuiltinImport:off globalDate:off
import * as NodeCrypto from "node:crypto";
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import * as NodeSqlite from "node:sqlite";

const { randomUUID } = NodeCrypto;
const { existsSync, mkdirSync, readFileSync } = NodeFS;
const { homedir } = NodeOS;
const { join } = NodePath;
const { DatabaseSync } = NodeSqlite;
type DatabaseSync = NodeSqlite.DatabaseSync;
type SQLInputValue = NodeSqlite.SQLInputValue;

export type CompanyOsAgentTier = "director" | "manager" | "specialist";
export type CompanyOsAgentStatus = "active" | "paused" | "busy";
export type CompanyOsMemoryCategory =
  | "fact"
  | "rule"
  | "decision"
  | "learning"
  | "metric"
  | "voice";
export type CompanyOsGuardrailPolicy = "auto" | "draft_only" | "require_ceo" | "forbidden";
export type CompanyOsMilestoneStatus =
  | "on_track"
  | "at_risk"
  | "off_track"
  | "achieved"
  | "cancelled";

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

export interface CompanyOsCompanyRow {
  id: string;
  slug: string;
  name: string;
  t3_project_id: string | null;
  workspace_path: string;
  mission: string;
  kpis_json: string;
  guardrails_json: string;
  culture_json?: string;
  briefing_hour: string;
  timezone: string;
  status: "active" | "paused";
  created_at: string;
  updated_at: string;
}

export interface CompanyOsAgentRow {
  id: string;
  company_id: string;
  slug: string;
  name: string;
  role: string;
  department: string;
  tier: CompanyOsAgentTier;
  reports_to_agent_id: string | null;
  provider: string;
  model: string;
  model_options_json: string;
  system_prompt: string;
  responsibilities: string;
  behavior_rules_json: string;
  golden_examples_json: string;
  anti_patterns_json: string;
  efficiency_target_pct: number;
  event_subscriptions_json: string;
  allowed_connectors_json: string;
  session_strategy: "fresh_per_task" | "persistent_thread";
  t3_thread_id: string | null;
  status: CompanyOsAgentStatus;
  max_daily_runs: number;
  runs_today: number;
  runs_today_date: string | null;
  last_run_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CompanyOsBotScorecard {
  agentId: string;
  agentSlug: string;
  agentName: string;
  tier: CompanyOsAgentTier;
  model: string;
  status: CompanyOsAgentStatus;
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

export interface CompanyOsMemoryRow {
  id: string;
  company_id: string;
  scope: string;
  category: CompanyOsMemoryCategory;
  key: string;
  content: string;
  confidence: number;
  status: "active" | "superseded" | "archived";
  expires_at: string | null;
  pinned: number;
  source_agent_id: string | null;
  created_at: string;
  updated_at: string;
}

interface MilestoneRow {
  id: string;
  company_id: string;
  parent_milestone_id: string | null;
  title: string;
  description: string;
  metric_name: string;
  target_value: number;
  current_value: number;
  unit: string;
  start_date: string;
  target_date: string;
  owner_agent_id: string | null;
  status: CompanyOsMilestoneStatus;
  last_checkin_note: string | null;
  created_at: string;
  updated_at: string;
}

interface ApprovalRow {
  id: string;
  company_id: string;
  task_id: string | null;
  requested_by_agent_id: string | null;
  title: string;
  summary: string;
  impact: string;
  action_payload_json: string;
  status: "pending" | "approved" | "rejected";
  ceo_note: string | null;
  created_at: string;
  decided_at: string | null;
}

interface TaskRow {
  id: string;
  company_id: string;
  parent_task_id: string | null;
  milestone_id: string | null;
  title: string;
  description: string;
  owner_agent_id: string | null;
  created_by: string;
  priority: string;
  status: string;
  due_at: string | null;
  deliverable: string | null;
  review_notes: string | null;
  evidence_refs_json: string;
  confidence: number | null;
  revision_count: number;
  max_revisions: number;
  created_at: string;
  updated_at: string;
}

interface DebateRow {
  id: string;
  company_id: string;
  milestone_id: string | null;
  topic: string;
  question: string;
  status: string;
  max_rounds: number;
  current_round: number;
  moderator_agent_id: string | null;
  decision_summary: string | null;
  dissenting_notes: string | null;
  created_at: string;
  closed_at: string | null;
}

interface DebateEntryRow {
  id: string;
  debate_id: string;
  round: number;
  agent_id: string | null;
  agent_slug: string;
  stance: string;
  content: string;
  evidence_refs_json: string;
  confidence: number;
  created_at: string;
}

interface GuardrailRow {
  id: string;
  company_id: string;
  action_pattern: string;
  policy: CompanyOsGuardrailPolicy;
  reason: string;
  created_at: string;
  updated_at: string;
}

interface PlaybookRow {
  id: string;
  company_id: string;
  slug: string;
  title: string;
  trigger_description: string;
  owner_role: string;
  steps_markdown: string;
  checklist_json: string;
  tools_required_json: string;
  version: number;
  updated_at: string;
}

interface RoutineRow {
  id: string;
  company_id: string;
  slug: string;
  title: string;
  agent_id: string | null;
  playbook_slug: string | null;
  trigger_type: string;
  trigger_config_json: string;
  expected_cadence_hours: number | null;
  enabled: number;
  last_run_at: string | null;
  last_run_status: string | null;
  last_run_summary: string | null;
  run_count: number;
  created_at: string;
  updated_at: string;
}

interface ChannelMessageRow {
  id: string;
  company_id: string;
  channel: string;
  from_agent_slug: string;
  mentions_json: string;
  content: string;
  milestone_id: string | null;
  task_id: string | null;
  created_at: string;
}

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,62}$/;

function assertSafeSlug(value: string, label = "slug"): string {
  const normalized = value.trim().toLowerCase();
  if (!SLUG_RE.test(normalized)) {
    throw new Error(`Invalid ${label} "${value}". Use lowercase letters, digits, and hyphens.`);
  }
  return normalized;
}

function nowIso(): string {
  return new Date().toISOString();
}

function todayYmd(timeZone = "UTC"): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function ymdBoundaryMs(ymd: string, endOfDay: boolean): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return Number.NaN;
  return Date.UTC(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    endOfDay ? 23 : 0,
    endOfDay ? 59 : 0,
    endOfDay ? 59 : 0,
    endOfDay ? 999 : 0,
  );
}

function computeMilestoneStatus(
  current: number,
  target: number,
  startDate: string,
  targetDate: string,
): CompanyOsMilestoneStatus {
  if (target > 0 && current >= target) return "achieved";
  const now = Date.now();
  const start = ymdBoundaryMs(startDate, false);
  const end = ymdBoundaryMs(targetDate, true);
  if (!Number.isFinite(end)) return "on_track";
  if (now > end) return "off_track";
  if (!Number.isFinite(start) || end <= start) return "on_track";
  const timePct = Math.min(1, Math.max(0, (now - start) / (end - start)));
  const progressPct = target > 0 ? Math.min(1, Math.max(0, current / target)) : 0;
  if (timePct - progressPct > 0.25) return "off_track";
  if (timePct - progressPct > 0.12) return "at_risk";
  return "on_track";
}

function getCompanyOsHome(): string {
  return process.env.COMPANYOS_HOME?.trim() || join(homedir(), ".companyos");
}

function ensureColumn(db: DatabaseSync, table: string, column: string, defSql: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${defSql};`);
  }
}

function ensureBaseSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS companies (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      t3_project_id TEXT,
      workspace_path TEXT NOT NULL,
      mission TEXT NOT NULL DEFAULT '',
      kpis_json TEXT NOT NULL DEFAULT '[]',
      guardrails_json TEXT NOT NULL DEFAULT '[]',
      briefing_hour TEXT NOT NULL DEFAULT '19:00',
      timezone TEXT NOT NULL DEFAULT 'America/Guayaquil',
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','paused')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      slug TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      department TEXT NOT NULL DEFAULT 'general',
      tier TEXT NOT NULL CHECK(tier IN ('director','manager','specialist')),
      reports_to_agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
      provider TEXT NOT NULL DEFAULT 'antigravity',
      model TEXT NOT NULL DEFAULT 'gemini-4-neon',
      model_options_json TEXT NOT NULL DEFAULT '{}',
      system_prompt TEXT NOT NULL DEFAULT '',
      responsibilities TEXT NOT NULL DEFAULT '',
      behavior_rules_json TEXT NOT NULL DEFAULT '[]',
      golden_examples_json TEXT NOT NULL DEFAULT '[]',
      anti_patterns_json TEXT NOT NULL DEFAULT '[]',
      efficiency_target_pct INTEGER NOT NULL DEFAULT 85,
      event_subscriptions_json TEXT NOT NULL DEFAULT '[]',
      allowed_connectors_json TEXT NOT NULL DEFAULT '[]',
      session_strategy TEXT NOT NULL DEFAULT 'fresh_per_task' CHECK(session_strategy IN ('fresh_per_task','persistent_thread')),
      t3_thread_id TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','paused','busy')),
      max_daily_runs INTEGER NOT NULL DEFAULT 25,
      runs_today INTEGER NOT NULL DEFAULT 0,
      runs_today_date TEXT,
      last_run_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(company_id, slug)
    );

    CREATE TABLE IF NOT EXISTS milestones (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      parent_milestone_id TEXT REFERENCES milestones(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      metric_name TEXT NOT NULL DEFAULT 'progress',
      target_value REAL NOT NULL DEFAULT 100,
      current_value REAL NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT '%',
      start_date TEXT NOT NULL,
      target_date TEXT NOT NULL,
      owner_agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'on_track',
      last_checkin_note TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      parent_task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
      milestone_id TEXT REFERENCES milestones(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      owner_agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
      created_by TEXT NOT NULL DEFAULT 'ceo',
      priority TEXT NOT NULL DEFAULT 'p2',
      status TEXT NOT NULL DEFAULT 'backlog',
      due_at TEXT,
      deliverable TEXT,
      review_notes TEXT,
      evidence_refs_json TEXT NOT NULL DEFAULT '[]',
      confidence REAL,
      revision_count INTEGER NOT NULL DEFAULT 0,
      max_revisions INTEGER NOT NULL DEFAULT 2,
      t3_thread_id TEXT,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      source TEXT NOT NULL,
      event_type TEXT NOT NULL,
      dedupe_key TEXT,
      payload_json TEXT NOT NULL DEFAULT '{}',
      routed_to_agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      error_message TEXT,
      created_at TEXT NOT NULL,
      processed_at TEXT,
      UNIQUE(company_id, dedupe_key)
    );

    CREATE TABLE IF NOT EXISTS memory (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      scope TEXT NOT NULL DEFAULT 'company',
      category TEXT NOT NULL DEFAULT 'fact',
      key TEXT NOT NULL,
      content TEXT NOT NULL,
      confidence REAL NOT NULL DEFAULT 1.0,
      status TEXT NOT NULL DEFAULT 'active',
      expires_at TEXT,
      pinned INTEGER NOT NULL DEFAULT 0,
      source_agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(company_id, scope, key)
    );

    CREATE TABLE IF NOT EXISTS playbooks (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      slug TEXT NOT NULL,
      title TEXT NOT NULL,
      trigger_description TEXT NOT NULL DEFAULT '',
      owner_role TEXT NOT NULL DEFAULT '',
      steps_markdown TEXT NOT NULL,
      checklist_json TEXT NOT NULL DEFAULT '[]',
      tools_required_json TEXT NOT NULL DEFAULT '[]',
      inputs_json TEXT NOT NULL DEFAULT '[]',
      guardrails_json TEXT NOT NULL DEFAULT '[]',
      success_criteria_json TEXT NOT NULL DEFAULT '[]',
      source_recording_path TEXT,
      version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(company_id, slug)
    );

    CREATE TABLE IF NOT EXISTS routines (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      slug TEXT NOT NULL,
      title TEXT NOT NULL,
      agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
      playbook_slug TEXT,
      trigger_type TEXT NOT NULL,
      trigger_config_json TEXT NOT NULL DEFAULT '{}',
      expected_cadence_hours INTEGER,
      t3_scheduled_task_id TEXT,
      webhook_url TEXT,
      requires_ceo_approval INTEGER NOT NULL DEFAULT 0,
      enabled INTEGER NOT NULL DEFAULT 1,
      last_run_at TEXT,
      last_run_status TEXT,
      last_run_summary TEXT,
      run_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(company_id, slug)
    );

    CREATE TABLE IF NOT EXISTS guardrails (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      action_pattern TEXT NOT NULL,
      policy TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(company_id, action_pattern)
    );

    CREATE TABLE IF NOT EXISTS audit_log (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
      action TEXT NOT NULL,
      target TEXT NOT NULL DEFAULT '',
      decision TEXT NOT NULL DEFAULT 'executed',
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pipelines (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      goal TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      current_step_index INTEGER NOT NULL DEFAULT 0,
      created_by TEXT NOT NULL DEFAULT 'director',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pipeline_steps (
      id TEXT PRIMARY KEY,
      pipeline_id TEXT NOT NULL REFERENCES pipelines(id) ON DELETE CASCADE,
      step_index INTEGER NOT NULL,
      title TEXT NOT NULL,
      agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
      playbook_slug TEXT,
      task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
      requires_ceo_approval INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      input_notes TEXT NOT NULL DEFAULT '',
      output_summary TEXT,
      updated_at TEXT NOT NULL,
      UNIQUE(pipeline_id, step_index)
    );

    CREATE TABLE IF NOT EXISTS approvals (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
      requested_by_agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      impact TEXT NOT NULL DEFAULT 'medium',
      action_payload_json TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'pending',
      ceo_note TEXT,
      created_at TEXT NOT NULL,
      decided_at TEXT
    );

    CREATE TABLE IF NOT EXISTS runs (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
      task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
      event_id TEXT REFERENCES events(id) ON DELETE SET NULL,
      t3_thread_id TEXT,
      provider TEXT NOT NULL,
      model TEXT NOT NULL,
      trigger_type TEXT NOT NULL,
      status TEXT NOT NULL,
      summary TEXT,
      error_message TEXT,
      started_at TEXT NOT NULL,
      finished_at TEXT
    );

    CREATE TABLE IF NOT EXISTS debates (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      milestone_id TEXT REFERENCES milestones(id) ON DELETE SET NULL,
      topic TEXT NOT NULL,
      question TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      max_rounds INTEGER NOT NULL DEFAULT 2,
      current_round INTEGER NOT NULL DEFAULT 1,
      moderator_agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
      decision_summary TEXT,
      dissenting_notes TEXT,
      created_at TEXT NOT NULL,
      closed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS debate_entries (
      id TEXT PRIMARY KEY,
      debate_id TEXT NOT NULL REFERENCES debates(id) ON DELETE CASCADE,
      round INTEGER NOT NULL DEFAULT 1,
      agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
      agent_slug TEXT NOT NULL,
      stance TEXT NOT NULL,
      content TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL DEFAULT '[]',
      confidence REAL NOT NULL DEFAULT 0.7,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS channel_messages (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      channel TEXT NOT NULL,
      from_agent_slug TEXT NOT NULL,
      mentions_json TEXT NOT NULL DEFAULT '[]',
      content TEXT NOT NULL,
      milestone_id TEXT REFERENCES milestones(id) ON DELETE SET NULL,
      task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bot_threads (
      thread_id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      agent_slug TEXT NOT NULL,
      is_pinned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_bot_threads_company ON bot_threads(company_id, agent_slug);
  `);

  ensureColumn(db, "companies", "culture_json", "TEXT NOT NULL DEFAULT '{}'");
  ensureColumn(db, "agents", "behavior_rules_json", "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, "agents", "golden_examples_json", "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, "agents", "anti_patterns_json", "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, "agents", "efficiency_target_pct", "INTEGER NOT NULL DEFAULT 85");

  const ftsRow = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'memory_fts'")
    .get() as { sql?: string } | undefined;
  if (!ftsRow?.sql || !ftsRow.sql.includes("content='memory'")) {
    db.exec(`
      DROP TRIGGER IF EXISTS memory_ai;
      DROP TRIGGER IF EXISTS memory_ad;
      DROP TRIGGER IF EXISTS memory_au;
      DROP TABLE IF EXISTS memory_fts;
      CREATE VIRTUAL TABLE memory_fts USING fts5(key, content, content='memory', content_rowid='rowid');
      CREATE TRIGGER memory_ai AFTER INSERT ON memory BEGIN
        INSERT INTO memory_fts(rowid, key, content) VALUES (new.rowid, new.key, new.content);
      END;
      CREATE TRIGGER memory_ad AFTER DELETE ON memory BEGIN
        INSERT INTO memory_fts(memory_fts, rowid, key, content) VALUES ('delete', old.rowid, old.key, old.content);
      END;
      CREATE TRIGGER memory_au AFTER UPDATE ON memory BEGIN
        INSERT INTO memory_fts(memory_fts, rowid, key, content) VALUES ('delete', old.rowid, old.key, old.content);
        INSERT INTO memory_fts(rowid, key, content) VALUES (new.rowid, new.key, new.content);
      END;
      INSERT INTO memory_fts(memory_fts) VALUES('rebuild');
    `);
  }
}

function withCompanyOsDb<T>(fn: (db: DatabaseSync) => T): T {
  const home = getCompanyOsHome();
  mkdirSync(home, { recursive: true });
  const dbPath = join(home, "companyos.sqlite");
  const db = new DatabaseSync(dbPath);
  try {
    ensureBaseSchema(db);
    return fn(db);
  } finally {
    db.close();
  }
}

function getConnectorStatuses(companySlug: string): Record<string, { configured: boolean }> {
  const home = getCompanyOsHome();
  const safe = assertSafeSlug(companySlug, "company");
  const connectors = ["gmail", "calendar", "kommo", "meta_ads", "telegram"] as const;
  const out: Record<string, { configured: boolean }> = {};
  for (const name of connectors) {
    const file = name === "calendar" ? "gmail.json" : `${name}.json`;
    const p = join(home, "secrets", safe, file);
    let configured = false;
    if (existsSync(p)) {
      try {
        const parsed = JSON.parse(readFileSync(p, "utf-8"));
        configured = Boolean(parsed && typeof parsed === "object");
      } catch {
        configured = false;
      }
    }
    out[name] = { configured };
  }
  return out;
}

function resolveCompany(db: DatabaseSync, slugOrId: string): CompanyOsCompanyRow {
  const row = (db
    .prepare("SELECT * FROM companies WHERE slug = ? OR id = ? LIMIT 1")
    .get(slugOrId.toLowerCase(), slugOrId) ?? null) as CompanyOsCompanyRow | null;
  if (!row) throw new Error(`Company not found: ${slugOrId}`);
  return row;
}

function resolveAgent(db: DatabaseSync, companyId: string, slugOrId: string): CompanyOsAgentRow {
  const row = (db
    .prepare("SELECT * FROM agents WHERE company_id = ? AND (slug = ? OR id = ?) LIMIT 1")
    .get(companyId, slugOrId.toLowerCase(), slugOrId) ?? null) as CompanyOsAgentRow | null;
  if (!row) throw new Error(`Bot not found: ${slugOrId}`);
  return row;
}

function logAudit(
  db: DatabaseSync,
  companyId: string,
  agentId: string | null,
  action: string,
  target: string,
  decision: string,
  details: Record<string, unknown>,
): void {
  db.prepare(
    `INSERT INTO audit_log (id, company_id, agent_id, action, target, decision, details_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    randomUUID(),
    companyId,
    agentId,
    action,
    target,
    decision,
    JSON.stringify(details),
    nowIso(),
  );
}

function computeScorecard(
  db: DatabaseSync,
  company: CompanyOsCompanyRow,
  agent: CompanyOsAgentRow,
): CompanyOsBotScorecard {
  const today = todayYmd(company.timezone);
  const taskAgg = db
    .prepare(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done_cnt,
         SUM(CASE WHEN status NOT IN ('done','cancelled') THEN 1 ELSE 0 END) AS open_cnt,
         SUM(CASE WHEN status = 'in_review' THEN 1 ELSE 0 END) AS in_review_cnt,
         SUM(CASE WHEN status = 'done' AND revision_count = 0 THEN 1 ELSE 0 END) AS first_pass_cnt,
         AVG(CASE WHEN status = 'done' THEN revision_count END) AS avg_rev,
         AVG(CASE WHEN confidence IS NOT NULL THEN confidence END) AS avg_conf
       FROM tasks WHERE company_id = ? AND owner_agent_id = ?`,
    )
    .get(company.id, agent.id) as {
    total: number;
    done_cnt: number | null;
    open_cnt: number | null;
    in_review_cnt: number | null;
    first_pass_cnt: number | null;
    avg_rev: number | null;
    avg_conf: number | null;
  };

  const delivered = db
    .prepare(
      `SELECT evidence_refs_json FROM tasks WHERE company_id = ? AND owner_agent_id = ? AND deliverable IS NOT NULL`,
    )
    .all(company.id, agent.id) as Array<{ evidence_refs_json: string }>;
  let verifiedCount = 0;
  for (const r of delivered) {
    const refs = safeJsonParse<string[]>(r.evidence_refs_json, []);
    if (
      refs.some(
        (ref) => typeof ref === "string" && ref.trim() && ref.trim().toLowerCase() !== "unverified",
      )
    ) {
      verifiedCount++;
    }
  }

  const runAgg = db
    .prepare(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed_cnt
       FROM runs WHERE company_id = ? AND agent_id = ?`,
    )
    .get(company.id, agent.id) as { total: number; failed_cnt: number | null };

  const memAgg = db
    .prepare(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN pinned = 1 THEN 1 ELSE 0 END) AS pinned_cnt,
         SUM(CASE WHEN category = 'learning' THEN 1 ELSE 0 END) AS lessons_cnt
       FROM memory WHERE company_id = ? AND scope = ? AND status = 'active'`,
    )
    .get(company.id, `agent:${agent.slug}`) as {
    total: number;
    pinned_cnt: number | null;
    lessons_cnt: number | null;
  };

  const doneTasks = taskAgg.done_cnt ?? 0;
  const firstPassApproved = taskAgg.first_pass_cnt ?? 0;
  const runsToday = agent.runs_today_date === today ? (agent.runs_today ?? 0) : 0;

  return {
    agentId: agent.id,
    agentSlug: agent.slug,
    agentName: agent.name,
    tier: agent.tier,
    model: `${agent.provider}/${agent.model}`,
    status: agent.status,
    totalTasks: taskAgg.total ?? 0,
    doneTasks,
    openTasks: taskAgg.open_cnt ?? 0,
    inReviewTasks: taskAgg.in_review_cnt ?? 0,
    firstPassApproved,
    firstPassYieldPct: doneTasks > 0 ? Math.round((firstPassApproved / doneTasks) * 100) : null,
    efficiencyTargetPct: agent.efficiency_target_pct ?? 85,
    avgRevisions: taskAgg.avg_rev !== null ? Number(taskAgg.avg_rev.toFixed(2)) : 0,
    verifiedEvidencePct:
      delivered.length > 0 ? Math.round((verifiedCount / delivered.length) * 100) : null,
    avgConfidence: taskAgg.avg_conf !== null ? Number(taskAgg.avg_conf.toFixed(2)) : null,
    runsToday,
    maxDailyRuns: agent.max_daily_runs,
    quotaExceeded: runsToday >= agent.max_daily_runs,
    totalRuns: runAgg.total ?? 0,
    failedRuns: runAgg.failed_cnt ?? 0,
    memoryCount: memAgg.total ?? 0,
    pinnedRulesCount: memAgg.pinned_cnt ?? 0,
    lessonsCount: memAgg.lessons_cnt ?? 0,
    lastRunAt: agent.last_run_at,
  };
}

function listDynamicMilestones(db: DatabaseSync, companyId: string) {
  const rows = db
    .prepare(
      "SELECT * FROM milestones WHERE company_id = ? AND status != 'cancelled' ORDER BY target_date ASC",
    )
    .all(companyId) as unknown as MilestoneRow[];
  return rows.map((m) => {
    const status =
      m.status === "achieved" || m.status === "cancelled"
        ? m.status
        : computeMilestoneStatus(m.current_value, m.target_value, m.start_date, m.target_date);
    const rawPct = m.target_value > 0 ? Math.round((m.current_value / m.target_value) * 100) : 0;
    return {
      ...m,
      status,
      progressPct: Math.max(0, Math.min(100, rawPct)),
    };
  });
}

function computeHealth(db: DatabaseSync, company: CompanyOsCompanyRow) {
  const nowMs = Date.now();
  const nowStr = nowIso();
  const staleIso = new Date(nowMs - 24 * 3600_000).toISOString();
  const issues: Array<{ severity: "critical" | "warning"; code: string; detail: string }> = [];

  const routines = db
    .prepare("SELECT * FROM routines WHERE company_id = ? AND enabled = 1")
    .all(company.id) as unknown as RoutineRow[];
  for (const r of routines) {
    if (r.last_run_status === "failed") {
      issues.push({
        severity: "critical",
        code: "ROUTINE_FAILED",
        detail: `Rutina "${r.title}" falló en su última ejecución.`,
      });
    }
  }

  const overdue = db
    .prepare(
      `SELECT title, due_at FROM tasks WHERE company_id = ? AND status NOT IN ('done','cancelled') AND due_at IS NOT NULL AND due_at < ?`,
    )
    .all(company.id, nowStr) as Array<{ title: string; due_at: string }>;
  for (const t of overdue) {
    issues.push({
      severity: "critical",
      code: "TASK_OVERDUE",
      detail: `Tarea "${t.title}" venció (${t.due_at}).`,
    });
  }

  const milestones = listDynamicMilestones(db, company.id);
  for (const m of milestones) {
    if (m.status === "off_track") {
      issues.push({
        severity: "critical",
        code: "MILESTONE_OFF_TRACK",
        detail: `Milestone "${m.title}" OFF TRACK (${m.current_value}/${m.target_value} ${m.unit}, vence ${m.target_date}).`,
      });
    } else if (m.status === "at_risk") {
      issues.push({
        severity: "warning",
        code: "MILESTONE_AT_RISK",
        detail: `Milestone "${m.title}" EN RIESGO (${m.current_value}/${m.target_value} ${m.unit}).`,
      });
    }
  }

  const staleApprovals = db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM approvals WHERE company_id = ? AND status = 'pending' AND created_at < ?",
    )
    .get(company.id, staleIso) as { cnt: number };
  if (staleApprovals.cnt > 0) {
    issues.push({
      severity: "warning",
      code: "CEO_APPROVAL_WAITING",
      detail: `${staleApprovals.cnt} aprobación(es) CEO llevan >24h esperando.`,
    });
  }

  const agents = db
    .prepare("SELECT * FROM agents WHERE company_id = ? AND status = 'active'")
    .all(company.id) as unknown as CompanyOsAgentRow[];
  for (const a of agents) {
    const sc = computeScorecard(db, company, a);
    if (
      sc.doneTasks >= 3 &&
      sc.firstPassYieldPct !== null &&
      sc.firstPassYieldPct < sc.efficiencyTargetPct
    ) {
      issues.push({
        severity: "warning",
        code: "BOT_LOW_EFFICIENCY",
        detail: `Bot "${sc.agentSlug}" First-Pass Yield ${sc.firstPassYieldPct}% (meta ${sc.efficiencyTargetPct}%).`,
      });
    }
    if (sc.quotaExceeded) {
      issues.push({
        severity: "warning",
        code: "BOT_QUOTA_EXCEEDED",
        detail: `Bot "${sc.agentSlug}" alcanzó cuota diaria (${sc.runsToday}/${sc.maxDailyRuns}).`,
      });
    }
  }

  const hasCritical = issues.some((i) => i.severity === "critical");
  const status: "healthy" | "degraded" | "critical" = hasCritical
    ? "critical"
    : issues.length > 0
      ? "degraded"
      : "healthy";
  return { status, issueCount: issues.length, issues, checkedAt: nowStr };
}

export function getPortfolio() {
  return withCompanyOsDb((db) => {
    const companies = db
      .prepare("SELECT * FROM companies ORDER BY created_at ASC")
      .all() as unknown as CompanyOsCompanyRow[];

    const items = companies.map((c) => {
      const agents = db
        .prepare(
          "SELECT * FROM agents WHERE company_id = ? ORDER BY CASE tier WHEN 'director' THEN 0 WHEN 'manager' THEN 1 ELSE 2 END, name ASC",
        )
        .all(c.id) as unknown as CompanyOsAgentRow[];
      const taskAgg = db
        .prepare(
          `SELECT
             SUM(CASE WHEN status NOT IN ('done','cancelled') THEN 1 ELSE 0 END) AS open_cnt,
             SUM(CASE WHEN status = 'in_review' THEN 1 ELSE 0 END) AS in_review_cnt,
             SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done_cnt
           FROM tasks WHERE company_id = ?`,
        )
        .get(c.id) as {
        open_cnt: number | null;
        in_review_cnt: number | null;
        done_cnt: number | null;
      };
      const approvalsCnt = (
        db
          .prepare(
            "SELECT COUNT(*) AS cnt FROM approvals WHERE company_id = ? AND status = 'pending'",
          )
          .get(c.id) as { cnt: number }
      ).cnt;
      const openDebates = db
        .prepare(
          `SELECT id, topic, current_round AS currentRound, max_rounds AS maxRounds
           FROM debates WHERE company_id = ? AND status = 'open'
           ORDER BY created_at DESC LIMIT 5`,
        )
        .all(c.id) as Array<{
        id: string;
        topic: string;
        currentRound: number;
        maxRounds: number;
      }>;
      const latestDebate =
        (db
          .prepare(
            `SELECT id, topic, status, current_round AS currentRound, max_rounds AS maxRounds,
                    COALESCE(closed_at, created_at) AS updatedAt
             FROM debates WHERE company_id = ?
             ORDER BY created_at DESC LIMIT 1`,
          )
          .get(c.id) as
          | {
              id: string;
              topic: string;
              status: string;
              currentRound: number;
              maxRounds: number;
              updatedAt: string;
            }
          | undefined) ?? null;
      const health = computeHealth(db, c);
      return {
        company: c,
        health,
        counts: {
          agents: agents.length,
          activeAgents: agents.filter((a) => a.status === "active").length,
          openTasks: taskAgg.open_cnt ?? 0,
          inReviewTasks: taskAgg.in_review_cnt ?? 0,
          doneTasks: taskAgg.done_cnt ?? 0,
          pendingApprovals: approvalsCnt,
        },
        activeDebates: openDebates,
        latestDebate,
        connectors: getConnectorStatuses(c.slug),
      };
    });

    const boundThreadRows = db
      .prepare("SELECT DISTINCT thread_id FROM bot_threads")
      .all() as unknown as Array<{ thread_id: string }>;

    return {
      totalCompanies: items.length,
      totalActiveBots: items.reduce((s, x) => s + x.counts.activeAgents, 0),
      totalOpenTasks: items.reduce((s, x) => s + x.counts.openTasks, 0),
      totalPendingApprovals: items.reduce((s, x) => s + x.counts.pendingApprovals, 0),
      boundThreadIds: boundThreadRows.map((row) => row.thread_id),
      companies: items,
    };
  });
}

export function createCompany(input: {
  slug: string;
  name: string;
  workspacePath: string;
  mission?: string;
  briefingHour?: string;
  timezone?: string;
  hireDirector?: boolean;
}) {
  return withCompanyOsDb((db) => {
    const slug = assertSafeSlug(input.slug, "company");
    const id = randomUUID();
    const now = nowIso();
    const tz = input.timezone?.trim() || "America/Guayaquil";

    db.prepare(
      `INSERT INTO companies (id, slug, name, workspace_path, mission, kpis_json, guardrails_json, briefing_hour, timezone, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, '[]', '[]', ?, ?, 'active', ?, ?)`,
    ).run(
      id,
      slug,
      input.name.trim(),
      input.workspacePath.trim(),
      input.mission ?? "",
      input.briefingHour ?? "19:00",
      tz,
      now,
      now,
    );

    if (input.hireDirector !== false) {
      db.prepare(
        `INSERT INTO agents (
          id, company_id, slug, name, role, department, tier, provider, model,
          model_options_json, system_prompt, responsibilities, behavior_rules_json,
          golden_examples_json, anti_patterns_json, efficiency_target_pct,
          event_subscriptions_json, allowed_connectors_json, session_strategy,
          status, max_daily_runs, runs_today, runs_today_date, created_at, updated_at
        ) VALUES (?, ?, 'gerente-general', ?, 'Director General y Orquestador', 'direccion', 'director', 'claudeAgent', 'claude-opus-5-5',
          '{"effort":"high"}', ?, ?, '[]', '[]', '[]', 85, '["schedule.daily_briefing","task.submitted_for_review","ceo.*"]', '[]', 'persistent_thread',
          'active', 20, 0, ?, ?, ?)`,
      ).run(
        randomUUID(),
        id,
        `Gerente General ${input.name.trim()}`,
        "Dirige al equipo con métricas verificables y reporta decisiones claras al CEO.",
        "Orquestar especialistas, auditar entregables y empujar milestones.",
        todayYmd(tz),
        now,
        now,
      );
    }

    return resolveCompany(db, id);
  });
}

export function getCompanyOverview(companySlugOrId: string) {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    const agents = db
      .prepare(
        "SELECT * FROM agents WHERE company_id = ? ORDER BY CASE tier WHEN 'director' THEN 0 WHEN 'manager' THEN 1 ELSE 2 END, name ASC",
      )
      .all(company.id) as unknown as CompanyOsAgentRow[];
    const scorecards = agents.map((a) => computeScorecard(db, company, a));
    const milestones = listDynamicMilestones(db, company.id);
    const tasks = db
      .prepare(
        `SELECT * FROM tasks WHERE company_id = ?
         ORDER BY CASE priority WHEN 'p0' THEN 0 WHEN 'p1' THEN 1 WHEN 'p2' THEN 2 ELSE 3 END, updated_at DESC LIMIT 60`,
      )
      .all(company.id) as unknown as TaskRow[];
    const pendingApprovals = db
      .prepare(
        "SELECT * FROM approvals WHERE company_id = ? AND status = 'pending' ORDER BY created_at DESC",
      )
      .all(company.id) as unknown as ApprovalRow[];
    const guardrails = db
      .prepare("SELECT * FROM guardrails WHERE company_id = ? ORDER BY action_pattern ASC")
      .all(company.id) as unknown as GuardrailRow[];
    const playbooks = db
      .prepare("SELECT * FROM playbooks WHERE company_id = ? ORDER BY title ASC")
      .all(company.id) as unknown as PlaybookRow[];
    const routines = db
      .prepare("SELECT * FROM routines WHERE company_id = ? ORDER BY enabled DESC, title ASC")
      .all(company.id) as unknown as RoutineRow[];
    const debatesRaw = db
      .prepare("SELECT * FROM debates WHERE company_id = ? ORDER BY created_at DESC LIMIT 12")
      .all(company.id) as unknown as DebateRow[];
    const debates = debatesRaw.map((d) => ({
      ...d,
      entries: db
        .prepare(
          "SELECT * FROM debate_entries WHERE debate_id = ? ORDER BY round ASC, created_at ASC",
        )
        .all(d.id) as unknown as DebateEntryRow[],
    }));
    const channels = db
      .prepare(
        `SELECT channel, COUNT(*) AS messageCount, MAX(created_at) AS lastAt
         FROM channel_messages WHERE company_id = ? GROUP BY channel ORDER BY lastAt DESC`,
      )
      .all(company.id) as Array<{ channel: string; messageCount: number; lastAt: string }>;
    const recentChannelMessages = db
      .prepare(
        `SELECT * FROM (
           SELECT * FROM channel_messages WHERE company_id = ? ORDER BY created_at DESC LIMIT 40
         ) ORDER BY created_at ASC`,
      )
      .all(company.id) as unknown as ChannelMessageRow[];
    const threadBindings = db
      .prepare(
        `SELECT thread_id AS threadId, agent_slug AS agentSlug, is_pinned AS isPinned, created_at AS createdAt
         FROM bot_threads WHERE company_id = ? ORDER BY created_at DESC`,
      )
      .all(company.id) as Array<{
      threadId: string;
      agentSlug: string;
      isPinned: number;
      createdAt: string;
    }>;
    const mainThreadBinding =
      threadBindings.find((b) => b.agentSlug === "__main__" && b.isPinned === 1) ??
      threadBindings.find((b) => b.agentSlug === "__main__") ??
      null;
    const health = computeHealth(db, company);
    const culture = parseCompanyCulture(company.culture_json);
    const barRaiserAgent =
      agents.find((a) => a.slug === culture.barRaiserSlug) ??
      agents.find((a) => a.slug === "bar-raiser") ??
      null;
    const barRaiserCritiquesRow = barRaiserAgent
      ? (db
          .prepare(
            `SELECT COUNT(*) AS cnt FROM debate_entries de
             JOIN debates d ON d.id = de.debate_id
             WHERE d.company_id = ? AND de.agent_slug = ?`,
          )
          .get(company.id, barRaiserAgent.slug) as { cnt: number })
      : { cnt: 0 };
    const revisionsRow = db
      .prepare("SELECT COALESCE(SUM(revision_count), 0) AS total FROM tasks WHERE company_id = ?")
      .get(company.id) as { total: number };

    return {
      company: {
        ...company,
        kpis: safeJsonParse<string[]>(company.kpis_json, []),
        guardrailsList: safeJsonParse<string[]>(company.guardrails_json, []),
      },
      culture,
      barRaiserStats: {
        active: Boolean(barRaiserAgent && barRaiserAgent.status === "active"),
        agentSlug: barRaiserAgent?.slug ?? culture.barRaiserSlug,
        agentName: barRaiserAgent?.name ?? null,
        provider: barRaiserAgent?.provider ?? null,
        model: barRaiserAgent?.model ?? null,
        critiquesCount: barRaiserCritiquesRow.cnt,
        revisionsTriggered: revisionsRow.total,
      },
      health,
      connectors: getConnectorStatuses(company.slug),
      agents: agents.map((a) => ({
        ...a,
        behaviorRules: safeJsonParse<string[]>(a.behavior_rules_json, []),
        goldenExamples: safeJsonParse<string[]>(a.golden_examples_json, []),
        antiPatterns: safeJsonParse<string[]>(a.anti_patterns_json, []),
        allowedConnectors: safeJsonParse<string[]>(a.allowed_connectors_json, []),
        eventSubscriptions: safeJsonParse<string[]>(a.event_subscriptions_json, []),
        scorecard: scorecards.find((s) => s.agentId === a.id)!,
      })),
      milestones,
      tasks,
      pendingApprovals,
      guardrails,
      playbooks,
      routines,
      debates,
      channels,
      recentChannelMessages,
      mainThreadId: mainThreadBinding?.threadId ?? null,
      threadBindings: threadBindings.map((b) => ({
        threadId: b.threadId,
        agentSlug: b.agentSlug,
        isPinned: b.isPinned === 1,
        createdAt: b.createdAt,
      })),
    };
  });
}

export function inspectBot(companySlugOrId: string, agentSlugOrId: string) {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    const agent = resolveAgent(db, company.id, agentSlugOrId);
    const scorecard = computeScorecard(db, company, agent);
    const botMemory = db
      .prepare(
        `SELECT * FROM memory WHERE company_id = ? AND scope = ? AND status = 'active'
         ORDER BY pinned DESC, updated_at DESC LIMIT 100`,
      )
      .all(company.id, `agent:${agent.slug}`) as unknown as CompanyOsMemoryRow[];
    const companyPinnedRules = db
      .prepare(
        `SELECT * FROM memory WHERE company_id = ? AND scope = 'company' AND status = 'active' AND pinned = 1
         ORDER BY updated_at DESC LIMIT 30`,
      )
      .all(company.id) as unknown as CompanyOsMemoryRow[];
    const playbooks = (
      db
        .prepare("SELECT * FROM playbooks WHERE company_id = ? ORDER BY title ASC")
        .all(company.id) as unknown as PlaybookRow[]
    ).filter((p) => p.owner_role.toLowerCase() === agent.slug || p.owner_role === "");
    const recentTasks = db
      .prepare(
        "SELECT * FROM tasks WHERE company_id = ? AND owner_agent_id = ? ORDER BY updated_at DESC LIMIT 12",
      )
      .all(company.id, agent.id) as unknown as TaskRow[];
    const recentRuns = db
      .prepare(
        "SELECT * FROM runs WHERE company_id = ? AND agent_id = ? ORDER BY started_at DESC LIMIT 12",
      )
      .all(company.id, agent.id);

    return {
      company: {
        id: company.id,
        slug: company.slug,
        name: company.name,
        timezone: company.timezone,
      },
      agent: {
        ...agent,
        behaviorRules: safeJsonParse<string[]>(agent.behavior_rules_json, []),
        goldenExamples: safeJsonParse<string[]>(agent.golden_examples_json, []),
        antiPatterns: safeJsonParse<string[]>(agent.anti_patterns_json, []),
        allowedConnectors: safeJsonParse<string[]>(agent.allowed_connectors_json, []),
        eventSubscriptions: safeJsonParse<string[]>(agent.event_subscriptions_json, []),
      },
      scorecard,
      botMemory,
      companyPinnedRules,
      playbooks,
      recentTasks,
      recentRuns,
    };
  });
}

export function hireBot(
  companySlugOrId: string,
  input: {
    slug: string;
    name: string;
    role: string;
    department?: string;
    tier?: CompanyOsAgentTier;
    provider?: string;
    model?: string;
    systemPrompt?: string;
    responsibilities?: string;
    behaviorRules?: string[];
    goldenExamples?: string[];
    antiPatterns?: string[];
    allowedConnectors?: string[];
    eventSubscriptions?: string[];
    maxDailyRuns?: number;
    efficiencyTargetPct?: number;
  },
) {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    const slug = assertSafeSlug(input.slug, "bot");
    const tier: CompanyOsAgentTier = input.tier ?? "specialist";
    const director = (db
      .prepare(
        "SELECT id FROM agents WHERE company_id = ? AND tier = 'director' ORDER BY created_at ASC LIMIT 1",
      )
      .get(company.id) ?? null) as { id: string } | null;
    const id = randomUUID();
    const now = nowIso();
    const effTarget = Math.max(10, Math.min(100, Math.round(input.efficiencyTargetPct ?? 85)));

    db.prepare(
      `INSERT INTO agents (
        id, company_id, slug, name, role, department, tier, reports_to_agent_id,
        provider, model, model_options_json, system_prompt, responsibilities,
        behavior_rules_json, golden_examples_json, anti_patterns_json, efficiency_target_pct,
        event_subscriptions_json, allowed_connectors_json, session_strategy,
        status, max_daily_runs, runs_today, runs_today_date, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '{}', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, 0, ?, ?, ?)`,
    ).run(
      id,
      company.id,
      slug,
      input.name.trim(),
      input.role.trim(),
      input.department?.trim() || "general",
      tier,
      tier === "director" ? null : (director?.id ?? null),
      input.provider?.trim() || "antigravity",
      input.model?.trim() || "gemini-4-neon",
      input.systemPrompt ?? "",
      input.responsibilities ?? "",
      JSON.stringify(input.behaviorRules ?? []),
      JSON.stringify(input.goldenExamples ?? []),
      JSON.stringify(input.antiPatterns ?? []),
      effTarget,
      JSON.stringify(input.eventSubscriptions ?? []),
      JSON.stringify(input.allowedConnectors ?? []),
      tier === "director" ? "persistent_thread" : "fresh_per_task",
      Math.max(1, Math.floor(input.maxDailyRuns ?? 25)),
      todayYmd(company.timezone),
      now,
      now,
    );

    logAudit(db, company.id, id, "org.hire_agent", slug, "executed", {
      name: input.name,
      role: input.role,
      tier,
    });
    return resolveAgent(db, company.id, id);
  });
}

export function updateBot(
  companySlugOrId: string,
  agentSlugOrId: string,
  patch: Partial<{
    name: string;
    role: string;
    department: string;
    provider: string;
    model: string;
    status: CompanyOsAgentStatus;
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
) {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    const agent = resolveAgent(db, company.id, agentSlugOrId);
    const now = nowIso();
    const effTarget =
      patch.efficiencyTargetPct !== undefined
        ? Math.max(10, Math.min(100, Math.round(patch.efficiencyTargetPct)))
        : (agent.efficiency_target_pct ?? 85);
    const maxRuns =
      patch.maxDailyRuns !== undefined
        ? Math.max(1, Math.floor(patch.maxDailyRuns))
        : agent.max_daily_runs;

    db.prepare(
      `UPDATE agents SET
        name = ?, role = ?, department = ?, provider = ?, model = ?,
        system_prompt = ?, responsibilities = ?,
        behavior_rules_json = ?, golden_examples_json = ?, anti_patterns_json = ?,
        efficiency_target_pct = ?, event_subscriptions_json = ?, allowed_connectors_json = ?,
        status = ?, max_daily_runs = ?, updated_at = ?
       WHERE id = ?`,
    ).run(
      patch.name ?? agent.name,
      patch.role ?? agent.role,
      patch.department ?? agent.department,
      patch.provider ?? agent.provider,
      patch.model ?? agent.model,
      patch.systemPrompt ?? agent.system_prompt,
      patch.responsibilities ?? agent.responsibilities,
      patch.behaviorRules !== undefined
        ? JSON.stringify(patch.behaviorRules)
        : agent.behavior_rules_json,
      patch.goldenExamples !== undefined
        ? JSON.stringify(patch.goldenExamples)
        : agent.golden_examples_json,
      patch.antiPatterns !== undefined
        ? JSON.stringify(patch.antiPatterns)
        : agent.anti_patterns_json,
      effTarget,
      patch.eventSubscriptions !== undefined
        ? JSON.stringify(patch.eventSubscriptions)
        : agent.event_subscriptions_json,
      patch.allowedConnectors !== undefined
        ? JSON.stringify(patch.allowedConnectors)
        : agent.allowed_connectors_json,
      patch.status ?? agent.status,
      maxRuns,
      now,
      agent.id,
    );

    logAudit(db, company.id, agent.id, "org.update_agent", agent.slug, "executed", {
      fields: Object.keys(patch),
    });
    return resolveAgent(db, company.id, agent.id);
  });
}

export function removeBot(companySlugOrId: string, agentSlugOrId: string) {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    const agent = resolveAgent(db, company.id, agentSlugOrId);
    db.prepare("DELETE FROM agents WHERE id = ?").run(agent.id);
    logAudit(db, company.id, null, "org.remove_agent", agent.slug, "executed", {
      name: agent.name,
    });
    return { deleted: true, slug: agent.slug };
  });
}

export function listMemories(
  companySlugOrId: string,
  opts?: {
    query?: string | undefined;
    scope?: string | undefined;
    category?: string | undefined;
    limit?: number | undefined;
  },
): CompanyOsMemoryRow[] {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    const now = nowIso();
    const limit = Math.max(1, Math.min(200, opts?.limit ?? 60));

    if (opts?.query?.trim()) {
      const tokens = opts.query
        .trim()
        .split(/\s+/)
        .map((t) => t.replace(/["*]/g, "").trim())
        .filter(Boolean);
      if (tokens.length > 0) {
        const ftsQuery = tokens.map((t) => `"${t}"*`).join(" OR ");
        try {
          const clauses = [
            "m.company_id = ?",
            "m.status = 'active' AND (m.expires_at IS NULL OR m.expires_at > ?)",
          ];
          const params: SQLInputValue[] = [ftsQuery, company.id, now];
          if (opts.scope) {
            clauses.push("m.scope = ?");
            params.push(opts.scope);
          }
          if (opts.category) {
            clauses.push("m.category = ?");
            params.push(opts.category);
          }
          params.push(limit);
          return db
            .prepare(
              `SELECT m.* FROM memory_fts f
               JOIN memory m ON m.rowid = f.rowid
               WHERE memory_fts MATCH ? AND ${clauses.join(" AND ")}
               ORDER BY m.pinned DESC, bm25(memory_fts), m.updated_at DESC LIMIT ?`,
            )
            .all(...params) as unknown as CompanyOsMemoryRow[];
        } catch {
          // Fallback to LIKE on FTS syntax error
        }
      }
    }

    const clauses = [
      "company_id = ?",
      "status = 'active' AND (expires_at IS NULL OR expires_at > ?)",
    ];
    const params: SQLInputValue[] = [company.id, now];
    if (opts?.scope) {
      clauses.push("scope = ?");
      params.push(opts.scope);
    }
    if (opts?.category) {
      clauses.push("category = ?");
      params.push(opts.category);
    }
    if (opts?.query?.trim()) {
      clauses.push("(key LIKE ? OR content LIKE ?)");
      const like = `%${opts.query.trim()}%`;
      params.push(like, like);
    }
    params.push(limit);
    return db
      .prepare(
        `SELECT * FROM memory WHERE ${clauses.join(" AND ")} ORDER BY pinned DESC, updated_at DESC LIMIT ?`,
      )
      .all(...params) as unknown as CompanyOsMemoryRow[];
  });
}

export function upsertMemory(
  companySlugOrId: string,
  input: {
    scope?: string;
    category?: CompanyOsMemoryCategory;
    key: string;
    content: string;
    pinned?: boolean;
    confidence?: number;
    expiresAt?: string | null;
  },
): CompanyOsMemoryRow {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    const scope = input.scope?.trim() || "company";
    const category: CompanyOsMemoryCategory = input.category ?? "fact";
    const key = input.key.trim();
    if (!key) throw new Error("Memory key is required.");
    const now = nowIso();
    const confidence = Math.max(
      0,
      Math.min(1, Number.isFinite(input.confidence) ? input.confidence! : 1),
    );

    const existing = (db
      .prepare("SELECT * FROM memory WHERE company_id = ? AND scope = ? AND key = ?")
      .get(company.id, scope, key) ?? null) as CompanyOsMemoryRow | null;

    if (existing) {
      db.prepare(
        `UPDATE memory SET category = ?, content = ?, confidence = ?, status = 'active',
          expires_at = ?, pinned = ?, updated_at = ? WHERE id = ?`,
      ).run(
        category,
        input.content,
        confidence,
        input.expiresAt !== undefined ? input.expiresAt : existing.expires_at,
        input.pinned !== undefined ? (input.pinned ? 1 : 0) : existing.pinned,
        now,
        existing.id,
      );
      return db
        .prepare("SELECT * FROM memory WHERE id = ?")
        .get(existing.id) as unknown as CompanyOsMemoryRow;
    }

    const id = randomUUID();
    db.prepare(
      `INSERT INTO memory (id, company_id, scope, category, key, content, confidence, status, expires_at, pinned, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)`,
    ).run(
      id,
      company.id,
      scope,
      category,
      key,
      input.content,
      confidence,
      input.expiresAt ?? null,
      input.pinned ? 1 : 0,
      now,
      now,
    );
    return db.prepare("SELECT * FROM memory WHERE id = ?").get(id) as unknown as CompanyOsMemoryRow;
  });
}

export function toggleMemoryPin(companySlugOrId: string, memoryId: string): CompanyOsMemoryRow {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    const row = (db
      .prepare("SELECT * FROM memory WHERE id = ? AND company_id = ?")
      .get(memoryId, company.id) ?? null) as CompanyOsMemoryRow | null;
    if (!row) throw new Error(`Memory not found: ${memoryId}`);
    const nextPinned = row.pinned ? 0 : 1;
    db.prepare("UPDATE memory SET pinned = ?, updated_at = ? WHERE id = ?").run(
      nextPinned,
      nowIso(),
      row.id,
    );
    return db
      .prepare("SELECT * FROM memory WHERE id = ?")
      .get(row.id) as unknown as CompanyOsMemoryRow;
  });
}

export function archiveMemory(companySlugOrId: string, memoryId: string): { archived: boolean } {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    const existing = db
      .prepare("SELECT id FROM memory WHERE id = ? AND company_id = ?")
      .get(memoryId, company.id);
    if (!existing) throw new Error(`Memory not found: ${memoryId}`);
    db.prepare("UPDATE memory SET status = 'archived', updated_at = ? WHERE id = ?").run(
      nowIso(),
      memoryId,
    );
    return { archived: true };
  });
}

export function pruneExpiredMemory(companySlugOrId: string): { archived: number } {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    const now = nowIso();
    const expired = db
      .prepare(
        `SELECT id FROM memory WHERE company_id = ? AND status = 'active' AND pinned = 0 AND expires_at IS NOT NULL AND expires_at <= ?`,
      )
      .all(company.id, now) as Array<{ id: string }>;
    const stmt = db.prepare("UPDATE memory SET status = 'archived', updated_at = ? WHERE id = ?");
    for (const row of expired) stmt.run(now, row.id);
    return { archived: expired.length };
  });
}

export function createMilestone(
  companySlugOrId: string,
  input: {
    title: string;
    description?: string | undefined;
    metricName?: string | undefined;
    targetValue: number;
    currentValue?: number | undefined;
    unit?: string | undefined;
    startDate?: string | undefined;
    targetDate: string;
    ownerAgent?: string | null | undefined;
  },
) {
  return withCompanyOsDb((db) => {
    if (!Number.isFinite(input.targetValue) || input.targetValue <= 0) {
      throw new Error("targetValue must be > 0.");
    }
    const company = resolveCompany(db, companySlugOrId);
    const owner = input.ownerAgent ? resolveAgent(db, company.id, input.ownerAgent) : null;
    const startDate = input.startDate?.trim() || todayYmd(company.timezone);
    const targetDate = input.targetDate.trim();
    const currentValue = Number.isFinite(input.currentValue) ? input.currentValue! : 0;
    const status = computeMilestoneStatus(currentValue, input.targetValue, startDate, targetDate);
    const id = randomUUID();
    const now = nowIso();
    db.prepare(
      `INSERT INTO milestones (
        id, company_id, title, description, metric_name, target_value, current_value,
        unit, start_date, target_date, owner_agent_id, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      company.id,
      input.title.trim(),
      input.description ?? "",
      input.metricName ?? "progreso",
      input.targetValue,
      currentValue,
      input.unit ?? "",
      startDate,
      targetDate,
      owner?.id ?? null,
      status,
      now,
      now,
    );
    return db.prepare("SELECT * FROM milestones WHERE id = ?").get(id);
  });
}

export function checkinMilestone(
  milestoneId: string,
  input: {
    currentValue: number;
    note?: string | undefined;
    statusOverride?: CompanyOsMilestoneStatus | undefined;
  },
) {
  return withCompanyOsDb((db) => {
    const m = (db.prepare("SELECT * FROM milestones WHERE id = ?").get(milestoneId) ??
      null) as MilestoneRow | null;
    if (!m) throw new Error(`Milestone not found: ${milestoneId}`);
    const status =
      input.statusOverride ??
      computeMilestoneStatus(input.currentValue, m.target_value, m.start_date, m.target_date);
    const now = nowIso();
    db.prepare(
      "UPDATE milestones SET current_value = ?, status = ?, last_checkin_note = ?, updated_at = ? WHERE id = ?",
    ).run(input.currentValue, status, input.note ?? m.last_checkin_note, now, m.id);
    logAudit(db, m.company_id, m.owner_agent_id, "milestone.checkin", m.title, status, {
      previous: m.current_value,
      current: input.currentValue,
      note: input.note ?? "",
    });
    return db.prepare("SELECT * FROM milestones WHERE id = ?").get(m.id);
  });
}

export function decideApproval(
  approvalId: string,
  decision: "approved" | "rejected",
  ceoNote?: string,
) {
  return withCompanyOsDb((db) => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const existing = (db.prepare("SELECT * FROM approvals WHERE id = ?").get(approvalId) ??
        null) as ApprovalRow | null;
      if (!existing) throw new Error(`Approval not found: ${approvalId}`);
      if (existing.status !== "pending") {
        throw new Error(`Approval ${approvalId} is already ${existing.status}.`);
      }
      const now = nowIso();
      db.prepare(
        "UPDATE approvals SET status = ?, ceo_note = ?, decided_at = ? WHERE id = ? AND status = 'pending'",
      ).run(decision, ceoNote ?? null, now, approvalId);

      if (existing.task_id) {
        db.prepare(
          "UPDATE tasks SET status = ?, review_notes = ?, updated_at = ? WHERE id = ?",
        ).run(
          decision === "approved" ? "assigned" : "cancelled",
          `CEO ${decision}${ceoNote ? `: ${ceoNote}` : ""}`,
          now,
          existing.task_id,
        );
        const step = (db
          .prepare("SELECT id, pipeline_id, status FROM pipeline_steps WHERE task_id = ?")
          .get(existing.task_id) ?? null) as {
          id: string;
          pipeline_id: string;
          status: string;
        } | null;
        if (step && step.status === "waiting_ceo") {
          if (decision === "approved") {
            db.prepare(
              "UPDATE pipeline_steps SET status = 'active', updated_at = ? WHERE id = ?",
            ).run(now, step.id);
          } else {
            db.prepare(
              "UPDATE pipeline_steps SET status = 'failed', output_summary = ?, updated_at = ? WHERE id = ?",
            ).run(`CEO rejected${ceoNote ? `: ${ceoNote}` : ""}`, now, step.id);
            db.prepare(
              "UPDATE pipelines SET status = 'cancelled', updated_at = ? WHERE id = ?",
            ).run(now, step.pipeline_id);
          }
        }
      }

      if (decision === "rejected" && existing.requested_by_agent_id) {
        const reqAgent = (db
          .prepare("SELECT slug FROM agents WHERE id = ?")
          .get(existing.requested_by_agent_id) ?? null) as { slug: string } | null;
        if (reqAgent) {
          const expiresAt = new Date(Date.now() + 60 * 24 * 3600_000).toISOString();
          db.prepare(
            `INSERT INTO memory (id, company_id, scope, category, key, content, confidence, status, expires_at, pinned, created_at, updated_at)
             VALUES (?, ?, ?, 'learning', ?, ?, 1.0, 'active', ?, 0, ?, ?)
             ON CONFLICT(company_id, scope, key) DO UPDATE SET content = excluded.content, status = 'active', expires_at = excluded.expires_at, updated_at = excluded.updated_at`,
          ).run(
            randomUUID(),
            existing.company_id,
            `agent:${reqAgent.slug}`,
            `lesson:ceo-rejected:${approvalId.slice(0, 8)}`,
            `CEO rechazó "${existing.title}"${ceoNote ? ` (Motivo: ${ceoNote})` : ""}.`,
            expiresAt,
            now,
            now,
          );
        }
      }

      logAudit(
        db,
        existing.company_id,
        existing.requested_by_agent_id,
        "ceo.decide_approval",
        approvalId,
        decision,
        {
          title: existing.title,
          ceoNote: ceoNote ?? "",
        },
      );
      db.exec("COMMIT");
      return db.prepare("SELECT * FROM approvals WHERE id = ?").get(approvalId);
    } catch (err) {
      try {
        db.exec("ROLLBACK");
      } catch {
        // ignore
      }
      throw err;
    }
  });
}

export function setGuardrail(
  companySlugOrId: string,
  input: {
    actionPattern: string;
    policy: CompanyOsGuardrailPolicy;
    reason?: string | undefined;
  },
) {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    const pattern = input.actionPattern.trim().toLowerCase();
    if (!pattern) throw new Error("actionPattern is required.");
    const now = nowIso();
    const existing = (db
      .prepare("SELECT id, reason FROM guardrails WHERE company_id = ? AND action_pattern = ?")
      .get(company.id, pattern) ?? null) as { id: string; reason: string } | null;
    if (existing) {
      db.prepare("UPDATE guardrails SET policy = ?, reason = ?, updated_at = ? WHERE id = ?").run(
        input.policy,
        input.reason ?? existing.reason,
        now,
        existing.id,
      );
      return db.prepare("SELECT * FROM guardrails WHERE id = ?").get(existing.id);
    }
    const id = randomUUID();
    db.prepare(
      "INSERT INTO guardrails (id, company_id, action_pattern, policy, reason, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).run(id, company.id, pattern, input.policy, input.reason ?? "", now, now);
    return db.prepare("SELECT * FROM guardrails WHERE id = ?").get(id);
  });
}

export function postChannelMessage(
  companySlugOrId: string,
  input: { channel: string; fromAgent: string; content: string; mentions?: string[] },
) {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    const ch = input.channel.trim().toLowerCase().replace(/^#/, "");
    if (!ch) throw new Error("Channel is required.");
    const id = randomUUID();
    const now = nowIso();
    db.prepare(
      `INSERT INTO channel_messages (id, company_id, channel, from_agent_slug, mentions_json, content, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      company.id,
      ch,
      input.fromAgent.trim().toLowerCase(),
      JSON.stringify(input.mentions ?? []),
      input.content,
      now,
    );
    return db.prepare("SELECT * FROM channel_messages WHERE id = ?").get(id);
  });
}

export function createTask(
  companySlugOrId: string,
  input: {
    title: string;
    description?: string | undefined;
    ownerAgent?: string | null | undefined;
    milestoneId?: string | null | undefined;
    priority?: string | undefined;
  },
) {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    const owner = input.ownerAgent ? resolveAgent(db, company.id, input.ownerAgent) : null;
    const id = randomUUID();
    const now = nowIso();
    db.prepare(
      `INSERT INTO tasks (id, company_id, milestone_id, title, description, owner_agent_id, created_by, priority, status, max_revisions, metadata_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'ceo', ?, ?, 2, '{}', ?, ?)`,
    ).run(
      id,
      company.id,
      input.milestoneId ?? null,
      input.title.trim(),
      input.description ?? "",
      owner?.id ?? null,
      input.priority ?? "p2",
      owner ? "assigned" : "backlog",
      now,
      now,
    );
    return db.prepare("SELECT * FROM tasks WHERE id = ?").get(id);
  });
}

export function bindBotThread(
  companySlugOrId: string,
  input: {
    threadId: string;
    agentSlug?: string | undefined;
    isMain?: boolean | undefined;
  },
) {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    const threadId = input.threadId.trim();
    if (!threadId) {
      throw new Error("threadId is required.");
    }
    const isMain = Boolean(input.isMain) || input.agentSlug === "__main__";
    const agentSlug = isMain ? "__main__" : input.agentSlug?.trim() || "__main__";
    if (!isMain) {
      resolveAgent(db, company.id, agentSlug);
    }
    const now = nowIso();
    if (isMain) {
      db.prepare(
        "UPDATE bot_threads SET is_pinned = 0 WHERE company_id = ? AND agent_slug = '__main__'",
      ).run(company.id);
    }
    db.prepare(
      `INSERT INTO bot_threads (thread_id, company_id, agent_slug, is_pinned, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(thread_id) DO UPDATE SET
         company_id = excluded.company_id,
         agent_slug = excluded.agent_slug,
         is_pinned = excluded.is_pinned`,
    ).run(threadId, company.id, agentSlug, isMain ? 1 : 0, now);

    return {
      threadId,
      companySlug: company.slug,
      agentSlug,
      isPinned: isMain,
    };
  });
}

export function unbindBotThread(companySlugOrId: string, threadId: string) {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    db.prepare("DELETE FROM bot_threads WHERE company_id = ? AND thread_id = ?").run(
      company.id,
      threadId,
    );
    return { ok: true, threadId };
  });
}

export function startDebate(
  companySlugOrId: string,
  input: { topic: string; question: string; maxRounds?: number | undefined },
) {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    const topic = input.topic.trim();
    const question = input.question.trim();
    if (!topic || !question) {
      throw new Error("topic and question are required.");
    }
    const maxRounds = Math.min(5, Math.max(1, Math.round(input.maxRounds ?? 4)));
    const id = randomUUID();
    const now = nowIso();
    db.prepare(
      `INSERT INTO debates (id, company_id, topic, question, status, max_rounds, current_round, created_at)
       VALUES (?, ?, ?, ?, 'open', ?, 1, ?)`,
    ).run(id, company.id, topic, question, maxRounds, now);
    return {
      id,
      company_id: company.id,
      topic,
      question,
      status: "open",
      max_rounds: maxRounds,
      current_round: 1,
      decision_summary: null,
      dissenting_notes: null,
      created_at: now,
      entries: [],
    };
  });
}

export function postDebateEntry(
  debateId: string,
  input: {
    agentSlug?: string | undefined;
    stance?: string | undefined;
    content: string;
    round?: number | undefined;
  },
) {
  return withCompanyOsDb((db) => {
    const debate = db.prepare("SELECT * FROM debates WHERE id = ?").get(debateId) as
      | DebateRow
      | undefined;
    if (!debate) {
      throw new Error(`Debate not found: ${debateId}`);
    }
    const content = input.content.trim();
    if (!content) {
      throw new Error("content is required.");
    }
    const agentSlug = (input.agentSlug?.trim() || "ceo").toLowerCase();
    const stance = input.stance?.trim() || (agentSlug === "ceo" ? "proposal" : "critique");
    const round = Math.min(
      debate.max_rounds,
      Math.max(1, Math.round(input.round ?? debate.current_round ?? 1)),
    );
    const id = randomUUID();
    const now = nowIso();
    db.prepare(
      `INSERT INTO debate_entries (id, debate_id, round, agent_id, agent_slug, stance, content, evidence_refs_json, confidence, created_at)
       VALUES (?, ?, ?, NULL, ?, ?, ?, '[]', 1.0, ?)`,
    ).run(id, debate.id, round, agentSlug, stance, content, now);
    if (round > debate.current_round) {
      db.prepare("UPDATE debates SET current_round = ? WHERE id = ?").run(round, debate.id);
    }
    return {
      id,
      debate_id: debate.id,
      round,
      agent_slug: agentSlug,
      stance,
      content,
      confidence: 1.0,
      created_at: now,
    };
  });
}

const DEFAULT_COMPANY_CULTURE: CompanyOsCulture = {
  operatingModel: "High-Agency Results-Based Team ($150K-$250K/yr Standard)",
  aggressionLevel: "calibrated",
  currentBottleneck: "",
  pivotMandate:
    "Si la matemática real demuestra que la estrategia actual no alcanza la meta a tiempo, tienes obligación de proponer APAGAR, MATAR o REEMPLAZAR lo que no funciona, siempre con evidencia verificada, reemplazo superior, criterio de muerte 48-72h y bloque binario OK/NO para el CEO.",
  principles: [
    "Ingeniería inversa desde el resultado final (cero métricas de vanidad).",
    "Ley del Único Cuello de Botella: atacar la restricción #1 y congelar trabajo cosmético.",
    "Verdad radical ponderada por evidencia: toda cifra cita fuente o va marcada [HIPÓTESIS].",
    "Replace-Before-Kill + Kill Criteria 48-72h en cada experimento o campaña.",
    "Disagree & Commit: debate duro con el Bar Raiser hasta Ronda 4, luego ejecución total.",
  ],
  evidenceStandard:
    "Prohibido inventar cifras, contactos, métricas o resultados. Todo número cita archivo/JSON/conector; toda estimación va etiquetada [HIPÓTESIS].",
  killCriteriaDefault:
    "Todo experimento, campaña o sprint nace con umbral cuantitativo de corte a 48-72h.",
  barRaiserSlug: "bar-raiser",
  barRaiserProtocol: [
    "Ronda 2 obligatoria (cross-family Red-Team): auditar matemática del embudo, contradicciones y vacas sagradas.",
    "Keeper Test antes de cerrar tareas: rechazar (needs_revision) si hay relleno, humo o falta de pruebas.",
    "Candado anti-parálisis: prohibido destruir sin proponer reemplazo superior + Kill Criterion 48-72h + OK/NO.",
  ],
};

function parseCompanyCulture(raw: string | null | undefined): CompanyOsCulture {
  const parsed = safeJsonParse<Partial<CompanyOsCulture>>(raw, {});
  const level: CompanyOsAggressionLevel =
    parsed.aggressionLevel === "conservative" ||
    parsed.aggressionLevel === "calibrated" ||
    parsed.aggressionLevel === "aggressive"
      ? parsed.aggressionLevel
      : DEFAULT_COMPANY_CULTURE.aggressionLevel;
  return {
    operatingModel:
      typeof parsed.operatingModel === "string" && parsed.operatingModel.trim()
        ? parsed.operatingModel.trim()
        : DEFAULT_COMPANY_CULTURE.operatingModel,
    aggressionLevel: level,
    currentBottleneck:
      typeof parsed.currentBottleneck === "string" ? parsed.currentBottleneck.trim() : "",
    pivotMandate:
      typeof parsed.pivotMandate === "string" && parsed.pivotMandate.trim()
        ? parsed.pivotMandate.trim()
        : DEFAULT_COMPANY_CULTURE.pivotMandate,
    principles:
      Array.isArray(parsed.principles) && parsed.principles.length > 0
        ? parsed.principles.map((p) => String(p).trim()).filter(Boolean)
        : [...DEFAULT_COMPANY_CULTURE.principles],
    evidenceStandard:
      typeof parsed.evidenceStandard === "string" && parsed.evidenceStandard.trim()
        ? parsed.evidenceStandard.trim()
        : DEFAULT_COMPANY_CULTURE.evidenceStandard,
    killCriteriaDefault:
      typeof parsed.killCriteriaDefault === "string" && parsed.killCriteriaDefault.trim()
        ? parsed.killCriteriaDefault.trim()
        : DEFAULT_COMPANY_CULTURE.killCriteriaDefault,
    barRaiserSlug:
      typeof parsed.barRaiserSlug === "string" && parsed.barRaiserSlug.trim()
        ? parsed.barRaiserSlug.trim()
        : DEFAULT_COMPANY_CULTURE.barRaiserSlug,
    barRaiserProtocol:
      Array.isArray(parsed.barRaiserProtocol) && parsed.barRaiserProtocol.length > 0
        ? parsed.barRaiserProtocol.map((p) => String(p).trim()).filter(Boolean)
        : [...DEFAULT_COMPANY_CULTURE.barRaiserProtocol],
  };
}

export function updateCompanyCulture(
  companySlugOrId: string,
  patch: Partial<CompanyOsCulture>,
): CompanyOsCulture {
  return withCompanyOsDb((db) => {
    const company = resolveCompany(db, companySlugOrId);
    const current = parseCompanyCulture(company.culture_json);
    const next: CompanyOsCulture = {
      operatingModel:
        patch.operatingModel !== undefined ? patch.operatingModel.trim() : current.operatingModel,
      aggressionLevel:
        patch.aggressionLevel === "conservative" ||
        patch.aggressionLevel === "calibrated" ||
        patch.aggressionLevel === "aggressive"
          ? patch.aggressionLevel
          : current.aggressionLevel,
      currentBottleneck:
        patch.currentBottleneck !== undefined
          ? patch.currentBottleneck.trim()
          : current.currentBottleneck,
      pivotMandate:
        patch.pivotMandate !== undefined ? patch.pivotMandate.trim() : current.pivotMandate,
      principles:
        patch.principles !== undefined
          ? patch.principles.map((p) => String(p).trim()).filter(Boolean)
          : current.principles,
      evidenceStandard:
        patch.evidenceStandard !== undefined
          ? patch.evidenceStandard.trim()
          : current.evidenceStandard,
      killCriteriaDefault:
        patch.killCriteriaDefault !== undefined
          ? patch.killCriteriaDefault.trim()
          : current.killCriteriaDefault,
      barRaiserSlug:
        patch.barRaiserSlug !== undefined ? patch.barRaiserSlug.trim() : current.barRaiserSlug,
      barRaiserProtocol:
        patch.barRaiserProtocol !== undefined
          ? patch.barRaiserProtocol.map((p) => String(p).trim()).filter(Boolean)
          : current.barRaiserProtocol,
    };
    const now = nowIso();
    db.prepare("UPDATE companies SET culture_json = ?, updated_at = ? WHERE id = ?").run(
      JSON.stringify(next),
      now,
      company.id,
    );
    return next;
  });
}
