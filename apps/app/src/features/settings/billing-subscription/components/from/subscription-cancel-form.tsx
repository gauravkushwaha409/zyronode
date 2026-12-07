import { FormTextarea, useFormContext } from "@package/form";
import { Checkbox, Typography } from "@package/ui";
import { cn } from "@package/ui/lib/utils";
import { useCurrentSubscription } from "../../hooks/query/use-current-subscription.query";
import {
	CANCELLATION_REASON_LABELS,
	type CancellationReason,
	type CancelSubscriptionFormValues,
	cancellationReasonSchema,
} from "../../schemas/cancel-subscription.schema";

function formatDate(value: string | null | undefined) {
	if (!value) return null;
	return new Date(value).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
}

export function CancelSubscriptionForm() {
	const { watch, setValue } = useFormContext<CancelSubscriptionFormValues>();
	const selected = watch("reasons") ?? [];
	const { data } = useCurrentSubscription();
	const activeUntil = formatDate(data?.data?.data?.current_period_end);

	function toggle(reason: CancellationReason, checked: boolean) {
		const next = checked
			? [...selected, reason]
			: selected.filter((item) => item !== reason);
		setValue("reasons", next, { shouldValidate: true, shouldDirty: true });
	}

	return (
		<div className="flex flex-col gap-6 p-6">
			<Typography.T4 className="text-gray-500">
				Help us understand what went wrong.{" "}
				{activeUntil ? (
					<>
						Your plan stays active until{" "}
						<span className="font-semibold text-gray-950">{activeUntil}</span>.
					</>
				) : (
					"Your plan stays active until the end of your billing period."
				)}
			</Typography.T4>

			<fieldset className="flex flex-col gap-3">
				<legend className="sr-only">Reasons for cancelling</legend>
				{cancellationReasonSchema.options.map((reason) => {
					const checked = selected.includes(reason);
					const id = `cancel-reason-${reason}`;
					return (
						<label
							key={reason}
							htmlFor={id}
							className={cn(
								"flex h-12 cursor-pointer items-center gap-5 rounded-[6px] border px-4 transition-colors",
								checked
									? "border-primary-200 bg-primary-50"
									: "border-gray-200 bg-white-base hover:bg-gray-50",
							)}
						>
							<Checkbox
								id={id}
								checked={checked}
								onCheckedChange={(value) => toggle(reason, value === true)}
								className="rounded-full"
							/>
							<Typography.T3
								className={checked ? "text-gray-900 font-medium" : "text-gray-600"}
							>
								{CANCELLATION_REASON_LABELS[reason]}
							</Typography.T3>
						</label>
					);
				})}
			</fieldset>

			<FormTextarea
				name="otherReason"
				label="Others"
				placeholder="Anything else we should know..."
				rows={4}
				textareaProps={{ className: "min-h-[120px] resize-none" }}
			/>
		</div>
	);
}
