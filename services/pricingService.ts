import redis from "../lib/redis";

const CACHE_KEY = "pricing:rates";
const CACHE_TTL = 120;

const HARDcodedRates: Record<string, number> = {
  electronics: 0.05,
  clothing: 0.03,
  groceries: 0.01,
  furniture: 0.04,
  books: 0.02,
  default: 0.03,
};

export async function getRates() {
  const cached = await redis.getCache(CACHE_KEY);

  if (cached) {
    console.log("[Pricing Cache] HIT for key:", CACHE_KEY);
    return JSON.parse(cached);
  }

  console.log("[Pricing Cache] MISS for key:", CACHE_KEY);

  const rates = HARDcodedRates;

  await redis.setCache(CACHE_KEY, JSON.stringify(rates), CACHE_TTL);

  return rates;
}