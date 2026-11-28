import { Avatar, Badge, Button, Icon, Skeleton, Typography } from "@package/ui";
import { useBillingAccessContacts } from "../../hooks/query/use-billing-access-contacts.query";
import type { BillingContact } from "../../types/billing-access.types";
import { BillingAccessRequest } from "./billing-access-request";

export const BILLING_LOCK_TITLE = "You don't have access to Billing";
const BILLING_LOCK_LINE =
	"Ask one of these people to change the plan, seats or payment details:";
const CONTACTS_ERROR_COPY = "Couldn't load the people who can help.";
const TITLE_ID = "billing-lock-title";

/**
 * Shown instead of Billing & Subscription to a member without View billing.
 * It reads only the contacts endpoint (no billing permission, no billing
 * data), so nothing about the plan, price, usage or invoices can leak here.
 * Its one write is the Request access button.
 */
export function BillingLockPage() {
	return (
		<section
			aria-labelledby={TITLE_ID}
			className="flex h-full flex-col items-center justify-center gap-6 px-6 py-12 text-center"
		>
			<span
				aria-hidden="true"
				className="flex size-14 items-center justify-center rounded-full bg-gray-50"
			>
				<Icon name="lock" size={24} className="text-gray-400" />
			</span>
			<div className="flex max-w-md flex-col gap-2">
				<Typography.H5
					as="h1"
					id={TITLE_ID}
					weight="semibold"
					className="text-gray-950"
				>
					{BILLING_LOCK_TITLE}
				</Typography.H5>
				<Typography.T4 className="text-gray-500">{BILLING_LOCK_LINE}</Typography.T4>
			</div>
			<BillingContactList />
		</section>
	);
}

function BillingContactList() {
	const { data, isPending, isError, refetch, isRefetching } =
		useBillingAccessContacts();

	if (isPending) {
		return (
			<div
				className="flex w-full max-w-md flex-col gap-2"
				role="status"
				aria-busy="true"
				aria-label="Loading contacts"
			>
				<Skeleton className="h-14 w-full" />
				<Skeleton className="h-14 w-full" />
			</div>
		);
	}

	if (isError) {
		return (
			<div className="flex flex-col items-center gap-3">
				<Typography.T4 role="alert" className="text-alert-600">
					{CONTACTS_ERROR_COPY}
				</Typography.T4>
				<Button
					variant="secondary"
					size="sm"
					isPending={isRefetching}
					onClick={() => refetch()}
				>
					Retry
				</Button>
			</div>
		);
	}

	const result = data?.data?.data;
	const contacts = result?.contacts ?? [];

	return (
		<>
			<ul className="flex w-full max-w-md flex-col divide-y divide-gray-200 rounded-[12px] border border-gray-300 bg-white-base text-left">
				{/* The server sends no member id; name + role key is the finest
				    identity available (role keys are unique per contact). */}
				{contacts.map((contact) => (
					<BillingContactRow
						key={`${contact.name}-${contact.role.key}`}
						contact={contact}
					/>
				))}
			</ul>
			<BillingAccessRequest
				lastRequestedAt={result?.last_requested_at ?? null}
				nextRequestAt={result?.next_request_at ?? null}
			/>
		</>
	);
}

function BillingContactRow({ contact }: { contact: BillingContact }) {
	return (
		<li className="flex items-center gap-3 px-4 py-3">
			<Avatar size="md" fallbackType="text" fallbackText={contact.name} />
			<Typography.T3 weight="medium" className="flex-1 truncate text-gray-950">
				{contact.name}
			</Typography.T3>
			<Badge variant="secondary" size="sm">
				{contact.role.name}
			</Badge>
		</li>
	);
}
