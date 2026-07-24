import { createClient, type RedisClientType } from "redis";
import { logError } from "./logger";

let client: RedisClientType | undefined;

function getClient(): RedisClientType {
  if (client === undefined) {
    client = createClient({ url: process.env.REDIS_URL });
    client.on("error", (error: Error) => logError("redis_error", { message: error.message }));
  }
  return client;
}

async function withRedis<T>(operation: (redis: RedisClientType) => Promise<T>): Promise<T | null> {
  try {
    const redis = getClient();
    if (!redis.isOpen) {
      await redis.connect();
    }
    return await operation(redis);
  } catch (error: unknown) {
    logError("redis_unavailable", { message: error instanceof Error ? error.message : "Unknown error" });
    return null;
  }
}

export const cache = {
  get: (key: string): Promise<string | null> => withRedis((redis) => redis.get(key)),
  set: async (key: string, value: string, ttlSeconds: number): Promise<void> => {
    await withRedis((redis) => redis.setEx(key, ttlSeconds, value));
  },
  del: async (keys: string | string[]): Promise<void> => {
    await withRedis((redis) => redis.del(keys));
  },
  scanDelete: async (pattern: string): Promise<void> => {
    await withRedis(async (redis) => {
      for await (const keys of redis.scanIterator({ MATCH: pattern, COUNT: 100 })) {
        if (keys.length > 0) await redis.del(keys);
      }
    });
  },
};
