import { Module } from "@nestjs/common";
import { StripeModule } from "../stripe/stripe.module";
import { BillingController } from "./billing.controller";
import { BillingOrganizationService } from "./billing-organization.service";
import { BillingSyncService } from "./billing-sync.service";
import { BillingService } from "./billing.service";
import { SubscriptionLifecycleController } from "./subscription-lifecycle.controller";
import { SubscriptionLifecycleService } from "./subscription-lifecycle.service";
import { SubscriptionHistoryService } from "./subscription-history.service";
import { SubscriptionScheduleService } from "./subscription-schedule.service";

@Module({
	imports: [StripeModule],
	controllers: [BillingController, SubscriptionLifecycleController],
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
