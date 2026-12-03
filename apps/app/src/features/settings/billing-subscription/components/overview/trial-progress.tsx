import { cn } from "@package/ui/lib/utils";

export function TrialProgress({
	daysElapsed,
	totalDays,
}: {
	daysElapsed: number;
	totalDays: number;
}) {
	return (
		<div className="mt-4 flex w-full max-w-[500px] gap-2">
			{Array.from({ length: totalDays })
				.map((_, index) => index)
				.map((day) => (
					<span
						key={`day-${day}`}
						className={cn(
							"h-[7px] flex-1 rounded-sm",
							// bg-alert-50 is tuned for subtle fills on dark surfaces (near-black
							// in dark mode, CI-419) and disappears against the page background
							// here; alert-500 at low opacity stays visibly red in both themes.
							day < daysElapsed ? "bg-alert-500" : "bg-alert-500/20",
						)}
					/>
				))}
		</div>
	);
}
