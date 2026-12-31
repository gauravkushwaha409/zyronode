import { Module } from "@nestjs/common";
import { UserCacheModule } from "@/shared/user-cache/user-cache.module";
import { OrganizationController } from "./organization.controller";
import { OrganizationService } from "./organization.service";
import { RoleModule } from "./role/role.module";
import { TeamModule } from "./team/team.module";
import { TeamInvitationModule } from "./team-invitation/team-invitation.module";

@Module({
	imports: [RoleModule, TeamModule, TeamInvitationModule, UserCacheModule],
	controllers: [OrganizationController],
	providers: [OrganizationService],
})
export class OrganizationModule {}
