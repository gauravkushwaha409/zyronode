import { useQueryClient } from "@package/query";
import { useParams } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { CONFIG } from "@/config";
import { useMeQuery } from "@/features/auth/hooks";
import { onPermissionDenied } from "@/features/auth/utils";
import {
	useOrganizationMembersQuery,
	useRolesQuery,
} from "@/features/team-management";
import { billingAccessErrorCode } from "../../helpers/billing-access-errors";

export type BillingAccessLevel = "full" | "view-only" | "blocked";

const BILLING_READ = "settings.billing.read";
const BILLING_WRITE = "settings.billing.write";

/**
 * Billing access from the caller's effective permissions in the
 * organization in the URL: a role holding `settings.billing.write` ->
 * full, `settings.billing.read` alone -> view-only, otherwise blocked.
 * The Owner system role holds every permission. UI convenience only --
 * the backend's permission guards are the real enforcement.
 */
export function useBillingAccess(): {
	access: BillingAccessLevel;
	isLoading: boolean;
} {
	const { organization } = useParams({ strict: false });
	const organizationUuid = organization ?? "";

	const queryClient = useQueryClient();
	const { data: meData, isPending: isMePending } = useMeQuery();
	const membersQuery = useOrganizationMembersQuery(organizationUuid);
	const rolesQuery = useRolesQuery(organizationUuid);

	// The billing access guard refused a call: the caller's permissions just
	// changed, so refresh the inputs this hook reads (members, roles, me).
	useEffect(() => {
		if (!organizationUuid) return;
		return onPermissionDenied((code) => {
			if (!billingAccessErrorCode(code)) return;
			queryClient.invalidateQueries({
				queryKey: CONFIG.QUERY_KEY.AUTH.ME,
			});
			queryClient.invalidateQueries({
				queryKey: ["organization", organizationUuid],
			});
		});
	}, [organizationUuid, queryClient]);

	const isLoading =
		!organizationUuid ||
		isMePending ||
		membersQuery.isPending ||
		rolesQuery.isPending;

	return useMemo(() => {
		if (isLoading) return { access: "blocked" as const, isLoading: true };

		const meId = meData?.data?.data?.id;
		const members = membersQuery.data?.data?.data ?? [];
		const member = members.find((item) => item.user.id === meId);
		const roleName = member?.role?.name ?? null;
		const roles = rolesQuery.data?.data?.data ?? [];
		const role = roles.find((item) => item.name === roleName);
		const keys = new Set(
			(role?.permissions ?? []).map((permission) => permission.key),
		);

		// Owner holds every permission even when the role payload omits some.
		if (roleName === "Owner" || keys.has(BILLING_WRITE)) {
			return { access: "full" as const, isLoading: false };
		}
		if (keys.has(BILLING_READ)) {
			return { access: "view-only" as const, isLoading: false };
		}
		return { access: "blocked" as const, isLoading: false };
	}, [isLoading, meData, membersQuery.data, rolesQuery.data]);
}
