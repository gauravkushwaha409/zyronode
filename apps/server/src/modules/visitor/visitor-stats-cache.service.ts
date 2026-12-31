import { Injectable, Logger } from "@nestjs/common";
import { RedisKey } from "@/infrastructure/redis/redis.keys";
import { RedisService } from "@/infrastructure/redis/redis.service";

const VISITOR_STATS_TTL_SECONDS = 30;

/** Database-derived stat card numbers. The live online count is not cached. */
export interface VisitorStats {
	today: number;
	identified: number;
	total: number;
	avgActiveDuration: number;
}

/**
 * Redis-only cache adapter for the visitor stat cards. Never queries Prisma.
 * Expires by TTL only: dashboards refetch on every visitor connect and
 * disconnect, so invalidating on those events would defeat the cache.
 */
@Injectable()
export class VisitorStatsCacheService {
	private readonly logger = new Logger(VisitorStatsCacheService.name);

	constructor(private readonly redis: RedisService) {}

	async get(organizationId: string): Promise<VisitorStats | null> {
		try {
			const value = await this.redis.get(RedisKey.visitorStats(organizationId));
			return value ? (JSON.parse(value) as VisitorStats) : null;
		} catch (err) {
			this.logger.warn(
				`Visitor stats cache read failed: ${(err as Error).message}`,
			);
			return null;
		}
	}

	async set(organizationId: string, stats: VisitorStats): Promise<void> {
		try {
			await this.redis.set(
				RedisKey.visitorStats(organizationId),
				JSON.stringify(stats),
				VISITOR_STATS_TTL_SECONDS,
			);
		} catch (err) {
			this.logger.warn(
				`Visitor stats cache write failed: ${(err as Error).message}`,
			);
		}
	}
}
