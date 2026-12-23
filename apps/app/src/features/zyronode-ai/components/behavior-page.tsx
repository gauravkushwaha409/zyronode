import { FormSwitch, FormTextarea, FormWrapper } from "@package/form";
import { Button, PageHeader, Typography } from "@package/ui";
import { useParams } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import {
	DISCARD_COPY,
	GREETING_SWITCH_LABEL,
	GREETING_TEXT_HINT,
	GREETING_TEXT_LABEL,
	GREETING_TITLE,
	INSERT_AI_NAME_COPY,
	MASTER_AI_HINT,
	MASTER_AI_LABEL,
	SAVE_CHANGES_COPY,
	SAVING_COPY,
	UNSAVED_CHANGES_COPY,
} from "../constants/ai-participant.constants";
import { useBehaviorForm } from "../hooks/form-handler/use-behavior-form.form";
import { useUpdateBehaviorMutation } from "../hooks/mutation/use-update-behavior.mutation";
import { useGetBehaviorQuery } from "../hooks/query/use-get-behavior.query";
import type { BehaviorFormSchema } from "../schema/behavior-form.schema";
import type { AiBehavior } from "../types";
import { AiParticipantCards } from "./ai-participant-cards";

/** Server settings → form values. Mode values are already API-shaped. */
function toBehaviorFormValues(behavior: AiBehavior): BehaviorFormSchema {
	return {
		master_enabled: behavior.masterEnabled,
		participation_mode: behavior.participationMode,
		human_first_wait_seconds: behavior.humanFirstWaitSeconds,
		greeting_enabled: behavior.greetingEnabled,
		greeting_text: behavior.greetingText ?? "",
	};
}

export function BehaviorPage() {
	// The $organization route guard guarantees this param is present.
	const { organization: organizationId } = useParams({ strict: false }) as {
		organization: string;
	};
	const form = useBehaviorForm();
	const greetingInput = useRef<HTMLTextAreaElement>(null);

	const {
		watch,
		formState: { isDirty: formIsDirty, isSubmitting },
		reset,
	} = form;

	const behaviorQuery = useGetBehaviorQuery(organizationId);
	const updateBehavior = useUpdateBehaviorMutation(organizationId);

	const savedBehavior = behaviorQuery.data?.data.data;

	const mode = watch("participation_mode");
	const wait = watch("human_first_wait_seconds") ?? "";
	const greetingEnabled = watch("greeting_enabled");
	const greetingText = watch("greeting_text") ?? "";
	const masterEnabled = watch("master_enabled");

	// Load the saved settings into the form once they arrive.
	useEffect(() => {
		if (savedBehavior) {
			reset(toBehaviorFormValues(savedBehavior));
		}
	}, [savedBehavior, reset]);

	const handleSave = form.handleSubmit(async (data) => {
		await updateBehavior.mutateAsync({
			organizationId,
			masterEnabled: data.master_enabled,
			participationMode: data.participation_mode,
			humanFirstWaitSeconds: data.human_first_wait_seconds ?? 30,
			greetingEnabled: data.greeting_enabled,
			greetingText: data.greeting_text || undefined,
		});
	});

	const handleDiscard = () => {
		reset(savedBehavior ? toBehaviorFormValues(savedBehavior) : undefined);
	};

	const insertAiName = () => {
		const text = greetingText;
		const start = greetingInput.current?.selectionStart ?? text.length;
		const end = greetingInput.current?.selectionEnd ?? text.length;
		const newText = text.slice(0, start) + "{AI name}" + text.slice(end);
		form.setValue("greeting_text", newText);
		const caret = start + "{AI name}".length;
		requestAnimationFrame(() => {
			greetingInput.current?.focus();
			greetingInput.current?.setSelectionRange(caret, caret);
		});
	};

	return (
		<FormWrapper useFormMethods={form} formProps={{ onSubmit: handleSave }}>
			<div className="p-6 space-y-6 pb-24">
				<div className="flex flex-wrap items-start justify-between gap-3">
					<PageHeader
						title="Behavior"
						description="Configure how Zyronode AI participates in conversations"
					/>
					<Button
						type="submit"
						size="sm"
						className="w-auto"
						disabled={!formIsDirty || isSubmitting}
					>
						{isSubmitting ? SAVING_COPY : SAVE_CHANGES_COPY}
					</Button>
				</div>

				{/* Master AI Toggle */}
				<section className="flex flex-col gap-5 rounded-[12px] border border-gray-100 bg-white-base p-5">
					<div className="flex flex-col gap-1">
						<Typography.T3 weight="medium" className="text-gray-950">
							{MASTER_AI_LABEL}
						</Typography.T3>
						<Typography.T5 className="text-gray-500">{MASTER_AI_HINT}</Typography.T5>
					</div>
					<FormSwitch name="master_enabled" label="" />
				</section>

				<AiParticipantCards
					loadState={
						behaviorQuery.isLoading
							? "loading"
							: behaviorQuery.isError
								? "error"
								: "ready"
					}
					onRetry={() => {
						behaviorQuery.refetch();
					}}
					retrying={behaviorQuery.isFetching}
					mode={mode}
					onModeChange={(newMode) => {
						form.setValue("participation_mode", newMode);
					}}
					wait={wait}
					onWaitChange={(newWait) => {
						const parsed = Number(newWait);
						form.setValue(
							"human_first_wait_seconds",
							newWait !== "" && Number.isFinite(parsed) ? parsed : undefined,
						);
					}}
					disabled={false}
					masterOff={!masterEnabled}
				/>

				{/* Greeting Section */}
				<section className="flex flex-col gap-5 rounded-[12px] border border-gray-100 bg-white-base p-5">
					<Typography.T3 weight="medium" className="text-gray-950">
						{GREETING_TITLE}
					</Typography.T3>
					<FormSwitch name="greeting_enabled" label={GREETING_SWITCH_LABEL} />
					<FormTextarea
						name="greeting_text"
						label={GREETING_TEXT_LABEL}
						hint={GREETING_TEXT_HINT}
						rows={3}
						textareaProps={{
							ref: greetingInput,
							disabled: !greetingEnabled,
						}}
					/>
					{greetingEnabled && (
						<div className="flex items-center gap-2">
							<Button
								type="button"
								variant="outline"
								size="xs"
								className="w-auto"
								onClick={insertAiName}
							>
								{INSERT_AI_NAME_COPY}
							</Button>
						</div>
					)}
				</section>

				{/* TODO: Add more behavior settings here (limits, etc.) */}

				{/* Unsaved changes bar at the bottom */}
				{formIsDirty && !isSubmitting && (
					<div
						role="status"
						className="fixed bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-4 rounded-[12px] border border-gray-100 bg-white-base px-4 py-2.5 shadow-lg"
					>
						<Typography.T4 weight="medium" className="text-gray-900">
							{UNSAVED_CHANGES_COPY}
						</Typography.T4>
						<Button
							type="button"
							variant="secondary"
							size="sm"
							className="w-auto"
							onClick={handleDiscard}
						>
							{DISCARD_COPY}
						</Button>
					</div>
				)}
			</div>
		</FormWrapper>
	);
}
