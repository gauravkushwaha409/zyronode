import {
	Controller,
	Get,
	Inject,
	Logger,
	Param,
	Query,
	Req,
	Res,
} from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from "@nestjs/swagger";
import type { Request, Response } from "express";
import {
	authCookieOptions,
	setUserAuthCookies,
} from "@/common/auth/auth-cookies";
import { appConfig } from "@/config";
import { AuthJwtService } from "../jwt.service";
import { SocialLoginError, SocialLoginService } from "./social-login.service";

const STATE_COOKIE = "oauth_state";
const STATE_MAX_AGE = 10 * 60 * 1000; // 10 minutes

@ApiTags("Auth")
@Controller("auth")
export class SocialAuthController {
	private readonly logger = new Logger(SocialAuthController.name);

	constructor(
		private readonly socialLogin: SocialLoginService,
		private readonly authJwtService: AuthJwtService,
		@Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>,
	) {}

	/**
	 * List the social logins that are switched on.
	 */
	@Get("providers")
	@ApiOperation({ summary: "List the social logins that are switched on" })
	@ApiResponse({ status: 200, description: "Names, e.g. google" })
	providers() {
		return {
			message: "Providers fetched successfully",
			data: this.socialLogin.enabledProviders(),
		};
	}

	/**
	 * Start a social login.
	 */
	@Get(":provider")
	@ApiOperation({ summary: "Start a social login" })
	@ApiParam({ name: "provider", description: "google, facebook or github" })
	@ApiResponse({ status: 302, description: "To the provider" })
	@ApiResponse({ status: 404, description: "Provider is unknown or off" })
	start(@Param("provider") provider: string, @Res() response: Response) {
		const { url, state } = this.socialLogin.start(provider);
		response.cookie(
			STATE_COOKIE,
			state,
			authCookieOptions(STATE_MAX_AGE, this.app.isProduction),
		);
		response.redirect(url);
	}

	/**
	 * Handle the callback from a social login.
	 */
	@Get(":provider/callback")
	@ApiOperation({ summary: "Social login callback" })
	@ApiParam({ name: "provider", description: "google, facebook or github" })
	@ApiResponse({ status: 302, description: "To the app, or its login page" })
	async callback(
		@Param("provider") provider: string,
		@Query("state") state: unknown,
		@Query("code") code: unknown,
		@Query("error") error: unknown,
		@Req() request: Request,
		@Res() response: Response,
	) {
		const { appUrl, isProduction } = this.app;
		const refuse = (reason: string) =>
			response.redirect(`${appUrl}/auth/login?error=${reason}`);

		// Only the browser that started this login may finish it. Otherwise a link
		// could log someone in to an account of the person who sent it.
		const expectedState = request.cookies?.[STATE_COOKIE];
		response.clearCookie(STATE_COOKIE);
		if (!expectedState || state !== expectedState) return refuse("failed");
		if (error === "access_denied") return refuse("cancelled");
		if (typeof code !== "string") return refuse("failed");

		try {
			const user = await this.socialLogin.finish(provider, code);
			const tokens = await this.authJwtService.generateAuthTokens(user);
			setUserAuthCookies(response, tokens, user.lastOrgId, isProduction);
			response.redirect(
				user.lastOrgId
					? `${appUrl}/${user.lastOrgId}/dashboard`
					: `${appUrl}/select-organization`,
			);
		} catch (err) {
			if (err instanceof SocialLoginError) return refuse(err.code);
			this.logger.error(`${provider} login failed: ${(err as Error).message}`);
			refuse("failed");
		}
	}
}
