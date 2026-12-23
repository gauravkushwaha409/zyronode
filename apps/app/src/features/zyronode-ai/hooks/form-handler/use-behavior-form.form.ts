import { useForm } from "@package/form";
import {
	type BehaviorFormSchema,
	behaviorFormSchema,
} from "../../schema/behavior-form.schema";

export function useBehaviorForm() {
	return useForm<BehaviorFormSchema>({
		schema: behaviorFormSchema,
		defaultValues: {
			master_enabled: true,
			participation_mode: "AI_FIRST",
			human_first_wait_seconds: 30,
			greeting_enabled: false,
			greeting_text: "",
		},
	});
}
