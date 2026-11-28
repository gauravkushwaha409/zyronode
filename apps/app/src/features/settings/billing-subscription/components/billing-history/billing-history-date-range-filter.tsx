import { Button, Calendar, type DateRange, PopoverWrapper } from "@package/ui";
import { useState } from "react";

function formatLabel(range?: DateRange) {
	if (!range?.from) return "Select date range";
	const one = (d: Date) =>
		d.toLocaleDateString("en-US", {
			month: "short",
			day: "numeric",
			year: "numeric",
		});
	if (!range.to || range.to.getTime() === range.from.getTime()) {
		return one(range.from);
	}
	return `${one(range.from)} – ${one(range.to)}`;
}

export function BillingHistoryDateRangeFilter({
	value,
	onChange,
}: {
	value?: DateRange;
	onChange: (range: DateRange | undefined) => void;
}) {
	const [open, setOpen] = useState(false);

	return (
		<PopoverWrapper
			open={open}
			onOpenChange={setOpen}
			Trigger={() => (
				<Button variant="secondary" leftIcon="calender" className="w-fit">
					{formatLabel(value)}
				</Button>
			)}
			popoverContentProps={{ align: "end", className: "w-fit p-3" }}
		>
			<Calendar
				mode="range"
				selected={value}
				onSelect={onChange}
				numberOfMonths={2}
				fixedWeeks
			/>
			{value?.from && (
				<div className="flex justify-end pt-2 border-t border-gray-100 mt-2">
					<Button
						variant="ghost"
						size="xs"
						className="w-fit"
						onClick={() => onChange(undefined)}
					>
						Clear
					</Button>
				</div>
			)}
		</PopoverWrapper>
	);
}
