import { createFileRoute } from "@tanstack/react-router";
import BillingPage from "@/features/billing/pages/billing-page";

export const Route = createFileRoute("/_shell/billing")({
	component: BillingPage,
});
