import { cache } from "../lib/redis";
import { logInfo } from "../lib/logger";

const CACHE_KEY = "pricing:rates:v1";
const TTL_SECONDS = 120;
const platformRates: Record<string, number> = { electronics: 0.05, clothing: 0.03, groceries: 0.01, furniture: 0.04, books: 0.02, default: 0.03 };

export async function getPricingRates(): Promise<Record<string, number>> {
  const cached = await cache.get(CACHE_KEY);
  if (cached !== null) {
    logInfo("cache_hit", { key: CACHE_KEY });
    return JSON.parse(cached) as Record<string, number>;
  }
  logInfo("cache_miss", { key: CACHE_KEY });
  await cache.set(CACHE_KEY, JSON.stringify(platformRates), TTL_SECONDS);
  return platformRates;
}
