import type { FileRouteTypes } from "@/routeTree.gen";
import {
	downgradeOverLimitErrorsSchema,
	freezableLimitKeySchema,
	limitFreezeSchema,
	workspaceFrozenErrorsSchema,
} from "../schemas/over-limit.schema";
import type {
	FreezableLimitKey,
	LimitFreeze,
	OverLimitEntry,
	OverLimitFeature,
} from "../types/over-limit.types";

export const WORKSPACE_FROZEN_OVER_LIMIT_CODE = "workspace_frozen_over_limit";
export const DOWNGRADE_OVER_LIMIT_CODE = "downgrade_over_limit";

interface FreezableLimitCopy {
	/** The limit's name, as the usage card labels it. */
	label: string;
	/** What one item is called, plural. */
	items: string;
	/** The removal verb the cleanup screen uses. */
	action: string;
}

export const FREEZABLE_LIMIT_COPY: Record<
	FreezableLimitKey,
	FreezableLimitCopy
> = {
	agents: { label: "Team members", items: "members", action: "Deactivate" },
	knowledge_articles_limit: {
		label: "Knowledge articles",
		items: "articles",
		action: "Delete",
	},
	tickets: { label: "Open tickets", items: "tickets", action: "Close" },
	websites: { label: "Websites", items: "websites", action: "Remove" },
	custom_inboxes: {
		label: "Custom inboxes",
		items: "inboxes",
		action: "Delete",
	},
};

/** Where the items of each limit are removed outside the cleanup screen. */
export const FREEZABLE_LIMIT_ROUTE: Record<
	FreezableLimitKey,
	FileRouteTypes["to"]
> = {
	agents: "/$organization/settings/team-management",
	knowledge_articles_limit:
		"/$organization/settings/organization-settings/billing-and-subscription",
	tickets:
		"/$organization/settings/organization-settings/billing-and-subscription",
	websites:
		"/$organization/settings/organization-settings/billing-and-subscription",
	custom_inboxes:
		"/$organization/settings/organization-settings/billing-and-subscription",
};

/** The key as a freezable limit, or null for any other key. */
export function asFreezableLimitKey(key: string): FreezableLimitKey | null {
	const parsed = freezableLimitKeySchema.safeParse(key);
	return parsed.success ? parsed.data : null;
}

/** The limit's label; an unknown key is shown readable rather than dropped. */
export function overLimitLabel(key: string): string {
	const known = asFreezableLimitKey(key);
	if (known) return FREEZABLE_LIMIT_COPY[known].label;
	const words = key.replace(/_limit$/, "").replace(/_/g, " ");
	return words.charAt(0).toUpperCase() + words.slice(1);
}

/** How many items must go for the limit to fit. */
export function overBy(entry: OverLimitEntry): number {
	return Math.max(0, entry.used - entry.limit);
}

/**
 * `limit_freeze` of the current organisation: the freeze, null when not
 * frozen, undefined when the server does not send the field (older than P4)
 * or sends a shape this client does not know.
 */
export function parseLimitFreeze(
	value: unknown,
): LimitFreeze | null | undefined {
	if (value === null) return null;
	const parsed = limitFreezeSchema.safeParse(value);
	return parsed.success ? parsed.data : undefined;
}

/** The freeze's over list in the shared render shape. */
export function freezeOverEntries(freeze: LimitFreeze): OverLimitEntry[] {
	return freeze.over.filter((item) => item.used > item.limit);
}

/**
 * A downgrade preview's (or 422's) over-limit list, kept to the freezable
 * limits: an older backend fills it from stale counters that also hold
 * monthly keys, which must not block a downgrade.
 */
export function downgradeOverEntries(
	features: readonly OverLimitFeature[] | null | undefined,
): OverLimitEntry[] {
	return (features ?? [])
		.filter(
			(feature) =>
				asFreezableLimitKey(feature.feature_key) !== null &&
				feature.used_value > feature.new_limit,
		)
		.map((feature) => ({
			key: feature.feature_key,
			used: feature.used_value,
			limit: feature.new_limit,
		}));
}

/** Any API error in the standard envelope, whatever its `errors` shape. */
interface ErrorWithEnvelope {
	response?: { status?: number; data?: { errors?: unknown } } | undefined;
}

/** The over list of a 422 `downgrade_over_limit`, or null for any other error. */
export function downgradeOverLimitFromError(
	error: ErrorWithEnvelope | null | undefined,
): OverLimitEntry[] | null {
	const parsed = downgradeOverLimitErrorsSchema.safeParse(
		error?.response?.data?.errors,
	);
	if (!parsed.success) return null;
	return downgradeOverEntries(parsed.data.over_limit_features);
}

export interface WorkspaceFrozenGuardDetails {
	isOwner: boolean;
	roleKey: string | null;
	organizationName: string | null;
}

/**
 * Who the caller is, from a 403 `workspace_frozen_over_limit`
 * (`errors.details`), or null for any other error.
 */
export function workspaceFrozenFromError(
	error: ErrorWithEnvelope | null | undefined,
): WorkspaceFrozenGuardDetails | null {
	if (error?.response?.status !== 403) return null;
	const parsed = workspaceFrozenErrorsSchema.safeParse(
		error.response.data?.errors,
	);
	if (!parsed.success) return null;
	const { details } = parsed.data;
	return {
		isOwner: Boolean(details?.is_owner),
		roleKey: details?.role_key ?? null,
		organizationName: details?.organization_name ?? null,
	};
}

/**
 * The Owner of a frozen workspace keeps the billing pages (to update a card
 * or change plan); every other page shows the cleanup screen.
 */
export function isFrozenOwnerAllowedPath(
	pathname: string,
	organizationUuid: string,
): boolean {
	const billing = `/${organizationUuid}/settings/organization-settings/billing-and-subscription`;
	return pathname === billing || pathname.startsWith(`${billing}/`);
}
