import { useMutation, useQueryClient } from "@package/query";
import { toast } from "@package/ui";
import { useRouter } from "@tanstack/react-router";
import { onboardingApiService } from "../../services/onboarding-api.service";
import type { OrganizationOnboardingMutation } from "../../types";
import { QUERY_KEY } from "@/config/query-key";

export function useOrganizationOnboardingMutation() {
	const router = useRouter();
	const queryClient = useQueryClient();

	return useMutation<
		OrganizationOnboardingMutation.OrganizationOnboardingMutationAxiosResponse,
		OrganizationOnboardingMutation.OrganizationOnboardingErrorResponse,
		OrganizationOnboardingMutation.OrganizationOnboardingMutationPayload
	>((data) => onboardingApiService.organizationOnboarding(data), {
		onSuccess: async (data) => {
			toast.success(data?.data?.message);
			await queryClient.invalidateQueries({ queryKey: QUERY_KEY.AUTH.ME });
			router.navigate({ to: "/onboarding/success" });
		},
		onError: async (error) => {
			toast.error(error?.response?.data?.error);
		},
	});
}
