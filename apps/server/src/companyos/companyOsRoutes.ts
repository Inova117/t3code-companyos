import { AuthOrchestrationOperateScope, AuthOrchestrationReadScope } from "@t3tools/contracts";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import {
  HttpRouter,
  HttpServerRequest,
  HttpServerRespondable,
  HttpServerResponse,
} from "effect/http";

import * as EnvironmentAuth from "../auth/EnvironmentAuth.ts";
import {
  failEnvironmentAuthInvalid,
  failEnvironmentInternal,
  failEnvironmentScopeRequired,
} from "../auth/http.ts";
import { requestUrl } from "../requestUrl.ts";
import * as CompanyOsDb from "./companyOsDb.ts";

const authCompanyOsRoute = Effect.fnUntraced(function* (
  scope: typeof AuthOrchestrationReadScope | typeof AuthOrchestrationOperateScope,
) {
  const request = yield* HttpServerRequest.HttpServerRequest;
  const serverAuth = yield* EnvironmentAuth.EnvironmentAuth;
  const session = yield* serverAuth.authenticateHttpRequest(request).pipe(
    Effect.catchIf(EnvironmentAuth.isServerAuthCredentialError, (error) =>
      failEnvironmentAuthInvalid(
        EnvironmentAuth.serverAuthCredentialReason(error),
        EnvironmentAuth.serverAuthDpopFailureReason(error),
      ),
    ),
    Effect.catchIf(EnvironmentAuth.isServerAuthInternalError, (error) =>
      failEnvironmentInternal("internal_error", error),
    ),
  );
  if (!session.scopes.includes(scope)) {
    return yield* failEnvironmentScopeRequired(scope);
  }
});

