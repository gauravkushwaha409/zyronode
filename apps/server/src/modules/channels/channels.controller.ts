import {
	Controller,
	Delete,
	Get,
	HttpCode,
	Param,
	Post,
	UseGuards,
} from "@nestjs/common";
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
import { MessengerImportService } from "./facebook/messenger-import.service";

@ApiTags("Channels")
@Controller("organizations/:organizationId/channels")
@UseGuards(JwtAuthGuard, OrganizationMemberGuard)
@OrganizationIdFrom("param")
@ApiBearerAuth()
export class ChannelsController {
	constructor(
		private readonly channels: ChannelsService,
		private readonly messengerImport: MessengerImportService,
	) {}

	@Get()
	@RequirePermission("settings.organization.read")
	@ApiOperation({ summary: "List the connected accounts of other platforms" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiResponse({ status: 200, description: "Connected accounts" })
	async list(@Param("organizationId") organizationId: string) {
		const connections = await this.channels.list(organizationId);
		return Promise.all(
			connections.map(async (connection) => ({
				...connection,
				importStatus: await this.messengerImport.status(connection.id),
			})),
		);
	}

	@Post(":connectionId/import")
	@HttpCode(202)
	@RequirePermission("settings.organization.write")
	@ApiOperation({ summary: "Copy the account's chats into the inbox" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiParam({ name: "connectionId", description: "Connection ID" })
	@ApiResponse({ status: 202, description: "Import started" })
	async import(
		@Param("organizationId") organizationId: string,
		@Param("connectionId") connectionId: string,
	) {
		await this.channels.assertConnected(organizationId, connectionId);
		await this.messengerImport.start(connectionId);
		return { id: connectionId };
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
