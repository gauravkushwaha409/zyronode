import { Module } from "@nestjs/common";
import { AuthModule } from "../../auth/auth.module";
import { StripeModule } from "../../infrastructure/stripe/stripe.module";
import { AdminStripeController } from "./admin-stripe.controller";
import { AdminStripeService } from "./admin-stripe.service";

@Module({
	imports: [AuthModule, StripeModule],
	controllers: [AdminStripeController],
	providers: [AdminStripeService],
})
export class AdminStripeModule {}
