import { buttonVariants, Icon, Typography } from "@package/ui";
import { cn } from "@package/ui/lib/utils";
import { planHighlights } from "../../helpers/plan-highlights";
import { planDescription, planTierKey } from "../../helpers/plan-tier";
import type { BillingPlan } from "../../types/plan.types";
import { PlanCardHeading, PlanCardShell, PlanFeatureList } from "./plan-card";

const SALES_EMAIL = "sales@zyronode.com";

export function EnterprisePlanCard({
	plan,
	previousPlanName,
}: {
	plan: BillingPlan;
	/** The most expensive self-serve tier's name ("Everything in X plus"). */
	previousPlanName?: string | null | undefined;
}) {
	// The built-in Enterprise plan keeps its own blurb; any other contact-sales
	// plan (e.g. one a Super Admin created with no price, CI-420) gets a generic
	// one instead of this plan-specific copy.
	const description =
		planDescription(planTierKey(plan)) ||
		"Contact our sales team for pricing and terms.";
	return (
		<PlanCardShell>
			<div className="flex flex-col gap-6 p-6 pb-3">
				<div className="flex flex-col gap-4">
					<PlanCardHeading name={plan.name} description={description} />
					<Typography.H3 weight="semibold" className="text-gray-950">
						Contact Us
					</Typography.H3>
				</div>

				<a
					href={`mailto:${SALES_EMAIL}`}
					className={cn(
						buttonVariants({ variant: "default", size: "xs" }),
						"w-full",
					)}
				>
					<Typography.T5 weight="semibold">Contact Sales</Typography.T5>
					<Icon name="send-to-customer" size={16} />
				</a>
			</div>

			<PlanFeatureList
				features={planHighlights(plan)}
				previousPlanName={previousPlanName}
			/>
		</PlanCardShell>
	);
}
