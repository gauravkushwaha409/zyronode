import {
	Body,
	Controller,
	Get,
	Param,
	Post,
	Res,
	UseGuards,
} from "@nestjs/common";
import {
	ApiBearerAuth,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiTags,
} from "@nestjs/swagger";
import type { Response } from "express";
import { OrganizationIdFrom } from "@/common/decorator/metadata/organization-id-from.decorator";
import { CurrentUser } from "@/common/decorator/param/current-user.decorator";
import { EmailVerifiedGuard } from "@/common/gaurds/email-verified.guard";
import { JwtAuthGuard } from "@/common/gaurds/jwt-auth.guard";
import { OrganizationMemberGuard } from "@/common/gaurds/organization-member.guard";
import { CreateOrganizationDto } from "./dto/create-organization.dto";
import { SwitchOrganizationDto } from "./dto/switch-organization.dto";
import { OrganizationService } from "./organization.service";

@ApiTags("Organization")
@Controller("organization")
export class OrganizationController {
	constructor(private readonly organizationService: OrganizationService) {}

	// Verified email first: whoever signs up with someone else's email could
	// otherwise prepare an organization and share it with themselves.
	@Post()
	@UseGuards(JwtAuthGuard, EmailVerifiedGuard)
	@ApiBearerAuth()
	@ApiOperation({ summary: "Create a new organization" })
	@ApiResponse({ status: 201, description: "Organization created" })
	create(
		@Body() dto: CreateOrganizationDto,
		@CurrentUser("id") userId: string,
		@Res({ passthrough: true }) response: Response,
	) {
		return this.organizationService.create(dto, userId, response);
	}

	@Get("my-organization")
	@UseGuards(JwtAuthGuard)
	@ApiBearerAuth()
	@ApiOperation({ summary: "Get current user organizations" })
	@ApiResponse({ status: 200, description: "Organizations returned" })
	getMyOrganizations(@CurrentUser("id") userId: string) {
		return this.organizationService.getMyOrganizations(userId);
	}

	@Post("switch")
	@UseGuards(JwtAuthGuard)
	@ApiBearerAuth()
	@ApiOperation({ summary: "Switch the current organization" })
	@ApiParam({
		name: "organizationId",
		description: "Organization ID to switch to",
	})
	@ApiResponse({ status: 200, description: "Organization switched" })
	@ApiResponse({
		status: 403,
		description: "User is not a member of this organization",
	})
	switchOrganization(
		@Body() dto: SwitchOrganizationDto,
		@CurrentUser("id") userId: string,
		@Res({ passthrough: true }) response: Response,
	) {
		return this.organizationService.switchOrganization(
			userId,
			dto.organizationId,
			response,
		);
	}

	@Get("plans")
	@UseGuards(JwtAuthGuard)
	@ApiBearerAuth()
	@ApiOperation({ summary: "List active subscription plans" })
	@ApiResponse({ status: 200, description: "Plans returned" })
	listPlans() {
		return this.organizationService.listPlans();
	}

	@Get(":organizationId/members")
	@UseGuards(JwtAuthGuard, OrganizationMemberGuard)
	@OrganizationIdFrom("param")
	@ApiBearerAuth()
	@ApiOperation({ summary: "Get members of an organization" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiResponse({ status: 200, description: "Members returned" })
	getMembers(@Param("organizationId") organizationId: string) {
		return this.organizationService.getMembers(organizationId);
	}
}
