import { ENV } from "@/config/env";
import { useMeQuery } from "@/features/auth/hooks";

export function useSuccessOnboarding() {
	const { data, isError, isLoading, refetch } = useMeQuery();

	const organizationId = data?.data?.data?.lastOrgId;

	// If query is still loading, return loading state
	if (isLoading) {
		return { handleStart: () => {}, isLoading: true };
	}

	// If error, throw
	if (isError) {
		throw new Error("User not found");
	}

	// If we have data but no orgId, force refetch once and show loading
	if (!organizationId && data) {
		refetch();
		return { handleStart: () => {}, isLoading: true };
	}

	// Still no orgId after refetch
	if (!organizationId) {
		throw new Error("Organization not found in current user");
	}

	const handleStart = () => {
		window.location.href = `${ENV.APP_URL}/${organizationId}/dashboard`;
	};

	return { handleStart, isLoading: false };
}
