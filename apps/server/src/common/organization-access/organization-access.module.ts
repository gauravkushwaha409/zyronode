import { Module } from "@nestjs/common";
import { OrganizationAccessService } from "./organization-access.service";

/** Import it in a module that uses OrganizationMemberGuard or the service. */
@Module({
	providers: [OrganizationAccessService],
	exports: [OrganizationAccessService],
})
export class OrganizationAccessModule {}
