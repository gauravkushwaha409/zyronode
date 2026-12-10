import { Module } from "@nestjs/common";
import { StripeModule } from "../stripe/stripe.module";
import { BillingController } from "./billing.controller";
import { BillingService } from "./billing.service";
import { BillingOrganizationService } from "./billing-organization.service";
import { BillingSyncService } from "./billing-sync.service";
import { PaymentIntegrationController } from "./payment-integration.controller";
import { SubscriptionHistoryService } from "./subscription-history.service";
import { SubscriptionLifecycleController } from "./subscription-lifecycle.controller";
import { SubscriptionLifecycleService } from "./subscription-lifecycle.service";
import { SubscriptionScheduleService } from "./subscription-schedule.service";

@Module({
	imports: [StripeModule],
	controllers: [
		BillingController,
		PaymentIntegrationController,
		SubscriptionLifecycleController,
	],
	providers: [
		BillingOrganizationService,
		BillingSyncService,
		BillingService,
		SubscriptionHistoryService,
		SubscriptionLifecycleService,
		SubscriptionScheduleService,
	],
})
export class BillingModule {}
