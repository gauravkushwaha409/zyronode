import { useMutation } from "@package/query";
import { toast } from "@package/ui";
import { channelApiService } from "../services/channel-api.service";
import type { ChannelApi } from "../types/channel.types";

/** Leaves the app for Facebook. The server sends the user back to this page. */
export function useStartFacebookLoginMutation(organizationId: string) {
	return useMutation<
		ChannelApi.FacebookLoginResponse,
		ChannelApi.ErrorResponse,
		void
	>(() => channelApiService.startFacebookLogin(organizationId), {
		onSuccess: (response) => {
			window.location.assign(response.data.data.url);
		},
		onError: (error) => {
			toast.error(error.response?.data?.error || "Could not open Facebook", {
				className: "bg-white-base!",
			});
		},
	});
}