function jsonOk(data: unknown, status = 200) {
  return HttpServerResponse.jsonUnsafe(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

function jsonErr(err: unknown, status = 400) {
  const message = err instanceof Error ? err.message : String(err);
  return HttpServerResponse.jsonUnsafe(
    { error: message },
    { status, headers: { "cache-control": "private, no-store" } },
  );
}

function decodeCompanyOsSegments(pathname: string): string[] | null {
  try {
    return pathname
      .replace(/^\/api\/companyos\/?/, "")
      .split("/")
      .filter(Boolean)
      .map((s) => decodeURIComponent(s));
  } catch {
    return null;
  }
}

function dispatchCompanyOsSync(
  method: string,
  pathname: string,
  segments: string[],
  searchParams: URLSearchParams,
  body: Record<string, unknown>,
) {
  // GET /api/companyos/portfolio
  if (method === "GET" && segments.length === 1 && segments[0] === "portfolio") {
    return jsonOk(CompanyOsDb.getPortfolio());
  }

  // POST /api/companyos/companies
  if (method === "POST" && segments.length === 1 && segments[0] === "companies") {
    if (
      typeof body.slug !== "string" ||
      typeof body.name !== "string" ||
      typeof body.workspacePath !== "string"
    ) {
      return jsonErr("slug, name, and workspacePath are required.", 400);
    }
    return jsonOk(
      CompanyOsDb.createCompany({
        slug: body.slug,
        name: body.name,
        workspacePath: body.workspacePath,
        ...(typeof body.mission === "string" ? { mission: body.mission } : {}),
        ...(typeof body.briefingHour === "string" ? { briefingHour: body.briefingHour } : {}),
        ...(typeof body.timezone === "string" ? { timezone: body.timezone } : {}),
        ...(typeof body.hireDirector === "boolean" ? { hireDirector: body.hireDirector } : {}),
      }),
      201,
    );
  }

  // POST /api/companyos/milestones/:milestoneId/checkin
  if (
    method === "POST" &&
    segments.length === 3 &&
    segments[0] === "milestones" &&
    segments[2] === "checkin"
  ) {
    return jsonOk(
      CompanyOsDb.checkinMilestone(segments[1]!, {
        currentValue: Number(body.currentValue),
        note: typeof body.note === "string" ? body.note : undefined,
        statusOverride:
          typeof body.statusOverride === "string"
            ? (body.statusOverride as CompanyOsDb.CompanyOsMilestoneStatus)
            : undefined,
      }),
    );
  }

  // POST /api/companyos/approvals/:approvalId/decide
  if (
    method === "POST" &&
    segments.length === 3 &&
    segments[0] === "approvals" &&
    segments[2] === "decide"
  ) {
    if (body.decision !== "approved" && body.decision !== "rejected") {
      return jsonErr("decision must be 'approved' or 'rejected'.", 400);
    }
    return jsonOk(
      CompanyOsDb.decideApproval(
        segments[1]!,
        body.decision,
        typeof body.ceoNote === "string" ? body.ceoNote : undefined,
      ),
    );
  }

  // /api/companyos/debates/:id/entries
  if (
    method === "POST" &&
    segments.length === 3 &&
    segments[0] === "debates" &&
    segments[2] === "entries"
  ) {
    if (typeof body.content !== "string" || !body.content.trim()) {
      return jsonErr("content is required.", 400);
    }
    return jsonOk(
      CompanyOsDb.postDebateEntry(segments[1]!, {
        agentSlug: typeof body.agentSlug === "string" ? body.agentSlug : "ceo",
        stance: typeof body.stance === "string" ? body.stance : "proposal",
        content: body.content,
        round: typeof body.round === "number" ? body.round : undefined,
      }),
      201,
    );
  }

  // /api/companyos/companies/:company/...
  if (segments[0] === "companies" && segments.length >= 3) {
    const company = segments[1]!;
    const resource = segments[2]!;

    if (method === "GET" && resource === "overview" && segments.length === 3) {
      return jsonOk(CompanyOsDb.getCompanyOverview(company));
    }

    if (method === "PATCH" && resource === "culture" && segments.length === 3) {
      return jsonOk(
        CompanyOsDb.updateCompanyCulture(company, body as Partial<CompanyOsDb.CompanyOsCulture>),
      );
    }

    if (resource === "bots") {
      if (method === "POST" && segments.length === 3) {
        if (
          typeof body.slug !== "string" ||
          typeof body.name !== "string" ||
          typeof body.role !== "string"
        ) {
          return jsonErr("slug, name, and role are required.", 400);
        }
        return jsonOk(
          CompanyOsDb.hireBot(company, body as Parameters<typeof CompanyOsDb.hireBot>[1]),
          201,
        );
      }
      if (method === "GET" && segments.length === 4) {
        return jsonOk(CompanyOsDb.inspectBot(company, segments[3]!));
      }
      if (method === "PATCH" && segments.length === 4) {
        return jsonOk(
          CompanyOsDb.updateBot(
            company,
            segments[3]!,
            body as Parameters<typeof CompanyOsDb.updateBot>[2],
          ),
        );
      }
      if (method === "DELETE" && segments.length === 4) {
        return jsonOk(CompanyOsDb.removeBot(company, segments[3]!));
      }
    }

    if (resource === "memory") {
      if (method === "GET" && segments.length === 3) {
        return jsonOk({
          entries: CompanyOsDb.listMemories(company, {
            query: searchParams.get("query") ?? undefined,
            scope: searchParams.get("scope") ?? undefined,
            category: searchParams.get("category") ?? undefined,
            limit: searchParams.get("limit") ? Number(searchParams.get("limit")) : undefined,
          }),
        });
      }
      if (method === "POST" && segments.length === 3) {
        if (typeof body.key !== "string" || typeof body.content !== "string") {
          return jsonErr("key and content are required.", 400);
        }
        return jsonOk(
          CompanyOsDb.upsertMemory(company, body as Parameters<typeof CompanyOsDb.upsertMemory>[1]),
          201,
        );
      }
      if (method === "POST" && segments.length === 4 && segments[3] === "prune") {
        return jsonOk(CompanyOsDb.pruneExpiredMemory(company));
      }
      if (method === "PATCH" && segments.length === 5 && segments[4] === "pin") {
        return jsonOk(CompanyOsDb.toggleMemoryPin(company, segments[3]!));
      }
      if (method === "DELETE" && segments.length === 4) {
        return jsonOk(CompanyOsDb.archiveMemory(company, segments[3]!));
      }
    }

    if (resource === "milestones" && method === "POST" && segments.length === 3) {
      if (
        typeof body.title !== "string" ||
        body.targetValue === undefined ||
        typeof body.targetDate !== "string"
      ) {
        return jsonErr("title, targetValue, and targetDate are required.", 400);
      }
      return jsonOk(
        CompanyOsDb.createMilestone(company, {
          title: body.title,
          description: typeof body.description === "string" ? body.description : undefined,
          metricName: typeof body.metricName === "string" ? body.metricName : undefined,
          targetValue: Number(body.targetValue),
          currentValue: body.currentValue !== undefined ? Number(body.currentValue) : 0,
          unit: typeof body.unit === "string" ? body.unit : undefined,
          startDate: typeof body.startDate === "string" ? body.startDate : undefined,
          targetDate: body.targetDate,
          ownerAgent: typeof body.ownerAgent === "string" ? body.ownerAgent : null,
        }),
        201,
      );
    }

    if (resource === "guardrails" && method === "POST" && segments.length === 3) {
      if (typeof body.actionPattern !== "string" || typeof body.policy !== "string") {
        return jsonErr("actionPattern and policy are required.", 400);
      }
      return jsonOk(
        CompanyOsDb.setGuardrail(company, {
          actionPattern: body.actionPattern,
          policy: body.policy as CompanyOsDb.CompanyOsGuardrailPolicy,
          reason: typeof body.reason === "string" ? body.reason : undefined,
        }),
      );
    }

    if (resource === "channels" && method === "POST" && segments.length === 3) {
      if (typeof body.channel !== "string" || typeof body.content !== "string") {
        return jsonErr("channel and content are required.", 400);
      }
      return jsonOk(
        CompanyOsDb.postChannelMessage(company, {
          channel: body.channel,
          fromAgent: typeof body.fromAgent === "string" ? body.fromAgent : "ceo",
          content: body.content,
          mentions: Array.isArray(body.mentions) ? body.mentions.map(String) : [],
        }),
        201,
      );
    }

    if (resource === "debates" && method === "POST" && segments.length === 3) {
      if (typeof body.topic !== "string" || typeof body.question !== "string") {
        return jsonErr("topic and question are required.", 400);
      }
      return jsonOk(
        CompanyOsDb.startDebate(company, {
          topic: body.topic,
          question: body.question,
          maxRounds: typeof body.maxRounds === "number" ? body.maxRounds : 4,
        }),
        201,
      );
    }

    if (resource === "tasks" && method === "POST" && segments.length === 3) {
      if (typeof body.title !== "string") {
        return jsonErr("title is required.", 400);
      }
      return jsonOk(
        CompanyOsDb.createTask(company, {
          title: body.title,
          description: typeof body.description === "string" ? body.description : undefined,
          ownerAgent: typeof body.ownerAgent === "string" ? body.ownerAgent : null,
          milestoneId: typeof body.milestoneId === "string" ? body.milestoneId : null,
          priority: typeof body.priority === "string" ? body.priority : "p2",
        }),
        201,
      );
    }

    if (resource === "threads") {
      if (method === "POST" && segments.length === 3) {
        if (typeof body.threadId !== "string" || !body.threadId.trim()) {
          return jsonErr("threadId is required.", 400);
        }
        return jsonOk(
          CompanyOsDb.bindBotThread(company, {
            threadId: body.threadId.trim(),
            agentSlug: typeof body.agentSlug === "string" ? body.agentSlug.trim() : "__main__",
            isMain: Boolean(body.isMain),
          }),
          201,
        );
      }
      if (method === "DELETE" && segments.length === 4) {
        return jsonOk(CompanyOsDb.unbindBotThread(company, segments[3]!));
      }
    }
  }

  return jsonErr(`Not found: ${method} ${pathname}`, 404);
}

const handleCompanyOsRequest = Effect.gen(function* () {
  const request = yield* HttpServerRequest.HttpServerRequest;
  const method = request.method.toUpperCase();
  const requiredScope =
    method === "GET" || method === "HEAD"
      ? AuthOrchestrationReadScope
      : AuthOrchestrationOperateScope;
  yield* authCompanyOsRoute(requiredScope);

  const parsedUrl = requestUrl(request);
  if (Option.isNone(parsedUrl)) {
    return jsonErr("Bad Request", 400);
  }

  const pathname = parsedUrl.value.pathname;
  const searchParams = parsedUrl.value.searchParams;
  const segments = decodeCompanyOsSegments(pathname);
  if (!segments) {
    return jsonErr("Malformed URL segment.", 400);
  }

  const body: Record<string, unknown> =
    method === "GET" || method === "HEAD"
      ? {}
      : yield* request.json.pipe(
          Effect.map((raw) =>
            raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {},
          ),
          Effect.orElseSucceed(() => ({})),
        );

  return yield* Effect.sync(() => {
    try {
      return dispatchCompanyOsSync(method, pathname, segments, searchParams, body);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const status = /not found/i.test(message) ? 404 : 400;
      return jsonErr(message, status);
    }
  });
}).pipe(
  Effect.catchTags({
    EnvironmentAuthInvalidError: HttpServerRespondable.toResponse,
    EnvironmentInternalError: HttpServerRespondable.toResponse,
    EnvironmentScopeRequiredError: HttpServerRespondable.toResponse,
  }),
);

export const layerCompanyOsRoutes = Layer.mergeAll(
  HttpRouter.add("GET", "/api/companyos/*", handleCompanyOsRequest),
  HttpRouter.add("POST", "/api/companyos/*", handleCompanyOsRequest),
  HttpRouter.add("PATCH", "/api/companyos/*", handleCompanyOsRequest),
  HttpRouter.add("DELETE", "/api/companyos/*", handleCompanyOsRequest),
);
