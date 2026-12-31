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
import { OrganizationIdFrom } from "@/common/decorator/metadata/organization-id-from.decorator";
import { RequirePermission } from "@/common/decorator/metadata/require-permission.decorator";
import { ActiveOrganizationId } from "@/common/decorator/param/active-organization.decorator";
import { JwtAuthGuard } from "@/common/gaurds/jwt-auth.guard";
import { OrganizationMemberGuard } from "@/common/gaurds/organization-member.guard";
import { ChannelsService } from "./channels.service";
import { MessengerImportService } from "./facebook/services/messenger-import.service";
import { MessengerSubscriptionService } from "./facebook/services/messenger-subscription.service";

@ApiTags("Channels")
@Controller("channels")
@UseGuards(JwtAuthGuard, OrganizationMemberGuard)
@OrganizationIdFrom("cookie")
@ApiBearerAuth()
export class ChannelsController {
	constructor(
		private readonly channelService: ChannelsService,
		private readonly messagerImportService: MessengerImportService,
		private readonly subscriptionService: MessengerSubscriptionService,
	) {}

	@Get()
	@RequirePermission("settings.organization.read")
	@ApiOperation({ summary: "List the connected accounts of other platforms" })
	@ApiResponse({ status: 200, description: "Connected accounts" })
	async list(@ActiveOrganizationId() organizationId: string) {
		const connections = await this.channelService.list(organizationId);
		return Promise.all(
			connections.map(async (connection) => ({
				...connection,
				importStatus: await this.messagerImportService.status(connection.id),
			})),
		);
	}

	@Post(":connectionId/import")
	@HttpCode(202)
	@RequirePermission("settings.organization.write")
	@ApiOperation({ summary: "Copy the account's chats into the inbox" })
	@ApiParam({ name: "connectionId", description: "Connection ID" })
	@ApiResponse({ status: 202, description: "Import started" })
	async import(
		@ActiveOrganizationId() organizationId: string,
		@Param("connectionId") connectionId: string,
	) {
		await this.channelService.assertConnected(organizationId, connectionId);
		await this.messagerImportService.start(connectionId);
		return { id: connectionId };
	}

	@Delete(":connectionId")
	@RequirePermission("settings.organization.write")
	@ApiOperation({ summary: "Disconnect an account" })
	@ApiParam({ name: "connectionId", description: "Connection ID" })
	@ApiResponse({ status: 200, description: "Account disconnected" })
	async disconnect(
		@ActiveOrganizationId() organizationId: string,
		@Param("connectionId") connectionId: string,
	) {
		await this.channelService.assertConnected(organizationId, connectionId);
		// Needs the token, which is deleted with the connection.
		await this.subscriptionService.stop(connectionId);
		return this.channelService.disconnect(organizationId, connectionId);
	}
}
