import { Injectable, Logger } from "@nestjs/common";
import { RedisKey } from "@/infrastructure/redis/redis.keys";
import { RedisService } from "@/infrastructure/redis/redis.service";

const USER_PROFILE_TTL_SECONDS = 5 * 60; // 5 minutes
const USER_ORGANIZATIONS_TTL_SECONDS = 5 * 60; // 5 minutes

/**
 * Redis-only cache adapter for per-user data. Never queries Prisma.
 * Redis errors are logged, not thrown: reads fall back to the database, and a
 * missed invalidation is bounded by the TTL.
 */
@Injectable()
export class UserCacheService {
	private readonly logger = new Logger(UserCacheService.name);

	constructor(private readonly redis: RedisService) {}

	/** Cached GET /me payload, or null on a miss. */
	async getProfile(userId: string): Promise<unknown> {
		return this.read(RedisKey.userProfile(userId));
	}

	async setProfile(userId: string, profile: unknown): Promise<void> {
		await this.write(
			RedisKey.userProfile(userId),
			profile,
			USER_PROFILE_TTL_SECONDS,
		);
	}

	async deleteProfile(userId: string): Promise<void> {
		await this.remove(RedisKey.userProfile(userId));
	}

	/** Cached GET /organization/my-organization payload, or null on a miss. */
	async getOrganizations(userId: string): Promise<unknown> {
		return this.read(RedisKey.userOrganizations(userId));
	}

	async setOrganizations(userId: string, organizations: unknown): Promise<void> {
		await this.write(
			RedisKey.userOrganizations(userId),
			organizations,
			USER_ORGANIZATIONS_TTL_SECONDS,
		);
	}

	async deleteOrganizations(userId: string): Promise<void> {
		await this.remove(RedisKey.userOrganizations(userId));
	}

	private async read(key: string): Promise<unknown> {
		try {
			const value = await this.redis.get(key);
			return value ? JSON.parse(value) : null;
		} catch (err) {
			this.logger.warn(`User cache read failed: ${(err as Error).message}`);
			return null;
		}
	}

	private async write(
		key: string,
		value: unknown,
		ttlSeconds: number,
	): Promise<void> {
		try {
			await this.redis.set(key, JSON.stringify(value), ttlSeconds);
		} catch (err) {
			this.logger.warn(`User cache write failed: ${(err as Error).message}`);
		}
	}

	private async remove(key: string): Promise<void> {
		try {
			await this.redis.del(key);
		} catch (err) {
			this.logger.warn(
				`User cache invalidation failed: ${(err as Error).message}`,
			);
		}
	}
}
