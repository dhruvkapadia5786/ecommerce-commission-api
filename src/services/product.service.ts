import { Prisma } from "@prisma/client";
import { cache } from "../lib/redis";
import { logInfo } from "../lib/logger";
import { prisma } from "../lib/prisma";
import { AppError } from "../types/api-error";
import type { CreateProductInput, UpdateProductInput } from "../schemas/product.schema";

const CACHE_TTL_SECONDS = 300;
const LIST_PREFIX = "products:list:";
const detailKey = (id: string): string => `products:detail:${id}`;
const listKey = (category?: string): string => `${LIST_PREFIX}${category === undefined ? "all" : `category:${encodeURIComponent(category.toLowerCase())}`}`;

function serialize(value: unknown): string { return JSON.stringify(value); }
function deserialize<T>(value: string): T { return JSON.parse(value) as T; }

async function invalidateProducts(productId?: string): Promise<void> {
  const keys = productId === undefined ? [] : [detailKey(productId)];
  if (keys.length > 0) await cache.del(keys);
  await cache.scanDelete(`${LIST_PREFIX}*`);
}

export async function listProducts(category?: string) {
  const normalizedCategory = category?.trim().toLowerCase();
  const key = listKey(normalizedCategory);
  const cached = await cache.get(key);
  if (cached !== null) {
    logInfo("cache_hit", { key });
    return deserialize<Awaited<ReturnType<typeof prisma.product.findMany>>>(cached);
  }
  logInfo("cache_miss", { key });
  const products = await prisma.product.findMany({ where: normalizedCategory === undefined ? undefined : { category: { equals: normalizedCategory, mode: "insensitive" } }, orderBy: { createdAt: "desc" } });
  await cache.set(key, serialize(products), CACHE_TTL_SECONDS);
  return products;
}

export async function getProduct(id: string) {
  const key = detailKey(id);
  const cached = await cache.get(key);
  if (cached !== null) {
    logInfo("cache_hit", { key });
    return deserialize<Awaited<ReturnType<typeof prisma.product.findUnique>>>(cached);
  }
  logInfo("cache_miss", { key });
  const product = await prisma.product.findUnique({ where: { id } });
  if (product === null) throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
  await cache.set(key, serialize(product), CACHE_TTL_SECONDS);
  return product;
}

export async function createProduct(input: CreateProductInput) {
  const product = await prisma.product.create({ data: { ...input, basePrice: new Prisma.Decimal(input.basePrice) } });
  await invalidateProducts();
  return product;
}

export async function updateProduct(id: string, input: UpdateProductInput) {
  const exists = await prisma.product.findUnique({ where: { id }, select: { id: true } });
  if (exists === null) throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
  const product = await prisma.product.update({ where: { id }, data: { ...input, basePrice: input.basePrice === undefined ? undefined : new Prisma.Decimal(input.basePrice) } });
  await invalidateProducts(id);
  return product;
}

export async function deleteProduct(id: string): Promise<void> {
  const exists = await prisma.product.findUnique({ where: { id }, select: { id: true } });
  if (exists === null) throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
  await prisma.product.delete({ where: { id } });
  await invalidateProducts(id);
}
