import { useForm } from "@package/form";
import type { SubscriptionFormSchema } from "../../schema/subscription.schema";
import { subscriptionSchema } from "../../schema/subscription.schema";
import type { Subscription, SubscriptionPayload } from "../../types";

export const EMPTY_SUBSCRIPTION_VALUES: SubscriptionFormSchema = {
	name: "",
	slug: "",
	description: "",
	monthlyPrice: 0,
	annualPrice: 0,
	stripeProductId: "",
	stripeMonthlyPriceId: "",
	stripeAnnualPriceId: "",
	maxMembers: undefined,
	maxVisitors: undefined,
	isActive: true,
};

export function useSubscriptionForm(
	defaultValues?: Partial<SubscriptionFormSchema>,
) {
	const form = useForm<SubscriptionFormSchema>({
		defaultValues: { ...EMPTY_SUBSCRIPTION_VALUES, ...defaultValues },
		schema: subscriptionSchema,
	});

	return { form };
}

export function toFormValues(
	subscription?: Subscription,
): Partial<SubscriptionFormSchema> {
	return {
		name: subscription?.name ?? "",
		slug: subscription?.slug ?? "",
		description: subscription?.description ?? "",
		monthlyPrice: (subscription?.monthlyPrice ?? 0) / 100,
		annualPrice: (subscription?.annualPrice ?? 0) / 100,
		stripeProductId: subscription?.stripeProductId ?? "",
		stripeMonthlyPriceId: subscription?.stripeMonthlyPriceId ?? "",
		stripeAnnualPriceId: subscription?.stripeAnnualPriceId ?? "",
		maxMembers: subscription?.maxMembers ?? undefined,
		maxVisitors: subscription?.maxVisitors ?? undefined,
		isActive: subscription?.isActive ?? true,
	};
}

export function toSubscriptionPayload(
	values: SubscriptionFormSchema,
): SubscriptionPayload {
	return {
		name: values.name.trim(),
		slug: values.slug.trim(),
		description: values.description?.trim() || undefined,
		monthlyPrice: Math.round((values.monthlyPrice ?? 0) * 100),
		annualPrice: Math.round((values.annualPrice ?? 0) * 100),
		stripeMonthlyPriceId: values.stripeMonthlyPriceId?.trim() || undefined,
		stripeAnnualPriceId: values.stripeAnnualPriceId?.trim() || undefined,
		stripeProductId: values.stripeProductId?.trim() || undefined,
		maxMembers: values.maxMembers,
		maxVisitors: values.maxVisitors,
		isActive: values.isActive,
	};
}
