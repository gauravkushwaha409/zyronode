export namespace FacebookLogin {
	/** Result of the Facebook login flow, shown by the Plugins page of the agent app. */
	export type LoginResult =
		| "connected"
		| "cancelled"
		| "permission_missing"
		| "no_pages"
		| "page_taken"
		| "failed";
}
