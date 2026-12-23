import { FormSwitch, FormWrapper } from "@package/form";
import { Button, PageHeader, Typography } from "@package/ui";
import { useParams } from "@tanstack/react-router";
import { useEffect } from "react";
import { MASTER_AI_LABEL, MASTER_AI_HINT } from "../constants";
import { useGetBehaviorQuery } from "../hooks/query/use-get-behavior.query";
import { useUpdateBehaviorMutation } from "../hooks/mutation/use-update-behavior.mutation";
import type { AiBehavior } from "../types";
import { useForm } from "@package/form";
import { z } from "zod";

const masterToggleSchema = z.object({
	master_enabled: z.boolean(),
});

type MasterToggleFormSchema = z.infer<typeof masterToggleSchema>;

const CARD_CLASS = "rounded-xl border border-gray-100 bg-white-base";

export function OverviewPage() {
	const { organization: organizationId } = useParams({ strict: false }) as {
		organization: string;
	};
	const form = useForm<MasterToggleFormSchema>({
		schema: masterToggleSchema,
		defaultValues: { master_enabled: true },
	});

	const behaviorQuery = useGetBehaviorQuery(organizationId);
	const updateBehavior = useUpdateBehaviorMutation(organizationId);

	const savedBehavior = behaviorQuery.data?.data.data;
	const isLoading = behaviorQuery.isLoading;
	const isError = behaviorQuery.isError;

	// Load saved behavior into form
	useEffect(() => {
		if (savedBehavior) {
			form.reset({ master_enabled: savedBehavior.masterEnabled });
		}
	}, [savedBehavior, form]);

	const handleToggle = form.handleSubmit(async (data) => {
		if (!savedBehavior) return;

		await updateBehavior.mutateAsync({
			organizationId,
			masterEnabled: data.master_enabled,
			participationMode: savedBehavior.participationMode,
			humanFirstWaitSeconds: savedBehavior.humanFirstWaitSeconds,
			greetingEnabled: savedBehavior.greetingEnabled,
			greetingText: savedBehavior.greetingText ?? undefined,
		});
	});

	const getModeLabel = (mode: AiBehavior["participationMode"]) => {
		switch (mode) {
			case "AI_FIRST":
				return "AI-first";
			case "HUMAN_FIRST":
				return "Human-first";
			case "OFF":
				return "Off";
			default:
				return "Unknown";
		}
	};

	const getModeDescription = (mode: AiBehavior["participationMode"]) => {
		switch (mode) {
			case "AI_FIRST":
				return "AI responds to customers first and hands over when necessary.";
			case "HUMAN_FIRST":
				return "Agents reply first. If no agent replies within the wait time, AI answers.";
			case "OFF":
				return "AI is disabled for this organization.";
			default:
				return "";
		}
	};

	if (isLoading) {
		return (
			<div className="p-6 space-y-6">
				<PageHeader title="Overview" description="Zyronode AI overview and configuration" />
				<div className={CARD_CLASS}>
					<div className="p-12 text-center animate-pulse space-y-4">
						<div className="h-8 bg-gray-200 rounded w-1/4 mx-auto" />
						<div className="h-4 bg-gray-200 rounded w-1/2 mx-auto" />
						<div className="h-4 bg-gray-200 rounded w-1/3 mx-auto" />
					</div>
				</div>
			</div>
		);
	}

	if (isError) {
		return (
			<div className="p-6 space-y-6">
				<PageHeader title="Overview" description="Zyronode AI overview and configuration" />
				<div className={CARD_CLASS}>
					<div className="p-6 text-center">
						<Typography.T3 weight="medium" className="text-red-600">
							Failed to load AI settings
						</Typography.T3>
						<Typography.T5 className="text-gray-500 mt-2">
							Please try again later.
						</Typography.T5>
						<Button
							variant="secondary"
							size="sm"
							className="mt-4 w-auto"
							onClick={() => behaviorQuery.refetch()}
						>
							Retry
						</Button>
					</div>
				</div>
			</div>
		);
	}

	if (!savedBehavior) {
		return (
			<div className="p-6 space-y-6">
				<PageHeader title="Overview" description="Zyronode AI overview and configuration" />
				<div className={CARD_CLASS}>
					<div className="p-12 text-center">
						<Typography.T3 weight="medium" className="text-gray-500">
							No AI settings found
						</Typography.T3>
					</div>
				</div>
			</div>
		);
	}

	return (
		<FormWrapper useFormMethods={form} formProps={{ onSubmit: handleToggle }}>
			<div className="p-6 space-y-6">
				<PageHeader
					title="Overview"
					description="Zyronode AI overview and configuration"
				/>

				{/* Master AI Toggle Card */}
				<div className={`${CARD_CLASS} p-6 space-y-6`}>
					<div className="flex flex-col gap-1">
						<Typography.T3 weight="medium" className="text-gray-950">
							{MASTER_AI_LABEL}
						</Typography.T3>
						<Typography.T5 className="text-gray-500">{MASTER_AI_HINT}</Typography.T5>
					</div>
					<div className="flex items-center justify-between">
						<div>
							<Typography.T4 weight="medium" className="text-gray-950">
								{savedBehavior.masterEnabled ? "Enabled" : "Disabled"}
							</Typography.T4>
							<Typography.T5 className="text-gray-500">
								{savedBehavior.masterEnabled
									? "Zyronode AI is active and can participate in conversations."
									: "Zyronode AI is turned off. No AI features will work."}
							</Typography.T5>
						</div>
						<FormSwitch
							name="master_enabled"
							label=""
							disabled={updateBehavior.isPending}
						/>
					</div>
				</div>

				{/* Current Configuration Card */}
				<div className={`${CARD_CLASS} p-6 space-y-4`}>
					<Typography.T3 weight="medium" className="text-gray-950">
						Current Configuration
					</Typography.T3>
					<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
						<div className="rounded-lg border border-gray-100 bg-white-base p-4">
							<Typography.T5 className="text-gray-500">Participation Mode</Typography.T5>
							<Typography.T3 weight="medium" className="text-gray-950 mt-1">
								{getModeLabel(savedBehavior.participationMode)}
							</Typography.T3>
							<Typography.T5 className="text-gray-500 mt-1">
								{getModeDescription(savedBehavior.participationMode)}
							</Typography.T5>
						</div>
						{/* Only show wait time for Human-first mode */}
						{savedBehavior.participationMode === "HUMAN_FIRST" && (
							<div className="rounded-lg border border-gray-100 bg-white-base p-4">
								<Typography.T5 className="text-gray-500">Wait Time</Typography.T5>
								<Typography.T3 weight="medium" className="text-gray-950 mt-1">
									{savedBehavior.humanFirstWaitSeconds}s
								</Typography.T3>
								<Typography.T5 className="text-gray-500 mt-1">
									Time before AI steps in when no agent replies
								</Typography.T5>
							</div>
						)}
						<div className="rounded-lg border border-gray-100 bg-white-base p-4">
							<Typography.T5 className="text-gray-500">Greeting</Typography.T5>
							<Typography.T3 weight="medium" className="text-gray-950 mt-1">
								{savedBehavior.greetingEnabled ? "Enabled" : "Disabled"}
							</Typography.T3>
							<Typography.T5 className="text-gray-500 mt-1">
								{savedBehavior.greetingEnabled
									? "AI sends greeting when conversation starts"
									: "No automatic greeting"}
							</Typography.T5>
						</div>
					</div>
				</div>

				{/* Quick Actions Card */}
				<div className={`${CARD_CLASS} p-6 space-y-4`}>
					<Typography.T3 weight="medium" className="text-gray-950">
						Quick Actions
					</Typography.T3>
					<div className="flex flex-wrap gap-3">
						<a
							href={`/${organizationId}/zyronode-ai/behavior`}
							className="inline-flex"
						>
							<Button variant="outline" size="sm">
								Configure Behavior
							</Button>
						</a>
					</div>
				</div>
			</div>
		</FormWrapper>
	);
}