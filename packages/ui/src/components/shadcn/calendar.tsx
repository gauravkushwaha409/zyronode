import {
	ChevronDownIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
} from "lucide-react";
import * as React from "react";
import { type DayButton, DayPicker, type Locale } from "react-day-picker";
import { cn } from "#lib/utils";
import { Button, buttonVariants } from "../base-ui/button";

function Calendar({
	className,
	classNames,
	showOutsideDays = true,
	captionLayout = "label",
	buttonVariant = "ghost",
	locale,
	formatters,
	components,
	...props
}: React.ComponentProps<typeof DayPicker> & {
	buttonVariant?: React.ComponentProps<typeof Button>["variant"];
}) {
	return (
		<DayPicker
			className={cn(
				"group/calendar   [--cell-radius:var(--radius-md)] [--cell-size:--spacing(8)] in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent",
				String.raw`rtl:**:[.rdp-button\_next>svg]:rotate-180`,
				String.raw`rtl:**:[.rdp-button\_previous>svg]:rotate-180`,
				className,
			)}
			captionLayout={captionLayout}
			locale={locale}
			formatters={{
				formatMonthDropdown: (date) =>
					date.toLocaleString(locale?.code, { month: "short" }),
				formatWeekdayName: (date) =>
					date.toLocaleDateString(locale?.code, { weekday: "short" }),
				...formatters,
			}}
			classNames={{
				root: cn("w-fit"),
				months: cn("relative flex flex-col gap-4 md:flex-row"),
				month: cn("flex w-full flex-col gap-4 text-xs"),
				nav: cn(
					"absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1 ",
				),
				button_previous: cn(
					buttonVariants({ variant: buttonVariant }),
					"size-(--cell-size) p-0 select-none aria-disabled:opacity-50",
				),
				button_next: cn(
					buttonVariants({ variant: buttonVariant }),
					"size-(--cell-size) p-0 select-none aria-disabled:opacity-50",
				),
				month_caption: cn(
					"flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)",
				),
				dropdowns: cn(
					"flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium",
				),
				dropdown_root: cn("relative rounded-(--cell-radius)"),
				dropdown: cn("absolute inset-0 bg-popover opacity-0"),
				caption_label: cn(
					"font-medium select-none",
					captionLayout === "label"
						? "text-sm"
						: "flex items-center gap-1 rounded-(--cell-radius) text-sm [&>svg]:size-3.5 [&>svg]:",
				),
				month_grid: cn("w-full border-collapse"),
				weekdays: cn("flex"),
				weekday: cn(
					"flex-1 rounded-(--cell-radius) text-[0.8rem] font-semibold select-none",
				),
				week: cn("mt-1 flex w-full h-8.5 "),
				week_number_header: cn("w-(--cell-size) select-none"),
				week_number: cn("text-[0.8rem]  select-none"),
				day: cn(
					"group/day relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center select-none [&:last-child[data-selected=true]_button]:rounded-r-(--cell-radius) ",
					props.showWeekNumber
						? "[&:nth-child(2)[data-selected=true]_button]:rounded-l-(--cell-radius)"
						: "[&:first-child[data-selected=true]_button]:rounded-l-(--cell-radius)",
				),
				range_start: cn(
					"relative isolate z-0 after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-primary-100",
					// if this same day is ALSO range_end (i.e. single day selected), kill the bridge
					"has-[[data-range-end=true]]:after:hidden",
				),
				range_middle: cn("rounded-none"),
				range_end: cn(
					"relative isolate z-0 after:absolute after:inset-y-0 after:left-0 after:w-4 after:bg-primary-100",
					// if this same day is ALSO range_start, kill the bridge
					"has-[[data-range-start=true]]:after:hidden",
				),
				today: cn("rounded-(--cell-radius) bg-primary-100  "),
				outside: cn("text-gray-700!"),
				disabled: cn(" opacity-50"),
				hidden: cn("invisible"),
				...classNames,
			}}
			components={{
				Root: ({ className, rootRef, ...props }) => {
					return (
						<div
							data-slot="calendar"
							ref={rootRef}
							className={cn(className)}
							{...props}
						/>
					);
				},
				Chevron: ({ className, orientation, ...props }) => {
					if (orientation === "left") {
						return <ChevronLeftIcon className={cn("size-4", className)} {...props} />;
					}

					if (orientation === "right") {
						return (
							<ChevronRightIcon className={cn("size-4", className)} {...props} />
						);
					}

					return <ChevronDownIcon className={cn("size-4", className)} {...props} />;
				},
				DayButton: ({ ...props }) => (
					<CalendarDayButton locale={locale} {...props} />
				),
				WeekNumber: ({ children, ...props }) => {
					return (
						<td {...props}>
							<div className="flex size-(--cell-size)  items-center justify-center text-center">
								{children}
							</div>
						</td>
					);
				},
				...components,
			}}
			{...props}
		/>
	);
}

function CalendarDayButton({
	className,
	day,
	modifiers,
	locale,
	children,
	...props
}: React.ComponentProps<typeof DayButton> & {
	locale?: Partial<Locale> | undefined;
}) {
	const ref = React.useRef<HTMLButtonElement>(null);
	React.useEffect(() => {
		if (modifiers["focused"]) ref.current?.focus();
	}, [modifiers["focused"]]);

	return (
		<Button
			ref={ref}
			variant="ghost"
			size="icon"
			data-day={day.date.toLocaleDateString(locale?.code)}
			data-selected-single={
				modifiers["selected"] &&
				!modifiers["range_start"] &&
				!modifiers["range_end"] &&
				!modifiers["range_middle"]
			}
			data-range-start={modifiers["range_start"]}
			data-range-end={modifiers["range_end"]}
			data-range-middle={modifiers["range_middle"]}
			className={cn(
				// Base layout
				"relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 border-0 leading-none font-normal text-gray-950",

				// Range end
				"data-[range-end=true]:rounded-l-(--cell-radius)",
				"data-[range-end=true]:rounded-r-(--cell-radius)",
				"data-[range-end=true]:bg-primary-100",
				"data-[range-end=true]:text-gray-950",

				// Range middle
				"data-[range-middle=true]:rounded-none",
				"data-[range-middle=true]:bg-primary-100",
				"data-[range-middle=true]:text-gray-950",

				// Range start
				"data-[range-start=true]:rounded-l-(--cell-radius)",
				"data-[range-start=true]:rounded-r-(--cell-radius)",
				"data-[range-start=true]:bg-primary-100",
				"data-[range-start=true]:text-gray-950",

				// Single selected day
				"data-[selected-single=true]:bg-primary-100",
				"data-[selected-single=true]:text-gray-950",
				"data-[selected-single=true]:rounded-r-(--cell-radius)",
				"data-[selected-single=true]:rounded-l-(--cell-radius)",

				// Dark mode
				"dark:hover:text-foreground",

				// Child span (day number text) styling
				"[&>span]:text-xs",
				"[&>span]:opacity-70",
				className,
			)}
			{...props}
		>
			{children}
			{modifiers["today"] && (
				<span
					aria-hidden="true"
					className="pointer-events-none absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-primary-600"
				/>
			)}
		</Button>
	);
}

export { Calendar, CalendarDayButton };
