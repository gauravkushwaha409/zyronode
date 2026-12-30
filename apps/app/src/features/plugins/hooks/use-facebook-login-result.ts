import { toast } from "@package/ui";
import { getRouteApi } from "@tanstack/react-router";
import { useEffect } from "react";
import type { FacebookLoginResult } from "../schemas/plugins-search.schema";

const route = getRouteApi("/_protected/$organization/plugins");

const MESSAGES: Record<Exclude<FacebookLoginResult, "connected">, string> = {
	cancelled: "Facebook login was cancelled",
	permission_missing:
		"Facebook did not give all permissions. Connect again and allow everything it asks for.",
	no_pages: "You did not choose any Facebook Page",
	page_taken:
		"One or more Pages are already connected to another organization and were not added",
	failed: "Could not connect to Facebook. Please try again.",
};

/** Tells the user how the login ended, then removes it from the address. */
export function useFacebookLoginResult() {
	const { facebook: result } = route.useSearch();
	const navigate = route.useNavigate();

	useEffect(() => {
		if (!result) return;
		// The fixed id keeps React's double effect from showing it twice.
		if (result === "connected") {
			toast.success("Facebook connected", { id: "facebook-login" });
		} else {
			toast.error(MESSAGES[result], {
				id: "facebook-login",
				className: "bg-white-base!",
			});
		}
		navigate({ search: {}, replace: true });
	}, [result, navigate]);
}
