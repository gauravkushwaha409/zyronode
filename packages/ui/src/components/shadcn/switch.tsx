import { Switch as SwitchPrimitive } from "radix-ui";
import type * as React from "react";

import { cn } from "#lib/utils";

function Switch({
	className,
	size = "default",
	...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
	size?: "sm" | "default";
}) {
	return (
		<SwitchPrimitive.Root
			data-slot="switch"
			data-size={size}
			className={cn(
				// Base layout
				"peer group/switch relative inline-flex shrink-0 items-center",
				// Shape, border & focus ring
				"rounded-[365px] outline-none after:absolute after:-inset-x-3 after:-inset-y-2 aria-invalid:ring-3",
				// Margin, padding & size variants
				"p-[1.5px] data-[size=default]:h-4.25 data-[size=default]:w-7.5 data-[size=sm]:h-3.5 data-[size=sm]:w-6",
				// Animation
				"transition-all",
				// Dark mode (checked state)
				"data-[state=checked]:bg-primary",
				// Light mode (unchecked state)
				"data-[state=unchecked]:bg-gray-300",
				// Disabled state
				"data-disabled:bg-gray-200",
				className,
			)}
			{...props}
		>
			<SwitchPrimitive.Thumb
				data-slot="switch-thumb"
				className={cn(
					// Base look
					"pointer-events-none block rounded-full bg-white-base ring-0",
					// Size variants
					"group-data-[size=default]/switch:size-3.25 group-data-[size=sm]/switch:size-3",
					// Animation (slide between states)
					"transition-transform group-data-[state=checked]/switch:translate-x-[calc(100%-0.1px)] group-data-[state=sm]/switch:group-data-[state=checked]:translate-x-[calc(100%-2px)] group-data-[state=unchecked]/switch:translate-x-0",
				)}
			/>
		</SwitchPrimitive.Root>
	);
}

export { Switch };
