import { createClient } from "redis";

const redisUrl = process.env.REDIS_URL ?? "redis://localhost:6379";

const redisClient = createClient({ url: redisUrl });

redisClient.on("error", (err: Error) => {
  console.error("Redis client error:", err.message);
});

async function connectRedis(): Promise<void> {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
}

async function getCache(key: string): Promise<string | null> {
  await connectRedis();
  return redisClient.get(key);
}

async function setCache(
  key: string,
  value: string,
  ttlSeconds: number
): Promise<void> {
  await connectRedis();
  await redisClient.setEx(key, ttlSeconds, value);
}

async function deleteCache(key: string): Promise<void> {
  await connectRedis();
  await redisClient.del(key);
}

async function deletePattern(pattern: string): Promise<void> {
  await connectRedis();
  const keys = await redisClient.keys(pattern);
  if (keys.length > 0) {
    await redisClient.del(keys);
  }
}

export default {
  getCache,
  setCache,
  deleteCache,
  deletePattern,
  connectRedis,
};
