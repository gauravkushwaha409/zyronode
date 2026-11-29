import { Module } from "@nestjs/common";
import { AdminOrganizationModule } from "./organization/admin-organization.module";
import { AdminPlanModule } from "./plan/admin-plan.module";
import { AdminRoleModule } from "./role/admin-role.module";
import { AdminStripeModule } from "./stripe/admin-stripe.module";
import { AdminUserModule } from "./user/admin-user.module";

@Module({
	imports: [
		AdminOrganizationModule,
		AdminUserModule,
		AdminRoleModule,
		AdminPlanModule,
		AdminStripeModule,
	],
})
export class AdminModule {}
