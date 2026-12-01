import { createFileRoute } from "@tanstack/react-router";

import { CompanyOsStudioPage } from "../components/companyos/CompanyOsStudioPage";

export interface CompanyOsRouteSearch {
  company?: string | undefined;
  tab?: string | undefined;
  bot?: string | undefined;
  debate?: string | undefined;
  action?: string | undefined;
}

function readOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

export const Route = createFileRoute("/_chat/companyos")({
  validateSearch: (search: Record<string, unknown>): CompanyOsRouteSearch => ({
    company: readOptionalString(search.company),
    tab: readOptionalString(search.tab),
    bot: readOptionalString(search.bot),
    debate: readOptionalString(search.debate),
    action: readOptionalString(search.action),
  }),
  component: CompanyOsRouteComponent,
});

function CompanyOsRouteComponent() {
  const search = Route.useSearch();
  return (
    <CompanyOsStudioPage
      initialCompany={search.company}
      initialTab={search.tab}
      initialBot={search.bot}
      initialDebate={search.debate}
      initialAction={search.action}
    />
  );
}
