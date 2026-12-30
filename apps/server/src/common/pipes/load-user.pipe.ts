import { Injectable, NotFoundException, PipeTransform } from "@nestjs/common";
import type { Prisma } from "../../generated/prisma/client";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";

/** Handlers may return the user, so never add `password` or `googleId`. */
const CURRENT_DB_USER_SELECT = {
	id: true,
	email: true,
	firstName: true,
	lastName: true,
	profile: true,
	isEmailVerified: true,
	isOnboarded: true,
	lastOrgId: true,
} satisfies Prisma.UserSelect;

export type CurrentDbUserRecord = Prisma.UserGetPayload<{
	select: typeof CURRENT_DB_USER_SELECT;
}>;

/** Turns a user id into the user from the database. See `@CurrentDbUser()`. */
@Injectable()
export class LoadUserPipe
	implements PipeTransform<string | undefined, Promise<CurrentDbUserRecord>>
{
	constructor(private readonly prisma: PrismaService) {}

	async transform(userId: string | undefined): Promise<CurrentDbUserRecord> {
		const user = userId
			? await this.prisma.user.findUnique({
					where: { id: userId },
					select: CURRENT_DB_USER_SELECT,
				})
			: null;
		if (!user) {
			throw new NotFoundException({
				message: "User not found",
				error_code: "USER_NOT_FOUND",
			});
		}
		return user;
	}
}
