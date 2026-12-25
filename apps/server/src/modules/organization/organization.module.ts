import { Module } from "@nestjs/common";
import { OrganizationController } from "./organization.controller";
import { OrganizationService } from "./organization.service";
import { RoleModule } from "./role/role.module";
import { TeamModule } from "./team/team.module";
import { TeamInvitationModule } from "./team-invitation/team-invitation.module";

@Module({
	imports: [RoleModule, TeamModule, TeamInvitationModule],
	controllers: [OrganizationController],
	providers: [OrganizationService],
})
export class OrganizationModule {}
