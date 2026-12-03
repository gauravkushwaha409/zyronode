export const TRIAL_DURATION_DAYS = 15;
export const GRACE_PERIOD_DAYS = 7;

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function addDays(date: Date, days: number) {
	return new Date(date.getTime() + days * ONE_DAY_MS);
}

export function daysRemainingUntil(target: Date) {
	return Math.max(0, Math.ceil((target.getTime() - Date.now()) / ONE_DAY_MS));
}

const MIN_TRIAL_DAYS = 1;
const MAX_TRIAL_DAYS = 30;

/**
 * Total trial length and start date.
 *
 * The backend stamps `trial_used_at` when the trial starts and extends
 * `trial_ends_at` (Super Admin, up to +7 days) without touching it, so the
 * real length is `trial_ends_at - trial_used_at`. Falls back to the default
 * 15-day trial when the start is missing or implausible (e.g. a Super Admin
 * correction on an org whose original trial was long ago).
 */
export function getTrialWindow(
	trialEndsAt: string,
	trialUsedAt: string | null | undefined,
) {
	const end = new Date(trialEndsAt);
	if (trialUsedAt) {
		const start = new Date(trialUsedAt);
		const totalDays = Math.round((end.getTime() - start.getTime()) / ONE_DAY_MS);
		if (totalDays >= MIN_TRIAL_DAYS && totalDays <= MAX_TRIAL_DAYS) {
			return { start, totalDays };
		}
	}
	return {
		start: addDays(end, -TRIAL_DURATION_DAYS),
		totalDays: TRIAL_DURATION_DAYS,
	};
}

export function formatDate(value: string | null | undefined) {
	if (!value) return null;
	return new Date(value).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
}

/** "August 12, 2026" -- the date format of the Billing Overview (Figma). */
export function formatLongDate(value: string | null | undefined) {
	if (!value) return null;
	return new Date(value).toLocaleDateString("en-US", {
		month: "long",
		day: "numeric",
		year: "numeric",
	});
}

/**
 * "Oct 26, 2026, 10:42 AM" -- same-day events (e.g. a trial started and
 * activated hours apart) are otherwise indistinguishable with date alone
 * (CI-439).
 */
export function formatDateTime(value: string | null | undefined) {
	if (!value) return null;
	return new Date(value).toLocaleString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});
}

/** Zero-padded trial dates, e.g. "Aug 05, 2026" / "Aug 19". */
export function formatTrialDate(value: Date, withYear = true) {
	return value.toLocaleDateString("en-US", {
		month: "short",
		day: "2-digit",
		...(withYear ? { year: "numeric" } : {}),
	});
}
