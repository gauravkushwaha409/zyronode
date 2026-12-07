import type { Appearance } from "@stripe/stripe-js";
import { useMemo } from "react";

type StripeVariables = NonNullable<Appearance["variables"]>;

/** Design-system tokens Stripe's iframe needs as literal values. */
const TOKEN_VARIABLES = {
	colorPrimary: "--color-primary-500",
	colorBackground: "--color-white-base",
	colorText: "--color-gray-800",
	colorTextSecondary: "--color-gray-500",
	colorTextPlaceholder: "--color-gray-400",
	colorDanger: "--color-alert-500",
} as const satisfies Partial<Record<keyof StripeVariables, string>>;

/**
 * Stripe Elements render in an iframe that cannot read our CSS variables,
 * so this resolves our color tokens to the values currently applied on
 * `<html>` and uses Stripe's light base theme (zyronode has no theme
 * provider to follow yet).
 */
export function useStripeAppearance(): Appearance {
	return useMemo(() => {
		const styles = getComputedStyle(document.documentElement);
		const variables: StripeVariables = {};
		for (const [variable, token] of Object.entries(TOKEN_VARIABLES)) {
			const value = styles.getPropertyValue(token).trim();
			if (value) variables[variable as keyof typeof TOKEN_VARIABLES] = value;
		}
		return { theme: "stripe", variables };
	}, []);
}
