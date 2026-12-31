import { Module } from "@nestjs/common";
import { StripeModule } from "@/infrastructure/stripe/stripe.module";
import { UserCacheModule } from "@/shared/user-cache/user-cache.module";
import { BillingController } from "./controllers/billing.controller";
import { SubscriptionController } from "./controllers/subscription.controller";
import { BillingOrganizationRepository } from "./repositories/billing-organization.repository";
import { BillingService } from "./services/billing.service";
import { BillingOrganizationService } from "./services/billing-organization.service";
import { StripeWebhookService } from "./services/stripe-webhook.service";
import { SubscriptionService } from "./services/subscription.service";
import { SubscriptionScheduleService } from "./services/subscription-schedule.service";
import { SubscriptionHistoryService } from "./subscription-history.service";

@Module({
	imports: [StripeModule, UserCacheModule],
	controllers: [BillingController, SubscriptionController],
	providers: [
		BillingOrganizationService,
		StripeWebhookService,
		BillingService,
		SubscriptionHistoryService,
		SubscriptionService,
		SubscriptionScheduleService,
		BillingOrganizationRepository,
	],
})
export class BillingModule {}
