import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";

export interface UserTokenPayload {
	id?: string;
	scope?: string;
	/** Missing in tokens from before it was added. That means 0. */
	tokenVersion?: number;
}

/**
 * Decides whether a login token of a portal user still counts. Every place that
 * accepts such a token (HTTP and sockets) must ask here: a correct signature is
 * not enough, because the user's sessions may have been ended since.
 */
@Injectable()
export class UserSessionService {
	constructor(
		private readonly jwtService: JwtService,
		private readonly prisma: PrismaService,
	) {}

	/** The user's id, or null if the token is not a current login. */
	async verify(token: string): Promise<string | null> {
		let payload: UserTokenPayload;
		try {
			payload = await this.jwtService.verifyAsync<UserTokenPayload>(token);
		} catch {
			return null;
		}
		return this.currentUserId(payload);
	}

	/** Like `verify`, for a payload whose signature is already checked. */
	async currentUserId(payload: UserTokenPayload): Promise<string | null> {
		// Scoped tokens (admin, visitor calls) are not portal logins.
		if (!payload?.id || payload.scope) return null;
		const user = await this.prisma.user.findUnique({
			where: { id: payload.id },
			select: { tokenVersion: true },
		});
		return user?.tokenVersion === (payload.tokenVersion ?? 0) ? payload.id : null;
	}
}
