import type { Tooltip as TooltipPrimitive } from "radix-ui";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "../shadcn/tooltip";

interface TooltipWrapperProps {
	children: React.ReactNode;
	tootipProps?: React.ComponentProps<typeof TooltipPrimitive.Content>;
	tooltipTriggerProps?: React.ComponentProps<typeof TooltipPrimitive.Trigger>;
	tooltipContentProps?: React.ComponentProps<typeof TooltipPrimitive.Content>;
	tooltipText?: string | React.ReactNode;
}
export function TooltipWrapper({
	children,
	tooltipTriggerProps,
	tooltipContentProps,
	tootipProps,
	tooltipText,
}: TooltipWrapperProps) {
	return (
		<TooltipProvider>
			<Tooltip {...tootipProps}>
				<TooltipTrigger {...tooltipTriggerProps}>{children}</TooltipTrigger>
				<TooltipContent {...tooltipContentProps}>{tooltipText}</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	);
}
