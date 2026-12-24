import { BullModule } from "@nestjs/bullmq";
import { Global, Module } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { redisConfig } from "../../config";

/**
 * Global BullMQ module. Provides the Redis-backed queue connection
 * for all feature modules (knowledge processing, future cron jobs, etc.).
 *
 * Feature modules register their own queues via:
 *   BullModule.registerQueue({ name: 'knowledge-processing' })
 */
@Global()
@Module({
	imports: [
		BullModule.forRootAsync({
			inject: [redisConfig.KEY],
			useFactory: (redis: ConfigType<typeof redisConfig>) => ({
				connection: {
					host: redis.host,
					port: redis.port,
				},
			}),
		}),
	],
	exports: [BullModule],
})
export class QueueModule {}
