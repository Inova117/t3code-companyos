/* oxlint-disable t3code/no-untranslated-copy -- CompanyOS prompts and labels are authored natively in Spanish for this fork */
import type { CompanyOsOverview, CompanyOsPortfolioItem } from "./companyOsApi";

export type SidebarModeTab = "chats" | "bots";

export const COMPANYOS_SIDEBAR_TAB_STORAGE_KEY = "t3code:companyos-sidebar-tab:v1";
export const COMPANYOS_UPDATED_EVENT = "companyos:updated";

export function notifyCompanyOsUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(COMPANYOS_UPDATED_EVENT));
  }
}

function normalizeWorkspacePath(rawPath: string): string {
  const trimmed = rawPath.trim().replaceAll("\\", "/");
  if (trimmed.length <= 1) return trimmed;
  return trimmed.replace(/\/+$/, "");
}

export function pathsMatchOrNested(projectPath: string, companyPath: string): boolean {
  const proj = normalizeWorkspacePath(projectPath);
  const comp = normalizeWorkspacePath(companyPath);
  if (!proj || !comp) return false;
  return proj === comp || proj.startsWith(`${comp}/`);
}

export function isCompanyOsHqProject(project: {
  readonly title: string;
  readonly workspaceRoot: string;
}): boolean {
  const root = normalizeWorkspacePath(project.workspaceRoot);
  if (root.includes("/.companyos/") || root.endsWith("/.companyos")) {
    return true;
  }
  return /companyos\s*hq/i.test(project.title);
}

export function isCompanyOsProject(
  project: { readonly title: string; readonly workspaceRoot: string },
  companyWorkspacePaths: ReadonlyArray<string>,
): boolean {
  if (isCompanyOsHqProject(project)) {
    return true;
  }
  const root = normalizeWorkspacePath(project.workspaceRoot);
  return companyWorkspacePaths.some((companyPath) => pathsMatchOrNested(root, companyPath));
}

export function shouldHideThreadFromChatsTab(
  thread: { readonly id: string; readonly environmentId: string; readonly projectId: string },
  hiddenProjectKeys: ReadonlySet<string>,
  boundThreadIds: ReadonlySet<string>,
): boolean {
  if (boundThreadIds.has(thread.id)) {
    return true;
  }
  return hiddenProjectKeys.has(`${thread.environmentId}:${thread.projectId}`);
}

export function buildLiveWarRoomDebatePrompt(
  companySlug: string,
  companyName: string,
  debate: {
    readonly id: string;
    readonly topic: string;
    readonly question: string;
    readonly max_rounds: number;
  },
): string {
  return [
    `WAR-ROOM GRUPAL EN VIVO PARA "${companyName}" (${companySlug}) · Debate ID: \`${debate.id}\`.`,
    `Tema: **${debate.topic}**`,
    `Pregunta central: ${debate.question}`,
    ``,
    `Ejecuta las ${debate.max_rounds} rondas reales escribiendo CADA intervención en vivo con \`debate_post({ debate_id: "${debate.id}", ... })\` para que Martin pueda ver la discusión grupal en tiempo real:`,
    `1. Llama primero a \`company_get_overview({ company: "${companySlug}" })\` y \`company_culture_get({ company: "${companySlug}" })\`.`,
    `2. **Ronda 1:** los especialistas relevantes exponen cifras verificadas y propuesta inicial en \`debate_post\`.`,
    `3. **Ronda 2 (OBLIGATORIA · Bar Raiser Cross-Family):** llama \`agent_build_delegation_brief({ company: "${companySlug}", agent: "bar-raiser", debateId: "${debate.id}" })\` y delega al \`bar-raiser\` en \`claudeAgent/claude-opus-5-5\` (\`effort: "high"\`) con \`delegate_task\` para que audite la matemática inversa, rete vacas sagradas, exija qué apagar/reemplazar con Kill Criteria 48-72h y publique su crítica en \`debate_post\` (\`agent_slug: "bar-raiser"\`, ronda 2).`,
    `4. **Ronda 3:** especialistas responden con evidencia dura y contra-propuesta.`,
    `5. **Ronda 4 (Disagree & Commit):** cierra con \`debate_conclude({ debate_id: "${debate.id}", save_to_memory: true, ... })\` y entrega a Martin un resumen corto + bloque binario \`DECISIONES OK/NO PARA MARTIN\`.`,
  ].join("\n");
}

export function workspaceFolderLabel(workspacePath: string): string {
  const normalized = normalizeWorkspacePath(workspacePath);
  if (!normalized) return "";
  const parts = normalized.split("/").filter(Boolean);
  return parts[parts.length - 1] ?? normalized;
}

export function matchProjectToCompanySlug(
  project: { readonly title: string; readonly workspaceRoot: string },
  companies: ReadonlyArray<CompanyOsPortfolioItem>,
): string | null {
  const root = normalizeWorkspacePath(project.workspaceRoot);
  for (const item of companies) {
    if (pathsMatchOrNested(root, item.company.workspace_path)) {
      return item.company.slug;
    }
  }
  if (
    root.includes("/.companyos/") ||
    root.endsWith("/.companyos") ||
    /companyos/i.test(project.title)
  ) {
    return "__hq__";
  }
  return null;
}

export function formatShortModelLabel(model: string): string {
  const normalized = model.trim().toLowerCase();
  if (normalized.includes("opus")) return "Opus 5.5";
  if (normalized.includes("sonnet")) return "Sonnet";
  if (normalized.includes("gemini-4-neon")) return "Gemini 4";
  if (normalized.includes("gemini")) return "Gemini";
  if (normalized.includes("gpt-5")) return "GPT-5";
  if (normalized.includes("codex")) return "Codex";
  const parts = model.split(/[/:]/);
  return parts[parts.length - 1] || model;
}

export function buildBotChatStarterPrompt(
  companySlug: string,
  companyName: string,
  bot: CompanyOsOverview["agents"][number],
): string {
  return [
    `Actúa como el bot "${bot.name}" (slug: ${bot.slug}, rol: ${bot.role}) de la empresa "${companyName}" (${companySlug}).`,
    `Antes de responder o ejecutar acciones:`,
    `1. Llama a agent_build_delegation_brief({ company: "${companySlug}", agent: "${bot.slug}" }) para cargar tu system prompt, behaviour rules, anti-patterns, golden examples y memoria privada FTS5.`,
    `2. Respeta todos los guardrails activos de "${companyName}" y pide aprobación CEO cuando aplique.`,
    ``,
    `Objetivo de esta sesión: `,
  ].join("\n");
}

export function buildMainCeoChatStarterPrompt(companySlug: string, companyName: string): string {
  return [
    `Este es el chat principal CEO de "${companyName}" (${companySlug}).`,
    `Coordina el equipo de bots, revisa milestones, aprobaciones pendientes y delega a especialistas usando company-os.`,
    `Primero ejecuta company_get_overview({ company: "${companySlug}" }) y dame el estado actual.`,
  ].join("\n");
}
