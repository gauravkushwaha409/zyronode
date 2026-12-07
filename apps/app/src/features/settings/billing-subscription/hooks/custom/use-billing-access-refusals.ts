import { toast } from "@package/ui";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useEffect } from "react";
import { onPermissionDenied } from "@/features/auth/utils";
import {
	BILLING_ACCESS_ERROR_CODE,
	BILLING_ACCESS_REMOVED_COPY,
	BILLING_MANAGE_REQUIRED_COPY,
	billingAccessErrorCode,
} from "../../helpers/billing-access-errors";
import { closeBillingDialogs } from "../dialog/billing-dialog-keys";
import { useBillingAccess } from "./use-billing-access";

/**
 * Reacts, on the billing pages, to the billing access guard refusing a call
 * (branching on `error_code` only):
 * - `billing_manage_required`: "You don't have permission to change billing.";
 * - `billing_access_removed`: "Your billing access was removed. Refresh the
 *   page.", closes every billing dialog and goes back to the billing route,
 *   which renders the lock page (or view-only mode when only Manage billing
 *   was removed).
 * The member access refresh itself comes from useAuthAccessSync, which runs
 * (throttled) for every permission-denied code, `billing_view_required`
 * included. One toast id per code, so a burst of refusals shows one message.
 *
 * It also closes the billing dialogs whenever the member's access is known
 * and is not `full`, so a dialog left open (or persisted) from a time with
 * Manage billing never shows its change controls.
 */
export function useBillingAccessRefusals() {
	const navigate = useNavigate();
	const { organization } = useParams({ strict: false });
	const { access, isLoading } = useBillingAccess();

	useEffect(() => {
		if (!isLoading && access !== "full") closeBillingDialogs();
	}, [access, isLoading]);

	useEffect(
		() =>
			onPermissionDenied((rawCode) => {
				const code = billingAccessErrorCode(rawCode);
				if (code === BILLING_ACCESS_ERROR_CODE.MANAGE_REQUIRED) {
					toast.error(BILLING_MANAGE_REQUIRED_COPY, { id: code });
					return;
				}
				if (code !== BILLING_ACCESS_ERROR_CODE.ACCESS_REMOVED) return;
				toast.error(BILLING_ACCESS_REMOVED_COPY, { id: code });
				closeBillingDialogs();
				navigate({
					to: "/$organization/settings/organization-settings/billing-and-subscription",
					params: { organization: organization ?? "" },
					replace: true,
				});
			}),
		[navigate, organization],
	);
}
