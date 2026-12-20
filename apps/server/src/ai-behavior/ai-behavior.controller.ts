import { Body, Controller, Get, Put, Query, UseGuards } from "@nestjs/common";
import {
	ApiBearerAuth,
	ApiOperation,
	ApiResponse,
	ApiTags,
} from "@nestjs/swagger";
import { CurrentUser } from "../common/decorator/current-user.decorator";
import { JwtAuthGuard } from "../common/gaurds/jwt-auth.guard";
import { AiBehaviorService } from "./ai-behavior.service";
import { GetAiBehaviorQueryDto } from "./dto/get-ai-behavior-query.dto";
import { UpdateAiBehaviorDto } from "./dto/update-ai-behavior.dto";

@ApiTags("AI")
@Controller("ai-behavior")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AiBehaviorController {
	constructor(private readonly aiBehaviorService: AiBehaviorService) {}

	@Get()
	@ApiOperation({
		summary: "Get an organization's AI behavior settings",
	})
	@ApiResponse({
		status: 200,
		description: "AI behavior settings returned (defaults when never saved)",
	})
	async getBehavior(
		@Query() query: GetAiBehaviorQueryDto,
		@CurrentUser("id") userId: string,
	) {
		return this.aiBehaviorService.getBehavior(query.organizationId, userId);
	}

	@Put()
	@ApiOperation({
		summary: "Create or update an organization's AI behavior settings",
	})
	@ApiResponse({
		status: 200,
		description: "AI behavior settings saved",
	})
	async updateBehavior(
		@Body() dto: UpdateAiBehaviorDto,
		@CurrentUser("id") userId: string,
	) {
		return this.aiBehaviorService.updateBehavior(dto, userId);
	}
}
