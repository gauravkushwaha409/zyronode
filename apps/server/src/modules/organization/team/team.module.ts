import { Module } from "@nestjs/common";
import { OrganizationAccessModule } from "@/common/organization-access/organization-access.module";
import { TeamController } from "./team.controller";
import { TeamService } from "./team.service";

@Module({
	imports: [OrganizationAccessModule],
	controllers: [TeamController],
	providers: [TeamService],
})
export class TeamModule {}
