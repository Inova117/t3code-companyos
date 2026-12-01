// @effect-diagnostics nodeBuiltinImport:off
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "@effect/vitest";

const { mkdtempSync, rmSync } = NodeFS;
const { tmpdir } = NodeOS;
const { join } = NodePath;

import * as CompanyOsDb from "./companyOsDb.ts";

let tempHome = "";
const prevHome = process.env.COMPANYOS_HOME;

beforeAll(() => {
  tempHome = mkdtempSync(join(tmpdir(), "t3-companyos-test-"));
  process.env.COMPANYOS_HOME = tempHome;
});

afterAll(() => {
  if (prevHome === undefined) {
    delete process.env.COMPANYOS_HOME;
  } else {
    process.env.COMPANYOS_HOME = prevHome;
  }
  rmSync(tempHome, { recursive: true, force: true });
});

describe("CompanyOsDb (native T3 server integration)", () => {
  it("creates companies, hires/updates bots with behaviour/golden examples, manages FTS5 memory, milestones and guardrails", () => {
    const company = CompanyOsDb.createCompany({
      slug: "acme-corp",
      name: "Acme Corp",
      workspacePath: tempHome,
      mission: "Operar ventas autónomas.",
    });
    expect(company.slug).toBe("acme-corp");

    const portfolio = CompanyOsDb.getPortfolio();
    expect(portfolio.totalCompanies).toBe(1);
    expect(portfolio.totalActiveBots).toBe(1);

    const bot = CompanyOsDb.hireBot("acme-corp", {
      slug: "growth-ads",
      name: "Growth Ads Specialist",
      role: "Meta Ads & CPL",
      provider: "claudeAgent",
      model: "claude-opus-5-5",
      behaviorRules: ["Separar campañas por ciudad."],
      antiPatterns: ["Nunca cambiar presupuesto sin CEO."],
      goldenExamples: ["Reporte CPL semanal claro."],
      allowedConnectors: ["meta_ads", "kommo"],
      efficiencyTargetPct: 90,
    });
    expect(bot.slug).toBe("growth-ads");

    CompanyOsDb.updateBot("acme-corp", "growth-ads", {
      model: "claude-sonnet-5-5",
      maxDailyRuns: 40,
      behaviorRules: ["Separar campañas por ciudad.", "Validar CTR 7d vs hoy."],
    });

    const mem = CompanyOsDb.upsertMemory("acme-corp", {
      scope: "agent:growth-ads",
      category: "voice",
      key: "ceo-style",
      content: "Respuestas ejecutivas sin relleno y con tablas claras.",
      pinned: true,
    });
    expect(mem.pinned).toBe(1);

    const found = CompanyOsDb.listMemories("acme-corp", {
      scope: "agent:growth-ads",
      query: "ejecutivas",
    });
    expect(found.length).toBe(1);

    const toggled = CompanyOsDb.toggleMemoryPin("acme-corp", mem.id);
    expect(toggled.pinned).toBe(0);

    const inspected = CompanyOsDb.inspectBot("acme-corp", "growth-ads");
    expect(inspected.agent.model).toBe("claude-sonnet-5-5");
    expect(inspected.agent.behaviorRules.length).toBe(2);
    expect(inspected.botMemory.length).toBe(1);

    CompanyOsDb.setGuardrail("acme-corp", {
      actionPattern: "meta_ads.change_budget",
      policy: "require_ceo",
      reason: "Siempre requiere aprobación.",
    });

    const milestone = CompanyOsDb.createMilestone("acme-corp", {
      title: "30 clientes nuevos Q1",
      targetValue: 30,
      currentValue: 10,
      unit: "clientes",
      targetDate: "2027-03-31",
      ownerAgent: "growth-ads",
    }) as { id: string };
    CompanyOsDb.checkinMilestone(milestone.id, { currentValue: 30, note: "Meta lograda" });

    CompanyOsDb.bindBotThread("acme-corp", {
      threadId: "thread-main-1",
      isMain: true,
    });
    CompanyOsDb.bindBotThread("acme-corp", {
      threadId: "thread-bot-1",
      agentSlug: "growth-ads",
    });

    CompanyOsDb.hireBot("acme-corp", {
      slug: "bar-raiser",
      name: "Bar Raiser Red-Team",
      role: "Estándar y Veto de Calidad",
      provider: "claudeAgent",
      model: "claude-opus-5-5",
    });

    const savedCulture = CompanyOsDb.updateCompanyCulture("acme-corp", {
      operatingModel: "Performance Agency ($200K/yr Standard)",
      aggressionLevel: "calibrated",
      currentBottleneck: "Conversión lead->visita en 4%",
      principles: ["Ingeniería inversa", "Replace-Before-Kill en 72h"],
    });
    expect(savedCulture.currentBottleneck).toBe("Conversión lead->visita en 4%");

    const overview = CompanyOsDb.getCompanyOverview("acme-corp");
    expect(overview.agents.length).toBe(3);
    expect(overview.culture.operatingModel).toContain("$200K/yr");
    expect(overview.barRaiserStats.active).toBe(true);
    expect(overview.barRaiserStats.model).toBe("claude-opus-5-5");
    expect(overview.guardrails.length).toBe(1);
    expect(overview.milestones[0]?.status).toBe("achieved");
    expect(overview.mainThreadId).toBe("thread-main-1");
    expect(
      overview.threadBindings.some(
        (b) => b.threadId === "thread-bot-1" && b.agentSlug === "growth-ads",
      ),
    ).toBe(true);
  });
});
