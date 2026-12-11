import {
	type AxiosInstance,
	type AxiosRequestConfig,
	BaseAPIService,
} from "@package/api-client";
import { CONFIG } from "@/config";
import type {
	BillingAccessContactsQuery,
	RecordBillingViewedMutation,
	RequestBillingAccessMutation,
} from "../types/billing-access.types";
import type {
	BillingHistoryFilterParams,
	BillingHistoryQuery,
	DownloadInvoicePdfMutation,
	ExportBillingHistoryMutation,
	PayInvoiceMutation,
} from "../types/billing-history.types";
import type {
	CancelCheckoutAttemptMutation,
	CheckoutPreviewQuery,
	CreateCheckoutSessionMutation,
	CurrentCheckoutAttemptQuery,
	LatestCheckoutResultQuery,
} from "../types/checkout.types";
import type {
	AddPaymentMethodMutation,
	ConfirmBackupPaymentMethodSetupMutation,
	ConfirmPaymentMethodSetupMutation,
	ListPaymentMethodsQuery,
	MainPaymentMethodQuery,
	MakePaymentMethodMainMutation,
	RemovePaymentMethodMutation,
	ReorderBackupPaymentMethodsMutation,
	StartCardSetupMutation,
	StartPaymentMethodSetupMutation,
} from "../types/payment-method.types";
import type {
	PlanListQuery,
	WorkspacePlanListQuery,
} from "../types/plan.types";
import type {
	CancelScheduledCycleSwitchMutation,
	CancelScheduledDowngradeMutation,
	CancelSubscriptionMutation,
	CompletePendingPlanChangeMutation,
	CurrentSubscriptionQuery,
	DowngradePreviewQuery,
	ResumeSubscriptionMutation,
	ScheduleCycleSwitchToMonthlyMutation,
	ScheduleDowngradeMutation,
	StartTrialMutation,
	SwitchCycleToAnnualMutation,
	SwitchToAnnualPreviewQuery,
	SwitchToMonthlyPreviewQuery,
	UpgradePreviewQuery,
	UpgradeSubscriptionMutation,
} from "../types/subscription.types";
import type {
	SubscriptionHistoryParams,
	SubscriptionHistoryQuery,
} from "../types/subscription-history.types";
import type { UpcomingInvoiceQuery } from "../types/upcoming-invoice.types";
import type { CheckStorageMutation, UsageQuery } from "../types/usage.types";
import { mockBillingHttp } from "./mock-billing-http";

// Subscription lifecycle, plans, history and upcoming-invoice routes are real
// (see REAL_ROUTES in mock-billing-http); the transport forwards those to
// `apiClient` and still mocks access, usage, trial, storage and invoices.
const billingHttp: AxiosInstance = mockBillingHttp;

class BillingSubscriptionApiService extends BaseAPIService {
	/** Lock-page contacts. Needs no billing permission and reads no billing data. */
	async getAccessContacts(axiosConfiguration?: AxiosRequestConfig) {
		return super.get<
			BillingAccessContactsQuery.ServerResponseType["data"],
			BillingAccessContactsQuery.AxiosResponseType
		>(CONFIG.ENDPOINTS.BILLING.ACCESS.CONTACTS, axiosConfiguration);
	}

	/** Records one `billing.viewed` per page open (deduped by `view_id`). */
	async recordBillingViewed(
		payload: RecordBillingViewedMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			RecordBillingViewedMutation.ServerResponseType["data"],
			RecordBillingViewedMutation.AxiosResponseType,
			RecordBillingViewedMutation.Payload
		>(CONFIG.ENDPOINTS.BILLING.ACCESS.VIEWED, payload, axiosConfiguration);
	}

	/**
	 * Asks the Owner and Billing members for billing access. No body; at most
	 * one request per member per 24 hours, so a repeat is answered, not sent.
	 */
	async requestBillingAccess(axiosConfiguration?: AxiosRequestConfig) {
		return super.post<
			RequestBillingAccessMutation.ServerResponseType["data"],
			RequestBillingAccessMutation.AxiosResponseType
		>(CONFIG.ENDPOINTS.BILLING.ACCESS.REQUESTS, undefined, axiosConfiguration);
	}

