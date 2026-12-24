import { Module } from "@nestjs/common";
import { StripeModule } from "../../../infrastructure/stripe/stripe.module";
import { AuthModule } from "../../auth/auth.module";
import { AdminStripeController } from "./admin-stripe.controller";
import { AdminStripeService } from "./admin-stripe.service";

@Module({
	imports: [AuthModule, StripeModule],
	controllers: [AdminStripeController],
	providers: [AdminStripeService],
})
export class AdminStripeModule {}
