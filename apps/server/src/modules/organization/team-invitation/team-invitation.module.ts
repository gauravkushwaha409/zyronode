import { Module } from "@nestjs/common";
import { OrganizationAccessModule } from "@/common/organization-access/organization-access.module";
import { EmailModule } from "@/infrastructure/email/email.module";
import { UserCacheModule } from "@/shared/user-cache/user-cache.module";
import { InvitationAcceptanceController } from "./invitation-acceptance.controller";
import { TeamInvitationController } from "./team-invitation.controller";
import { TeamInvitationService } from "./team-invitation.service";

@Module({
	imports: [OrganizationAccessModule, EmailModule, UserCacheModule],
	controllers: [TeamInvitationController, InvitationAcceptanceController],
	providers: [TeamInvitationService],
})
export class TeamInvitationModule {}