	async listPlans(axiosConfiguration?: AxiosRequestConfig) {
		return super.get<
			PlanListQuery.ServerResponseType["data"],
			PlanListQuery.AxiosResponseType
		>(CONFIG.ENDPOINTS.BILLING.PLANS, axiosConfiguration);
	}

	async listWorkspacePlans(axiosConfiguration?: AxiosRequestConfig) {
		return super.get<
			WorkspacePlanListQuery.ServerResponseType["data"],
			WorkspacePlanListQuery.AxiosResponseType
		>(CONFIG.ENDPOINTS.BILLING.WORKSPACE_PLANS, axiosConfiguration);
	}

	async getCurrentSubscription(axiosConfiguration?: AxiosRequestConfig) {
		return super.get<
			CurrentSubscriptionQuery.ServerResponseType["data"],
			CurrentSubscriptionQuery.AxiosResponseType
		>(
			CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.CURRENT_SUBSCRIPTION,
			axiosConfiguration,
		);
	}

	async previewUpgrade(
		payload: UpgradeSubscriptionMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			UpgradePreviewQuery.ServerResponseType["data"],
			UpgradePreviewQuery.AxiosResponseType,
			UpgradeSubscriptionMutation.Payload
		>(
			CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.UPGRADE_PREVIEW,
			payload,
			axiosConfiguration,
		);
	}

	async upgradeSubscription(
		payload: UpgradeSubscriptionMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			UpgradeSubscriptionMutation.ServerResponseType["data"],
			UpgradeSubscriptionMutation.AxiosResponseType,
			UpgradeSubscriptionMutation.Payload
		>(CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.UPGRADE, payload, axiosConfiguration);
	}

	async previewDowngrade(
		payload: ScheduleDowngradeMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			DowngradePreviewQuery.ServerResponseType["data"],
			DowngradePreviewQuery.AxiosResponseType,
			ScheduleDowngradeMutation.Payload
		>(
			CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.DOWNGRADE_PREVIEW,
			payload,
			axiosConfiguration,
		);
	}

	async scheduleDowngrade(
		payload: ScheduleDowngradeMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			ScheduleDowngradeMutation.ServerResponseType["data"],
			ScheduleDowngradeMutation.AxiosResponseType,
			ScheduleDowngradeMutation.Payload
		>(
			CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.DOWNGRADE,
			payload,
			axiosConfiguration,
		);
	}

	async startTrial(
		payload: StartTrialMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			StartTrialMutation.ServerResponseType["data"],
			StartTrialMutation.AxiosResponseType,
			StartTrialMutation.Payload
		>(
			CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.START_TRIAL,
			payload,
			axiosConfiguration,
		);
	}

	async createCheckoutSession(
		payload: CreateCheckoutSessionMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			CreateCheckoutSessionMutation.ServerResponseType["data"],
			CreateCheckoutSessionMutation.AxiosResponseType,
			CreateCheckoutSessionMutation.Payload
		>(CONFIG.ENDPOINTS.BILLING.CHECKOUT_SESSION, payload, axiosConfiguration);
	}

	async previewCheckout(
		payload: CheckoutPreviewQuery.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			CheckoutPreviewQuery.ServerResponseType["data"],
			CheckoutPreviewQuery.AxiosResponseType,
			CheckoutPreviewQuery.Payload
		>(CONFIG.ENDPOINTS.BILLING.CHECKOUT.PREVIEW, payload, axiosConfiguration);
	}

	async getUsage(axiosConfiguration?: AxiosRequestConfig) {
		return super.get<
			UsageQuery.ServerResponseType["data"],
			UsageQuery.AxiosResponseType
		>(CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.USAGE, axiosConfiguration);
	}

