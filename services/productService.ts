import prisma from "../lib/prisma";
import redis from "../lib/redis";
import { ProductInput, UpdateProductInput } from "../types";

const CACHE_PREFIX = "product:";
const CACHE_TTL = 300;

export async function getAllProducts(category?: string) {
  const cacheKey = category
    ? `${CACHE_PREFIX}category:${category}`
    : `${CACHE_PREFIX}all`;

  const cached = await redis.getCache(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  const products = await prisma.product.findMany({
    where: category ? { category } : undefined,
    orderBy: { createdAt: "desc" },
  });

  await redis.setCache(cacheKey, JSON.stringify(products), CACHE_TTL);

  return products;
}

export async function getProductById(id: string) {
  const cacheKey = `${CACHE_PREFIX}id:${id}`;

  const cached = await redis.getCache(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  const product = await prisma.product.findUnique({
    where: { id },
  });

  if (product) {
    await redis.setCache(cacheKey, JSON.stringify(product), CACHE_TTL);
  }

  return product;
}

export async function createProduct(data: ProductInput) {
  const product = await prisma.product.create({
    data,
  });

  await redis.deletePattern(`${CACHE_PREFIX}*`);

  return product;
}

export async function updateProduct(id: string, data: UpdateProductInput) {
  const product = await prisma.product.update({
    where: { id },
    data,
  });

  await redis.deletePattern(`${CACHE_PREFIX}*`);

  return product;
}

export async function deleteProduct(id: string) {
  await prisma.product.delete({
    where: { id },
  });

  await redis.deletePattern(`${CACHE_PREFIX}*`);
}