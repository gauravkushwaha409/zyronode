import { Module } from "@nestjs/common";
import { StripeModule } from "../stripe/stripe.module";
import { BillingController } from "./billing.controller";
import { BillingOrganizationService } from "./billing-organization.service";
import { BillingSyncService } from "./billing-sync.service";
import { BillingService } from "./billing.service";
import { SubscriptionHistoryService } from "./subscription-history.service";

@Module({
	imports: [StripeModule],
	controllers: [BillingController],
	providers: [
		BillingOrganizationService,
		BillingSyncService,
		BillingService,
		SubscriptionHistoryService,
	],
})
export class BillingModule {}
