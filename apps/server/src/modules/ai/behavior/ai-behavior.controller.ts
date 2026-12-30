import { Body, Controller, Get, Put, UseGuards } from "@nestjs/common";
import {
	ApiBearerAuth,
	ApiOperation,
	ApiResponse,
	ApiTags,
} from "@nestjs/swagger";
import { ActiveOrganizationId } from "../../../common/decorator/param/active-organization.decorator";
import { CurrentUser } from "../../../common/decorator/param/current-user.decorator";
import { JwtAuthGuard } from "../../../common/gaurds/jwt-auth.guard";
import { AiBehaviorService } from "./ai-behavior.service";
import { UpdateAiBehaviorDto } from "./dto/update-ai-behavior.dto";

@ApiTags("AI")
@Controller("ai-behavior")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AiBehaviorController {
	constructor(private readonly aiBehaviorService: AiBehaviorService) {}

	@Get()
	@ApiOperation({
		summary: "Get the active organization's AI behavior settings",
	})
	@ApiResponse({
		status: 200,
		description: "AI behavior settings returned (defaults when never saved)",
	})
	async getBehavior(
		@ActiveOrganizationId() organizationId: string,
		@CurrentUser("id") userId: string,
	) {
		return this.aiBehaviorService.getBehavior(organizationId, userId);
	}

	@Put()
	@ApiOperation({
		summary: "Create or update the active organization's AI behavior settings",
	})
	@ApiResponse({
		status: 200,
		description: "AI behavior settings saved",
	})
	async updateBehavior(
		@Body() dto: UpdateAiBehaviorDto,
		@CurrentUser("id") userId: string,
		@ActiveOrganizationId() organizationId: string,
	) {
		return this.aiBehaviorService.updateBehavior(
			{ ...dto, organizationId },
			userId,
		);
	}
}
