import {
	Body,
	Controller,
	Get,
	HttpCode,
	Post,
	Query,
	Res,
	UseGuards,
} from "@nestjs/common";
import {
	ApiBearerAuth,
	ApiOperation,
	ApiResponse,
	ApiTags,
} from "@nestjs/swagger";
import type { Response } from "express";
import { CurrentDbUser } from "@/common/decorator/param/current-db-user.decorator";
import { JwtAuthGuard } from "@/common/gaurds/jwt-auth.guard";
import type { CurrentDbUserRecord } from "@/common/pipes/load-user.pipe";
import { InvitationTokenDto } from "./dto/invitation-token.dto";
import { TeamInvitationService } from "./team-invitation.service";

/** For the invited person, who is not a member of the organization yet. */
@ApiTags("Team Invitations")
@Controller("team-invitations")
export class InvitationAcceptanceController {
	constructor(private readonly teamInvitationService: TeamInvitationService) {}

	// Public. The token is in the query because request paths are logged.
	@Get("preview")
	@ApiOperation({ summary: "Show an invitation before it is accepted" })
	@ApiResponse({ status: 200, description: "Invitation details" })
	@ApiResponse({ status: 410, description: "Invitation has expired" })
	preview(@Query() query: InvitationTokenDto) {
		return this.teamInvitationService.previewInvitation(query.token);
	}

	@Post("accept")
	@HttpCode(200)
	@UseGuards(JwtAuthGuard)
	@ApiBearerAuth()
	@ApiOperation({ summary: "Join the organization that sent the invitation" })
	@ApiResponse({ status: 200, description: "Joined the organization" })
	@ApiResponse({
		status: 403,
		description: "Wrong or unverified email, or the member limit is reached",
	})
	accept(
		@Body() dto: InvitationTokenDto,
		@CurrentDbUser() user: CurrentDbUserRecord,
		@Res({ passthrough: true }) response: Response,
	) {
		return this.teamInvitationService.acceptInvitation(dto.token, user, response);
	}
}
