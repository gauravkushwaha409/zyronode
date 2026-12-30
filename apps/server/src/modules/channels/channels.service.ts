import { Injectable, NotFoundException } from "@nestjs/common";
import { type ChannelConnection, Prisma } from "../../generated/prisma/client";
import { EncryptionService } from "../../infrastructure/encryption/encryption.service";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";

const connectionNotFound = () =>
	new NotFoundException({
		message: "Connection not found",
		error_code: "CHANNEL_CONNECTION_NOT_FOUND",
	});

/** Same values as `Conversation.channel`. */
export type ChannelName = "messenger";

/** An account on another platform, such as a Facebook Page. */
export interface ChannelAccount {
	channel: ChannelName;
	externalId: string;
	name: string;
	accessToken: string;
}

/** A connected account with its readable token. Only for use inside the server. */
export interface ChannelConnectionAccess {
	id: string;
	organizationId: string;
	channel: string;
	externalId: string;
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
	 * already has it. Returns its id, or null if another organization has it: incoming
	 * messages name only the account, so it can belong to one organization.
	 */
	async connect(
		organizationId: string,
		{ channel, externalId, name, accessToken }: ChannelAccount,
	): Promise<string | null> {
		const data = { name, accessToken: this.encryption.encrypt(accessToken) };
		const updateOwn = async () => {
			const [own] = await this.prisma.channelConnection.updateManyAndReturn({
				where: { channel, externalId, organizationId },
				data,
				select: { id: true },
			});
			return own?.id ?? null;
		};

		const ownId = await updateOwn();
		if (ownId) return ownId;
		try {
			const { id } = await this.prisma.channelConnection.create({
				data: { organizationId, channel, externalId, ...data },
			});
			return id;
		} catch (error) {
			const isTaken =
				error instanceof Prisma.PrismaClientKnownRequestError &&
				error.code === "P2002";
			if (!isTaken) throw error;
			// Taken by another organization, or by this one a moment ago.
			return updateOwn();
		}
	}

	/** Null if the account is not connected any more. */
	async access(connectionId: string): Promise<ChannelConnectionAccess | null> {
		return this.withReadableToken(
			await this.prisma.channelConnection.findUnique({
				where: { id: connectionId },
			}),
		);
	}

	/** For incoming events, which name only the account. */
	async accessByAccount(
		channel: ChannelName,
		externalId: string,
	): Promise<ChannelConnectionAccess | null> {
		return this.withReadableToken(
			await this.prisma.channelConnection.findUnique({
				where: { channel_externalId: { channel, externalId } },
			}),
		);
	}

	private withReadableToken(
		connection: ChannelConnection | null,
	): ChannelConnectionAccess | null {
		if (!connection) return null;
		const { id, organizationId, channel, externalId } = connection;
		const accessToken = this.encryption.decrypt(connection.accessToken);
		return { id, organizationId, channel, externalId, accessToken };
	}

	async assertConnected(organizationId: string, connectionId: string) {
		const count = await this.prisma.channelConnection.count({
			where: { id: connectionId, organizationId },
		});
		if (count === 0) throw connectionNotFound();
	}

	async disconnect(organizationId: string, connectionId: string) {
		const { count } = await this.prisma.channelConnection.deleteMany({
			where: { id: connectionId, organizationId },
		});
		if (count === 0) {
			throw connectionNotFound();
		}
		return { id: connectionId };
	}
}
