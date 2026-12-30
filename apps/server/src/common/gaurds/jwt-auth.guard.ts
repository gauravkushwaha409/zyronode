import { Injectable, UnauthorizedException } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";

@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {
	// biome-ignore lint/complexity/noUselessConstructor: without it Nest injects the parent's AuthModuleOptions, which only modules that import PassportModule have, and the server does not start.
	constructor() {
		super();
	}

	handleRequest(err, user) {
		if (err || !user) {
			throw new UnauthorizedException({
				message: "Token is invalid or expired",
				error_code: "UNAUTHENTICATED",
			});
		}
		return user;
	}
}