	async checkStorage(payload: CheckStorageMutation.Payload) {
		return super.get<
			CheckStorageMutation.ServerResponseType["data"],
			CheckStorageMutation.AxiosResponseType
		>(CONFIG.ENDPOINTS.BILLING.STORAGE.CHECK, { params: payload });
	}

	async getUpcomingInvoice(axiosConfiguration?: AxiosRequestConfig) {
		return super.get<
			UpcomingInvoiceQuery.ServerResponseType["data"],
			UpcomingInvoiceQuery.AxiosResponseType
		>(CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.UPCOMING_INVOICE, axiosConfiguration);
	}

	async getCurrentCheckoutAttempt(axiosConfiguration?: AxiosRequestConfig) {
		return super.get<
			CurrentCheckoutAttemptQuery.ServerResponseType["data"],
			CurrentCheckoutAttemptQuery.AxiosResponseType
		>(CONFIG.ENDPOINTS.BILLING.CHECKOUT.CURRENT_ATTEMPT, axiosConfiguration);
	}

	async getLatestCheckoutResult(axiosConfiguration?: AxiosRequestConfig) {
		return super.get<
			LatestCheckoutResultQuery.ServerResponseType["data"],
			LatestCheckoutResultQuery.AxiosResponseType
		>(CONFIG.ENDPOINTS.BILLING.CHECKOUT.LATEST_RESULT, axiosConfiguration);
	}

	async cancelCheckoutAttempt(
		payload: CancelCheckoutAttemptMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			CancelCheckoutAttemptMutation.ServerResponseType["data"],
			CancelCheckoutAttemptMutation.AxiosResponseType
		>(
			CONFIG.ENDPOINTS.BILLING.CHECKOUT.CANCEL_ATTEMPT(payload.attempt_uuid),
			undefined,
			axiosConfiguration,
		);
	}

	/** The reasons are optional: an older backend ignores the body. */
	async cancelSubscription(
		payload?: CancelSubscriptionMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			CancelSubscriptionMutation.ServerResponseType["data"],
			CancelSubscriptionMutation.AxiosResponseType
		>(CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.CANCEL, payload, axiosConfiguration);
	}

	async resumeSubscription(axiosConfiguration?: AxiosRequestConfig) {
		return super.post<
			ResumeSubscriptionMutation.ServerResponseType["data"],
			ResumeSubscriptionMutation.AxiosResponseType
		>(
			CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.RESUME,
			undefined,
			axiosConfiguration,
		);
	}

	async previewSwitchToAnnual(
		payload: SwitchCycleToAnnualMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return this.post<
			SwitchToAnnualPreviewQuery.ServerResponseType["data"],
			SwitchToAnnualPreviewQuery.AxiosResponseType,
			SwitchCycleToAnnualMutation.Payload
		>(
			CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.CYCLE_SWITCH_TO_ANNUAL_PREVIEW,
			payload,
			axiosConfiguration,
		);
	}

	async previewScheduleSwitchToMonthly(
		payload: ScheduleCycleSwitchToMonthlyMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return this.post<
			SwitchToMonthlyPreviewQuery.ServerResponseType["data"],
			SwitchToMonthlyPreviewQuery.AxiosResponseType,
			ScheduleCycleSwitchToMonthlyMutation.Payload
		>(
			CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION
				.CYCLE_SCHEDULE_SWITCH_TO_MONTHLY_PREVIEW,
			payload,
			axiosConfiguration,
		);
	}

	async switchCycleToAnnual(
		payload: SwitchCycleToAnnualMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			SwitchCycleToAnnualMutation.ServerResponseType["data"],
			SwitchCycleToAnnualMutation.AxiosResponseType,
			SwitchCycleToAnnualMutation.Payload
		>(
			CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.CYCLE_SWITCH_TO_ANNUAL,
			payload,
			axiosConfiguration,
		);
	}

