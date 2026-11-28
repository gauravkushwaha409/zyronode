import { Button, Icon, Skeleton, Typography } from "@package/ui";
import { cn } from "@package/ui/lib/utils";

const CARD = "rounded-[12px] border border-gray-300 bg-white-base";

/**
 * Loading state of the whole Overview (Figma "Loading State" 11576-26329):
 * status card, plan card with its info grid and features, and the usage card.
 * Shown instead of any plan state until the subscription is known, so a
 * workspace is never shown a made-up "Active" plan while it loads (CI-703).
 */
export function OverviewSkeleton() {
	return (
		<div
			className="grid gap-6 lg:grid-cols-[1fr_320px]"
			role="status"
			aria-busy="true"
			aria-label="Loading billing overview"
		>
			<div className="flex flex-col gap-6">
				<StatusCardSkeleton />
				<PlanCardSkeleton />
			</div>
			<UsageCardSkeleton />
		</div>
	);
}

function StatusCardSkeleton() {
	return (
		<section className={cn(CARD, "flex flex-col gap-4 px-6 py-5")}>
			<div className="flex items-start justify-between">
				<div className="flex flex-col gap-3">
					<Skeleton className="h-5.5 w-28" />
					<Skeleton className="h-5 w-48" />
					<Skeleton className="h-4 w-72" />
				</div>
				<Skeleton className="h-9 w-32" />
			</div>
		</section>
	);
}

function PlanCardSkeleton() {
	return (
		<section className={cn(CARD, "p-6")}>
			<div className="flex flex-col gap-5 border-b border-b-gray-300 pb-5">
				<div className="flex items-start justify-between gap-6">
					<div className="flex flex-1 flex-col gap-3">
						<Skeleton className="h-4 w-32" />
						<Skeleton className="h-3 w-full max-w-md" />
					</div>
					<div className="flex flex-col items-end gap-3">
						<Skeleton className="h-4 w-14" />
						<Skeleton className="h-3 w-14" />
					</div>
				</div>
				<div className="grid grid-cols-3 gap-2 rounded-md bg-gray-50 p-4">
					{["start", "cycle", "renewal"].map((key) => (
						<div key={key} className="flex flex-col gap-2">
							<Skeleton className="h-3 w-24" />
							<Skeleton className="h-3 w-16" />
						</div>
					))}
				</div>
				<Skeleton className="h-9 w-24" />
			</div>
			<div className="flex flex-col gap-3 pt-6">
				<Skeleton className="h-3 w-40" />
				<Skeleton className="h-3 w-full max-w-md" />
				<div className="mt-1 grid gap-x-4 gap-y-3 sm:grid-cols-2">
					{["a", "b", "c", "d"].map((key) => (
						<div key={key} className="flex items-center gap-3">
							<span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-gray-50 text-gray-300">
								<Icon name="tick" className="h-4 w-4" />
							</span>
							<Skeleton className="h-3 w-32" />
						</div>
					))}
				</div>
				<Skeleton className="h-3 w-16" />
			</div>
		</section>
	);
}

function UsageCardSkeleton() {
	return (
		<aside className={cn(CARD, "flex h-fit flex-col gap-5 p-5")}>
			<div className="flex flex-col gap-3 border-b border-b-gray-200 pb-5">
				<Skeleton className="h-3 w-20" />
				<Skeleton className="h-3 w-full" />
			</div>
			<UsageRowsSkeleton />
			<Skeleton className="h-8 w-full" />
		</aside>
	);
}

/** Placeholder usage rows: label, value and bar. */
export function UsageRowsSkeleton() {
	return (
		<div className="flex flex-col gap-5">
			{["agents", "visitors", "conversations", "storage"].map((key) => (
				<div key={key} className="flex flex-col gap-3">
					<div className="flex items-center justify-between">
						<Skeleton className="h-3 w-16" />
						<Skeleton className="h-3 w-12" />
					</div>
					<Skeleton className="h-2.75 w-full" />
				</div>
			))}
		</div>
	);
}

/**
 * A card whose data could not be loaded: what failed and a Retry, in place
 * of the card's content -- never an invented plan state (CI-703).
 */
export function OverviewCardError({
	title,
	message,
	onRetry,
	isRetrying = false,
}: {
	title: string;
	message: string;
	onRetry: () => void;
	isRetrying?: boolean;
}) {
	return (
		<section
			role="alert"
			className={cn(CARD, "flex items-start justify-between gap-4 px-6 py-5")}
		>
			<div className="flex flex-col gap-1">
				<Typography.T2 weight="semibold" className="text-gray-950">
					{title}
				</Typography.T2>
				<Typography.T4 className="text-gray-500">{message}</Typography.T4>
			</div>
			<Button
				variant="secondary"
				size="sm"
				className="w-fit shrink-0"
				rightIcon="refresh"
				isPending={isRetrying}
				onClick={onRetry}
			>
				Retry
			</Button>
		</section>
	);
}
