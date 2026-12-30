import { Controller, Delete, Get, Param, UseGuards } from "@nestjs/common";
import {
	ApiBearerAuth,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiTags,
} from "@nestjs/swagger";
import { OrganizationIdFrom } from "../../common/decorator/metadata/organization-id-from.decorator";
import { RequirePermission } from "../../common/decorator/metadata/require-permission.decorator";
import { JwtAuthGuard } from "../../common/gaurds/jwt-auth.guard";
import { OrganizationMemberGuard } from "../../common/gaurds/organization-member.guard";
import { ChannelsService } from "./channels.service";

@ApiTags("Channels")
@Controller("organizations/:organizationId/channels")
@UseGuards(JwtAuthGuard, OrganizationMemberGuard)
@OrganizationIdFrom("param")
@ApiBearerAuth()
export class ChannelsController {
	constructor(private readonly channels: ChannelsService) {}

	@Get()
	@RequirePermission("settings.organization.read")
	@ApiOperation({ summary: "List the connected accounts of other platforms" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiResponse({ status: 200, description: "Connected accounts" })
	list(@Param("organizationId") organizationId: string) {
		return this.channels.list(organizationId);
	}

	@Delete(":connectionId")
	@RequirePermission("settings.organization.write")
	@ApiOperation({ summary: "Disconnect an account" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiParam({ name: "connectionId", description: "Connection ID" })
	@ApiResponse({ status: 200, description: "Account disconnected" })
	disconnect(
		@Param("organizationId") organizationId: string,
		@Param("connectionId") connectionId: string,
	) {
		return this.channels.disconnect(organizationId, connectionId);
	}
}