	async completePendingPlanChange(axiosConfiguration?: AxiosRequestConfig) {
		return super.post<
			CompletePendingPlanChangeMutation.ServerResponseType["data"],
			CompletePendingPlanChangeMutation.AxiosResponseType
		>(
			CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.PENDING_CHANGE_COMPLETE,
			undefined,
			axiosConfiguration,
		);
	}

	async scheduleCycleSwitchToMonthly(
		payload: ScheduleCycleSwitchToMonthlyMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			ScheduleCycleSwitchToMonthlyMutation.ServerResponseType["data"],
			ScheduleCycleSwitchToMonthlyMutation.AxiosResponseType,
			ScheduleCycleSwitchToMonthlyMutation.Payload
		>(
			CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.CYCLE_SCHEDULE_SWITCH_TO_MONTHLY,
			payload,
			axiosConfiguration,
		);
	}

	async cancelScheduledCycleSwitch(axiosConfiguration?: AxiosRequestConfig) {
		return super.post<
			CancelScheduledCycleSwitchMutation.ServerResponseType["data"],
			CancelScheduledCycleSwitchMutation.AxiosResponseType
		>(
			CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.CYCLE_CANCEL_SCHEDULED_SWITCH,
			undefined,
			axiosConfiguration,
		);
	}

	async cancelScheduledDowngrade(axiosConfiguration?: AxiosRequestConfig) {
		return super.post<
			CancelScheduledDowngradeMutation.ServerResponseType["data"],
			CancelScheduledDowngradeMutation.AxiosResponseType
		>(
			CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.DOWNGRADE_CANCEL,
			undefined,
			axiosConfiguration,
		);
	}

	async getMainPaymentMethod(axiosConfiguration?: AxiosRequestConfig) {
		return super.get<
			MainPaymentMethodQuery.ServerResponseType["data"],
			MainPaymentMethodQuery.AxiosResponseType
		>(CONFIG.ENDPOINTS.BILLING.PAYMENT_METHOD.MAIN, axiosConfiguration);
	}

	async listPaymentMethods(axiosConfiguration?: AxiosRequestConfig) {
		return super.get<
			ListPaymentMethodsQuery.ServerResponseType["data"],
			ListPaymentMethodsQuery.AxiosResponseType
		>(CONFIG.ENDPOINTS.BILLING.PAYMENT_METHOD.LIST, axiosConfiguration);
	}

	async startCardSetup(axiosConfiguration?: AxiosRequestConfig) {
		return super.post<
			StartCardSetupMutation.ServerResponseType["data"],
			StartCardSetupMutation.AxiosResponseType
		>(
			CONFIG.ENDPOINTS.BILLING.PAYMENT_METHOD.SETUP_INTENT,
			undefined,
			axiosConfiguration,
		);
	}

	async addPaymentMethod(
		payload: AddPaymentMethodMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			AddPaymentMethodMutation.ServerResponseType["data"],
			AddPaymentMethodMutation.AxiosResponseType,
			AddPaymentMethodMutation.Payload
		>(CONFIG.ENDPOINTS.BILLING.PAYMENT_METHOD.ADD, payload, axiosConfiguration);
	}

	async startPaymentMethodSetup(
		payload: StartPaymentMethodSetupMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			StartPaymentMethodSetupMutation.ServerResponseType["data"],
			StartPaymentMethodSetupMutation.AxiosResponseType,
			StartPaymentMethodSetupMutation.Payload
		>(CONFIG.ENDPOINTS.BILLING.PAYMENT_METHOD.SETUP, payload, axiosConfiguration);
	}

	async confirmPaymentMethodSetup(
		payload: ConfirmPaymentMethodSetupMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			ConfirmPaymentMethodSetupMutation.ServerResponseType["data"],
			ConfirmPaymentMethodSetupMutation.AxiosResponseType,
			ConfirmPaymentMethodSetupMutation.Payload
		>(
			CONFIG.ENDPOINTS.BILLING.PAYMENT_METHOD.CONFIRM,
			payload,
			axiosConfiguration,
		);
	}

