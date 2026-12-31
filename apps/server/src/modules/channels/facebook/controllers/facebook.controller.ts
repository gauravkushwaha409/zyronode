import {
	Controller,
	Get,
	HttpCode,
	Inject,
	Post,
	Query,
	Res,
	UseGuards,
} from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import {
	ApiBearerAuth,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiTags,
} from "@nestjs/swagger";
import type { Response } from "express";
import { OrganizationIdFrom } from "@/common/decorator/metadata/organization-id-from.decorator";
import { RequirePermission } from "@/common/decorator/metadata/require-permission.decorator";
import { ActiveOrganizationId } from "@/common/decorator/param/active-organization.decorator";
import { CurrentUser } from "@/common/decorator/param/current-user.decorator";
import { JwtAuthGuard } from "@/common/gaurds/jwt-auth.guard";
import { OrganizationMemberGuard } from "@/common/gaurds/organization-member.guard";
import { appConfig } from "@/config";
import { CONNECT_PERMISSION } from "../constants/facebook-login.constants";
import { FacebookLoginService } from "../services/facebook-login.service";

@ApiTags("Channels")
@Controller()
@ApiBearerAuth()
export class FacebookController {
	constructor(
		private readonly login: FacebookLoginService,
		@Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>,
	) {}

	/**
	 *
	 */
	@Post("organizations/:organizationId/channels/facebook/login")
	@HttpCode(200)
	@UseGuards(JwtAuthGuard, OrganizationMemberGuard)
	@OrganizationIdFrom("param")
	@RequirePermission(CONNECT_PERMISSION)
	@ApiOperation({ summary: "Get the Facebook address to connect Pages" })
	@ApiParam({ name: "organizationId", description: "Organization ID" })
	@ApiResponse({ status: 200, description: "Address of the Facebook login" })
	@ApiResponse({ status: 503, description: "Facebook is not set up" })
	start(
		@ActiveOrganizationId() organizationId: string,
		@CurrentUser("id") userId: string,
	) {
		return this.login.start({ userId, organizationId });
	}

	/**
	 * The user is redirected here by Facebook after they log in and choose their Pages.
	 */
	@Get("channels/facebook/callback")
	@UseGuards(JwtAuthGuard)
	@ApiOperation({ summary: "Facebook login callback" })
	@ApiResponse({ status: 302, description: "Back to the Plugins page" })
	async callback(
		@CurrentUser("id") userId: string,
		@Query("state") state: unknown,
		@Query("code") code: unknown,
		@Res() response: Response,
	) {
		const { appUrl } = this.app;
		const finished =
			typeof state === "string"
				? await this.login.finish(
						userId,
						state,
						typeof code === "string" ? code : undefined,
					)
				: null;
		response.redirect(
			finished
				? `${appUrl}/${finished.organizationId}/plugins?facebook=${finished.result}`
				: appUrl,
		);
	}
}
