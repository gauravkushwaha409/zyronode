import { Global, Module } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import Redis from "ioredis";
import { redisConfig } from "../../config";
import { RedisService } from "./redis.service";

@Global()
@Module({
	providers: [
		{
			provide: RedisService,
			inject: [redisConfig.KEY],
			useFactory: (redis: ConfigType<typeof redisConfig>) => {
				console.log("[Redis] Initializing Redis client...", redis.host, redis.port);
				const client = new Redis({
					host: redis.host,
					port: redis.port,
					maxRetriesPerRequest: 3,
					retryStrategy(times) {
						if (times > 10) return null;
						return Math.min(times * 200, 2000);
					},
				});

				client.on("error", (err) => {
					console.error("[Redis] Connection error:", err.message);
				});

				client.on("connect", () => {
					console.log("[Redis] Connected");
				});

				return new RedisService(client);
			},
		},
	],
	exports: [RedisService],
})
export class RedisModule {}
