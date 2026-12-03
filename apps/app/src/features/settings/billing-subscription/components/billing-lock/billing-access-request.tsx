import { useInvalidates } from "@package/query";
import { Button, Typography } from "@package/ui";
import { useParams } from "@tanstack/react-router";
import { formatDistance } from "date-fns";
import { useEffect, useId, useRef, useState } from "react";
import {
	BILLING_ACCESS_ALREADY_HELD_CODE,
	BILLING_ACCESS_ALREADY_HELD_COPY,
	errorCodeOf,
} from "../../helpers/billing-access-errors";
import { useRequestBillingAccessMutation } from "../../hooks/mutation/use-request-billing-access.mutation";

const REQUEST_ACCESS_LABEL = "Request access";
const SENDING_LABEL = "Sending…";
const REQUEST_SENT_LABEL = "Request sent";
const SENDING_COPY = "Sending your request…";
const REQUEST_FAILED_COPY = "Couldn't send your request. Try again.";
const ALREADY_HELD_REFRESH_COPY = "Refresh the page to open Billing.";
const REFRESH_LABEL = "Refresh page";
const HOLD_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
/** Keeps "time ago" and "in {hours} hours" current, and ends the hold. */
const CLOCK_TICK_MS = 60 * 1000;

/**
 * `aria-disabled` keeps the button focusable (so its description is read and
 * focus is not dropped when it locks), so the disabled look is set here.
 */
const LOCKED_CLASS =
	"aria-disabled:cursor-not-allowed aria-disabled:bg-primary-200 aria-disabled:hover:bg-primary-200";

interface BillingAccessRequestProps {
	/** ISO time of the caller's live request, or null. */
	lastRequestedAt: string | null;
	/** ISO time the caller may ask again; null means they may ask now. */
	nextRequestAt: string | null;
}

/**
 * The lock page's Request access button. States: enabled; sending; "Request
 * sent" after a successful request (kept until the member leaves or
 * reloads, whatever the contacts cache or the browser clock say); locked
 * with the hold line while the 24-hour hold is live; and a 409
 * `billing_access_already_held`, which refreshes the member's access so the
 * billing page replaces the lock page. State changes are announced through
 * one polite live region, and the button stays focusable when locked.
 */
export function BillingAccessRequest({
	lastRequestedAt,
	nextRequestAt,
}: BillingAccessRequestProps) {
	const statusId = useId();
	const { organization } = useParams({ strict: false });
	const { invalidate } = useInvalidates();
	const mutation = useRequestBillingAccessMutation();
	// Closes the gap between a click and the re-render that locks the button.
	const inFlight = useRef(false);
	const [accessRefreshStuck, setAccessRefreshStuck] = useState(false);

	const errorCode = errorCodeOf(mutation.error);
	const alreadyHeld = errorCode === BILLING_ACCESS_ALREADY_HELD_CODE;
	const failed = mutation.isError && !alreadyHeld;
	// From the mutation itself: a contacts refetch or clock skew cannot undo it.
	const justSent = mutation.isSuccess;

	const nextAt = nextRequestAt ? Date.parse(nextRequestAt) : Number.NaN;
	const hasHold = Number.isFinite(nextAt);
	const now = useNow(CLOCK_TICK_MS, hasHold && !justSent);
	const onHold = hasHold && nextAt > now;

	useEffect(() => {
		if (!alreadyHeld) return;
		setAccessRefreshStuck(false);
		let timer: number | undefined;
		let active = true;
		// Refresh members + roles so useBillingAccess recomputes the grant.
		invalidate(["organization", organization])
			.catch((error: unknown) => {
				console.error("Failed to refresh billing access", error);
			})
			.finally(() => {
				// Still on the lock page once the refresh has settled (it failed,
				// or the grant has not reached it yet): offer a reload.
				timer = window.setTimeout(() => {
					if (active) setAccessRefreshStuck(true);
				}, 0);
			});
		return () => {
			active = false;
			window.clearTimeout(timer);
		};
	}, [alreadyHeld, invalidate, organization]);

	const locked = mutation.isPending || justSent || onHold || alreadyHeld;

	const send = () => {
		if (locked || inFlight.current) return;
		inFlight.current = true;
		mutation.mutate(undefined, {
			onSettled: () => {
				inFlight.current = false;
			},
		});
	};

	let statusLine: string | null = null;
	let statusVisible = true;
	if (mutation.isPending) {
		statusLine = SENDING_COPY;
		statusVisible = false;
	} else if (justSent) {
		// Announced once here; the button label says the same, so it does not
		// also describe the button.
		statusLine = REQUEST_SENT_LABEL;
		statusVisible = false;
	} else if (alreadyHeld) {
		statusLine = accessRefreshStuck
			? `${BILLING_ACCESS_ALREADY_HELD_COPY} ${ALREADY_HELD_REFRESH_COPY}`
			: BILLING_ACCESS_ALREADY_HELD_COPY;
	} else if (onHold) {
		statusLine = holdLine(lastRequestedAt, nextAt, now);
	}

	const label = mutation.isPending
		? SENDING_LABEL
		: justSent
			? REQUEST_SENT_LABEL
			: REQUEST_ACCESS_LABEL;
	const describesButton = statusLine !== null && statusLine !== label;

	return (
		<div className="flex w-full max-w-md flex-col items-center gap-2">
			<Button
				className={`w-full ${LOCKED_CLASS}`}
				aria-disabled={locked || undefined}
				aria-busy={mutation.isPending || undefined}
				aria-describedby={describesButton ? statusId : undefined}
				onClick={send}
			>
				{label}
			</Button>
			<Typography.T4
				id={statusId}
				role="status"
				aria-live="polite"
				className={statusVisible ? "text-gray-500" : "sr-only"}
			>
				{statusLine}
			</Typography.T4>
			{failed ? (
				<Typography.T4 role="alert" className="text-alert-600">
					{REQUEST_FAILED_COPY}
				</Typography.T4>
			) : null}
			{alreadyHeld && accessRefreshStuck ? (
				<Button
					variant="secondary"
					size="sm"
					className="w-auto"
					onClick={() => window.location.reload()}
				>
					{REFRESH_LABEL}
				</Button>
			) : null}
		</div>
	);
}

/** "Sent {time ago}. You can send another request in {hours} hours." */
function holdLine(lastRequestedAt: string | null, nextAt: number, now: number) {
	const parsedLast = lastRequestedAt ? Date.parse(lastRequestedAt) : Number.NaN;
	const sentAt = Number.isFinite(parsedLast) ? parsedLast : nextAt - HOLD_MS;
	// A browser clock behind the server must never read "Sent in …".
	const ago = formatDistance(Math.min(sentAt, now), now, { addSuffix: true });
	const remaining = nextAt - now;
	const wait =
		remaining <= HOUR_MS
			? "less than an hour"
			: `${Math.ceil(remaining / HOUR_MS)} hours`;
	return `Sent ${ago}. You can send another request in ${wait}.`;
}

/** The current time, refreshed every `intervalMs` while `enabled`. */
function useNow(intervalMs: number, enabled: boolean) {
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		if (!enabled) return;
		setNow(Date.now());
		const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
		return () => window.clearInterval(timer);
	}, [intervalMs, enabled]);
	return now;
}
