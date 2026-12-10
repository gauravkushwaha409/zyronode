import { Module } from "@nestjs/common";
import { StripeModule } from "../stripe/stripe.module";
import { BillingController } from "./controllers/billing.controller";
import { BillingService } from "./services/billing.service";
import { BillingOrganizationService } from "./services/billing-organization.service";
import { OrganizationRepository } from "./repositories/billing-organization.repository";
import { BillingSyncService } from "./services/billing-sync.service";
import { PaymentIntegrationController } from "./controllers/payment-integration.controller";
import { SubscriptionHistoryService } from "./subscription-history.service";
import { SubscriptionLifecycleController } from "./controllers/subscription-lifecycle.controller";
import { SubscriptionLifecycleService } from "./services/subscription-lifecycle.service";
import { SubscriptionScheduleService } from "./services/subscription-schedule.service";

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
		OrganizationRepository,
	],
})
export class BillingModule {}
