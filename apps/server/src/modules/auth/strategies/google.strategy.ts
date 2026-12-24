import { Inject, Injectable } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import {
	Strategy,
	type StrategyOptions,
	VerifyCallback,
} from "passport-google-oauth20";
import { authConfig } from "../../../config";

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, "google") {
	constructor(@Inject(authConfig.KEY) auth: ConfigType<typeof authConfig>) {
		super({
			clientID: auth.google.clientId,
			clientSecret: auth.google.clientSecret,
			callbackURL: auth.google.callbackUrl,
			scope: ["email", "profile"],
		} as StrategyOptions);
	}

	async validate(
		_accessToken: string,
		_refreshToken: string,
		profile: {
			id: string;
			emails?: { value: string; verified?: boolean }[];
			name?: { givenName?: string; familyName?: string };
			photos?: { value: string }[];
		},
		_done: VerifyCallback,
	) {
		const { id, emails, name, photos } = profile;

		return {
			googleId: id,
			email: emails?.[0]?.value,
			emailVerified: emails?.[0]?.verified === true,
			firstName: name?.givenName,
			lastName: name?.familyName,
			profile: photos?.[0]?.value,
		};
	}
}
