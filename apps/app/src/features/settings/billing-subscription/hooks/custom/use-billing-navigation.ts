import { useNavigate, useParams } from "@tanstack/react-router";

const BASE =
	"/$organization/settings/organization-settings/billing-and-subscription";

/** Typed navigation between the billing screens of the active workspace. */
export function useBillingNavigation() {
	const navigate = useNavigate();
	const { organization } = useParams({ strict: false });
	const params = { organization: organization ?? "" };

	return {
		goToOverview: () => navigate({ to: BASE, params }),
		goToChoosePlan: () => navigate({ to: `${BASE}/choose-plan`, params }),
		/** `attempt` reopens that unfinished checkout (it is resumed first). */
		goToCheckout: (
			target: { plan: string; attempt?: string },
			options?: { replace?: boolean },
		) =>
			navigate({
				to: `${BASE}/checkout`,
				params,
				search: target.attempt
					? { plan: target.plan, attempt: target.attempt }
					: { plan: target.plan },
				replace: options?.replace ?? false,
			}),
	};
}
