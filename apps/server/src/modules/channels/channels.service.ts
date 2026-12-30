import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client";
import { EncryptionService } from "../../infrastructure/encryption/encryption.service";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";

/** Same values as `Conversation.channel`. */
export type ChannelName = "messenger";

/** An account on another platform, such as a Facebook Page. */
export interface ChannelAccount {
	channel: ChannelName;
	externalId: string;
	name: string;
	accessToken: string;
}

@Injectable()
export class ChannelsService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly encryption: EncryptionService,
	) {}

	/** Never includes the access token. */
	list(organizationId: string) {
		return this.prisma.channelConnection.findMany({
			where: { organizationId },
			select: {
				id: true,
				channel: true,
				externalId: true,
				name: true,
				createdAt: true,
			},
			orderBy: { createdAt: "asc" },
		});
	}

	/**
	 * Saves the account, or updates its name and token when this organization
	 * already has it. Returns false if another organization has it: incoming
	 * messages name only the account, so it can belong to one organization.
	 */
	async connect(
		organizationId: string,
		{ channel, externalId, name, accessToken }: ChannelAccount,
	): Promise<boolean> {
		const data = { name, accessToken: this.encryption.encrypt(accessToken) };
		const updateOwn = () =>
			this.prisma.channelConnection.updateMany({
				where: { channel, externalId, organizationId },
				data,
			});

		if ((await updateOwn()).count > 0) return true;
		try {
			await this.prisma.channelConnection.create({
				data: { organizationId, channel, externalId, ...data },
			});
			return true;
		} catch (error) {
			const isTaken =
				error instanceof Prisma.PrismaClientKnownRequestError &&
				error.code === "P2002";
			if (!isTaken) throw error;
			// Taken by another organization, or by this one a moment ago.
			return (await updateOwn()).count > 0;
		}
	}

	async disconnect(organizationId: string, connectionId: string) {
		const { count } = await this.prisma.channelConnection.deleteMany({
			where: { id: connectionId, organizationId },
		});
		if (count === 0) {
			throw new NotFoundException({
				message: "Connection not found",
				error_code: "CHANNEL_CONNECTION_NOT_FOUND",
			});
		}
		return { id: connectionId };
	}
}
