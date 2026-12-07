export const ENV = {
	SERVER_URL: import.meta.env.VITE_SERVER_URL,
	APP_URL: import.meta.env.VITE_APP_URL,
	/** Public Stripe publishable key; `undefined` when unset (billing shows a config error). */
	STRIPE_PUBLISHABLE_KEY: import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY,
};
