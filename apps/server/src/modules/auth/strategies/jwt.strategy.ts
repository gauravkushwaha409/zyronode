import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import type { Request } from "express";
import { ExtractJwt, Strategy } from "passport-jwt";
import { authConfig } from "../../../config";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, "jwt") {
	constructor(@Inject(authConfig.KEY) auth: ConfigType<typeof authConfig>) {
		super({
			jwtFromRequest: ExtractJwt.fromExtractors([
				ExtractJwt.fromAuthHeaderAsBearerToken(),
				(req: Request) => {
					return req?.cookies?.access;
				},
			]),
			secretOrKey: auth.jwtSecret,
			algorithms: ["HS256"],
		});
	}

	async validate(payload: { id?: string; scope?: string }) {
		// Admin tokens are scoped and must never authenticate portal users.
		if (!payload?.id || payload.scope === "admin") {
			throw new UnauthorizedException({
				message: "Token is invalid or expired",
				error_code: "UNAUTHENTICATED",
			});
		}

		return {
			id: payload.id,
		};
	}
}
