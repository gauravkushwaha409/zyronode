/**
 * Absolute `checkout-return` URL of the active workspace. Stripe appends its
 * own result params to it when a bank redirects; `params` carry what the
 * return page needs to resume (the plan and the checkout attempt).
 */
export function checkoutReturnUrl(params?: Record<string, string>) {
	const orgMatch = window.location.pathname.match(/^\/([^/]+)\//);
	const base = orgMatch
		? `${window.location.origin}/${orgMatch[1]}/settings/organization-settings/billing-and-subscription/checkout-return`
		: `${window.location.origin}/settings/organization-settings/billing-and-subscription/checkout-return`;
	const query = new URLSearchParams(params).toString();
	return query ? `${base}?${query}` : base;
}