	async confirmBackupPaymentMethodSetup(
		payload: ConfirmBackupPaymentMethodSetupMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			ConfirmBackupPaymentMethodSetupMutation.ServerResponseType["data"],
			ConfirmBackupPaymentMethodSetupMutation.AxiosResponseType,
			ConfirmBackupPaymentMethodSetupMutation.Payload
		>(
			CONFIG.ENDPOINTS.BILLING.PAYMENT_METHOD.BACKUP_CONFIRM,
			payload,
			axiosConfiguration,
		);
	}

	async reorderBackupPaymentMethods(
		payload: ReorderBackupPaymentMethodsMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			ReorderBackupPaymentMethodsMutation.ServerResponseType["data"],
			ReorderBackupPaymentMethodsMutation.AxiosResponseType,
			ReorderBackupPaymentMethodsMutation.Payload
		>(
			CONFIG.ENDPOINTS.BILLING.PAYMENT_METHOD.BACKUP_REORDER,
			payload,
			axiosConfiguration,
		);
	}

	async makePaymentMethodMain(
		payload: MakePaymentMethodMainMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			MakePaymentMethodMainMutation.ServerResponseType["data"],
			MakePaymentMethodMainMutation.AxiosResponseType
		>(
			CONFIG.ENDPOINTS.BILLING.PAYMENT_METHOD.MAKE_MAIN(
				payload.payment_method_uuid,
			),
			undefined,
			axiosConfiguration,
		);
	}

	async removePaymentMethod(
		payload: RemovePaymentMethodMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.delete<RemovePaymentMethodMutation.ServerResponseType["data"]>(
			CONFIG.ENDPOINTS.BILLING.PAYMENT_METHOD.REMOVE(payload.payment_method_uuid),
			axiosConfiguration,
		);
	}

	async listInvoices(
		params?: BillingHistoryFilterParams,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.get<
			BillingHistoryQuery.ServerResponseType["data"],
			BillingHistoryQuery.AxiosResponseType
		>(CONFIG.ENDPOINTS.BILLING.INVOICES.LIST, {
			...axiosConfiguration,
			params,
		});
	}

	async exportInvoices(
		params: ExportBillingHistoryMutation.Payload,
		axiosConfiguration?: AxiosRequestConfig,
	): Promise<ExportBillingHistoryMutation.AxiosResponseType> {
		return billingHttp.get<Blob>(CONFIG.ENDPOINTS.BILLING.INVOICES.EXPORT, {
			...axiosConfiguration,
			params,
			responseType: "blob",
		}) as unknown as Promise<ExportBillingHistoryMutation.AxiosResponseType>;
	}

	async downloadInvoicePdf(
		invoiceUuid: string,
		axiosConfiguration?: AxiosRequestConfig,
	): Promise<DownloadInvoicePdfMutation.AxiosResponseType> {
		return billingHttp.get<Blob>(
			CONFIG.ENDPOINTS.BILLING.INVOICES.PDF(invoiceUuid),
			{
				...axiosConfiguration,
				responseType: "blob",
			},
		) as unknown as Promise<DownloadInvoicePdfMutation.AxiosResponseType>;
	}

	async payInvoice(
		invoiceUuid: string,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.post<
			PayInvoiceMutation.ServerResponseType["data"],
			PayInvoiceMutation.AxiosResponseType,
			undefined
		>(
			CONFIG.ENDPOINTS.BILLING.INVOICES.PAY(invoiceUuid),
			undefined,
			axiosConfiguration,
		);
	}

	async listSubscriptionHistory(
		params?: SubscriptionHistoryParams,
		axiosConfiguration?: AxiosRequestConfig,
	) {
		return super.get<
			SubscriptionHistoryQuery.ServerResponseType["data"],
			SubscriptionHistoryQuery.AxiosResponseType
		>(CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION.HISTORY, {
			...axiosConfiguration,
			params: { limit: 100, ...params },
		});
	}
}

export const billingSubscriptionApiService = new BillingSubscriptionApiService(
	billingHttp,
);
