import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import type { Request } from "express";
import { ExtractJwt, Strategy } from "passport-jwt";
import { AUTH_COOKIES } from "@/common/auth/auth-cookies";
import { authConfig } from "@/config";
import {
	UserSessionService,
	type UserTokenPayload,
} from "@/infrastructure/jwt/user-session.service";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, "jwt") {
	constructor(
		@Inject(authConfig.KEY) auth: ConfigType<typeof authConfig>,
		private readonly userSession: UserSessionService,
	) {
		super({
			jwtFromRequest: ExtractJwt.fromExtractors([
				ExtractJwt.fromAuthHeaderAsBearerToken(),
				(req: Request) => {
					return req?.cookies?.[AUTH_COOKIES.USER_ACCESS];
				},
			]),
			secretOrKey: auth.jwtSecret,
			algorithms: ["HS256"],
		});
	}

	async validate(payload: UserTokenPayload) {
		const id = await this.userSession.currentUserId(payload);
		if (!id) {
			throw new UnauthorizedException({
				message: "Token is invalid or expired",
				error_code: "UNAUTHENTICATED",
			});
		}

		return { id };
	}
}
