import { createFileRoute } from "@tanstack/react-router";

import { CompanyOsStudioPage } from "../components/companyos/CompanyOsStudioPage";

export const Route = createFileRoute("/_chat/companyos")({
  component: () => <CompanyOsStudioPage />,
});
