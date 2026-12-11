import { Module } from "@nestjs/common";
import { StripeModule } from "../stripe/stripe.module";
import { BillingController } from "./controllers/billing.controller";
import { PaymentIntegrationController } from "./controllers/payment-integration.controller";
import { SubscriptionLifecycleController } from "./controllers/subscription-lifecycle.controller";
import { OrganizationRepository } from "./repositories/billing-organization.repository";
import { BillingService } from "./services/billing.service";
import { BillingOrganizationService } from "./services/billing-organization.service";
import { BillingSyncService } from "./services/billing-sync.service";
import { SubscriptionLifecycleService } from "./services/subscription-lifecycle.service";
import { SubscriptionScheduleService } from "./services/subscription-schedule.service";
import { SubscriptionHistoryService } from "./subscription-history.service";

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
