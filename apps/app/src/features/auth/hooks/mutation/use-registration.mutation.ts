import type { APIError, ApiResponse } from "@package/api-client";
import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { authApiService } from "../../services";
import type {
	RegisterMutationTypes,
	ResendEmailMutation,
	SignUpMutation,
	VerifyEmailMutation,
} from "../../types";

export function useRegisterMutation() {
	return useMutation<
		ApiResponse<null>,
		APIError,
		RegisterMutationTypes.RegisterMutationPayload
	>((data) => authApiService.register(data), {
		onSuccess: (data) => {
			toast.success(data?.data?.message);
			console.log("on success ", data);
		},
		onError: (error) => {
			// the error envelope carries `error`, not `message`
			toast.error(error?.response?.data?.error || "Something went wrong");
		},
	});
}

export function useSignUpMutation() {
	return useMutation<
		SignUpMutation.SignUpMutationAxiosResponse,
		APIError,
		SignUpMutation.SignUpMutationPayload
	>((data) => authApiService.signUp(data));
}

export function useVerifyEmailMutation() {
	return useMutation<
		VerifyEmailMutation.VerifyEmailMutationAxiosResponse,
		VerifyEmailMutation.VerifyEmailMutationError,
		VerifyEmailMutation.VerifyEmailMutationPayload
	>((data) => authApiService.verifyEmail(data));
}

export function useResendEmailVerificationMutation() {
	return useMutation<
		ResendEmailMutation.ResendEmailMutationAxiosResponse,
		ResendEmailMutation.ResendEmailMutationError
	>(() => authApiService.resendEmail());
}
