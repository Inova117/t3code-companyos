import { describe, expect, it } from "vite-plus/test";
import {
  formatShortModelLabel,
  isCompanyOsHqProject,
  isCompanyOsProject,
  matchProjectToCompanySlug,
  pathsMatchOrNested,
  shouldHideThreadFromChatsTab,
  workspaceFolderLabel,
} from "./companyOsSidebarUtils";
import type { CompanyOsPortfolioItem } from "./companyOsApi";

const sampleCompanies: CompanyOsPortfolioItem[] = [
  {
    company: {
      id: "co-1",
      slug: "reinvented",
      name: "ReinventED",
      workspace_path: "/home/martin/.t3/projects/reinvented",
      mission: "Crecer inscripciones",
      briefing_hour: "08:00",
      timezone: "America/Guayaquil",
      status: "active",
    },
    health: { status: "healthy", issueCount: 0, issues: [], checkedAt: "2026-11-30T00:00:00Z" },
    counts: {
      agents: 4,
      activeAgents: 4,
      openTasks: 2,
      inReviewTasks: 0,
      doneTasks: 5,
      pendingApprovals: 1,
    },
    connectors: {},
  },
];

describe("companyOsSidebarUtils", () => {
  it("detects CompanyOS HQ and registered company projects while leaving normal dev projects alone", () => {
    const companyPaths = sampleCompanies.map((c) => c.company.workspace_path);

    expect(
      isCompanyOsProject(
        { title: "🏢 CompanyOS HQ", workspaceRoot: "/home/martin/.companyos/hq" },
        companyPaths,
      ),
    ).toBe(true);

    expect(
      isCompanyOsProject(
        { title: "🏫 ReinventED", workspaceRoot: "/home/martin/.t3/projects/reinvented/" },
        companyPaths,
      ),
    ).toBe(true);

    expect(
      isCompanyOsProject(
        { title: "my-saas-app", workspaceRoot: "/home/martin/code/my-saas-app" },
        companyPaths,
      ),
    ).toBe(false);
  });

  it("matches projects to their company slug or HQ", () => {
    expect(
      matchProjectToCompanySlug(
        { title: "ReinventED", workspaceRoot: "/home/martin/.t3/projects/reinvented" },
        sampleCompanies,
      ),
    ).toBe("reinvented");

    expect(
      matchProjectToCompanySlug(
        { title: "CompanyOS HQ", workspaceRoot: "/home/martin/.companyos/hq" },
        sampleCompanies,
      ),
    ).toBe("__hq__");

    expect(
      matchProjectToCompanySlug(
        { title: "other-repo", workspaceRoot: "/home/martin/code/other-repo" },
        sampleCompanies,
      ),
    ).toBeNull();
  });

  it("handles nested paths and short model labels cleanly", () => {
    expect(pathsMatchOrNested("/home/martin/co/sub", "/home/martin/co/")).toBe(true);
    expect(pathsMatchOrNested("/home/martin/co-other", "/home/martin/co")).toBe(false);
    expect(formatShortModelLabel("claude-opus-5-5")).toBe("Opus 5.5");
    expect(formatShortModelLabel("gemini-4-neon")).toBe("Gemini 4");
    expect(workspaceFolderLabel("/home/martin/.t3/projects/ambitious/")).toBe("ambitious");
  });

  it("hides CompanyOS businesses, HQ, and bound bot threads from Chats tab while keeping dev repos visible", () => {
    expect(
      isCompanyOsHqProject({ title: "CompanyOS HQ", workspaceRoot: "/home/martin/.companyos/hq" }),
    ).toBe(true);
    expect(
      isCompanyOsHqProject({
        title: "Ambitious",
        workspaceRoot: "/home/martin/.t3/projects/ambitious",
      }),
    ).toBe(false);
    expect(
      isCompanyOsProject(
        { title: "CompanyOS", workspaceRoot: "/home/martin/.t3/projects/companyos" },
        sampleCompanies.map((c) => c.company.workspace_path),
      ),
    ).toBe(false);

    const hiddenProjectKeys = new Set(["env1:proj-hq", "env1:proj-ambitious"]);
    const boundIds = new Set(["thread-bot-1"]);

    expect(
      shouldHideThreadFromChatsTab(
        { id: "thread-normal-ambitious", environmentId: "env1", projectId: "proj-ambitious" },
        hiddenProjectKeys,
        boundIds,
      ),
    ).toBe(true);

    expect(
      shouldHideThreadFromChatsTab(
        { id: "thread-personal", environmentId: "env1", projectId: "proj-personal" },
        hiddenProjectKeys,
        boundIds,
      ),
    ).toBe(false);

    expect(
      shouldHideThreadFromChatsTab(
        { id: "thread-bot-1", environmentId: "env1", projectId: "proj-personal" },
        hiddenProjectKeys,
        boundIds,
      ),
    ).toBe(true);
  });
});
