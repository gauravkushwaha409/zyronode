import { useEffect } from "react";
import { Button, PageHeader, Typography } from "@package/ui";
import { FormWrapper } from "@package/form";
import { AiParticipantCards } from "./ai-participant-cards";
import { useBehaviorForm } from "../hooks/form-handler/use-behavior-form.form";
import {
	DISCARD_COPY,
	SAVE_CHANGES_COPY,
	SAVING_COPY,
	UNSAVED_CHANGES_COPY,
} from "../constants/ai-participant.constants";

export function BehaviorPage() {
	const form = useBehaviorForm();

	const {
		watch,
		formState: { isDirty: formIsDirty, isSubmitting },
		reset,
	} = form;

	const mode = watch("participation_mode");
	const wait = watch("human_first_wait_seconds") ?? "30";

	// TODO: Replace with actual API call to fetch participation mode
	// For now, using local state defaults
	useEffect(() => {
		// Simulate loading saved values from API
		// reset({ participation_mode: savedMode, human_first_wait_seconds: savedWait });
	}, []);

	const handleSave = form.handleSubmit(async (data) => {
		// TODO: Call API to save changes
		console.log("Saving behavior settings:", data);
		// For now, just simulate saving
		await new Promise((resolve) => setTimeout(resolve, 1000));
	});

	const handleDiscard = () => {
		// TODO: Reset to saved values from API
		reset();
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
				
				<AiParticipantCards
					loadState="ready"
					onRetry={() => {
						// TODO: Implement retry logic
					}}
					retrying={false}
					mode={mode}
					onModeChange={(newMode) => {
						form.setValue("participation_mode", newMode);
					}}
					wait={wait}
					onWaitChange={(newWait) => {
						form.setValue("human_first_wait_seconds", newWait);
					}}
					disabled={false}
					masterOff={false}
				/>

				{/* TODO: Add more behavior settings here (greeting, limits, etc.) */}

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