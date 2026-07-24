import { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { AppError } from "../types/api-error";
import type { CreateOrderInput } from "../schemas/order.schema";
import { createCommissions } from "./commission.service";

const validTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
  CONFIRMED: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  SHIPPED: [OrderStatus.DELIVERED],
  DELIVERED: [],
  CANCELLED: [],
};

export async function createOrder(agentId: string, input: CreateOrderInput) {
  return prisma.$transaction(async (transaction) => {
    const productIds = input.items.map((item) => item.productId);
    const products = await transaction.product.findMany({ where: { id: { in: productIds } } });
    if (products.length !== productIds.length) throw new AppError(404, "PRODUCT_NOT_FOUND", "One or more products do not exist");
    const productsById = new Map(products.map((product) => [product.id, product]));
    const items = input.items.map((item) => {
      const product = productsById.get(item.productId);
      if (product === undefined) throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
      if (product.stock < item.quantity) throw new AppError(422, "INSUFFICIENT_STOCK", `Insufficient stock for ${product.name}`);
      return { productId: product.id, quantity: item.quantity, priceAtOrder: product.basePrice };
    });
    const totalAmount = items.reduce((total, item) => total.plus(item.priceAtOrder.mul(item.quantity)), new Prisma.Decimal(0));
    for (const item of items) {
      const result = await transaction.product.updateMany({ where: { id: item.productId, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } });
      if (result.count !== 1) throw new AppError(422, "INSUFFICIENT_STOCK", "Stock changed while placing this order; please try again");
    }
    const order = await transaction.order.create({ data: { agentId, totalAmount, items: { create: items } }, include: { items: true } });
    await createCommissions(transaction, order.id, agentId, totalAmount);
    return order;
  });
}

export async function listMyOrders(agentId: string) {
  return prisma.order.findMany({ where: { agentId }, include: { items: { include: { product: true } } }, orderBy: { createdAt: "desc" } });
}

export async function getMyOrder(orderId: string, agentId: string) {
  const order = await prisma.order.findFirst({ where: { id: orderId, agentId }, include: { items: { include: { product: true } }, commissions: true } });
  if (order === null) throw new AppError(404, "ORDER_NOT_FOUND", "Order not found");
  return order;
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  return prisma.$transaction(async (transaction) => {
    const order = await transaction.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (order === null) throw new AppError(404, "ORDER_NOT_FOUND", "Order not found");
    if (!validTransitions[order.status].includes(status)) throw new AppError(422, "INVALID_STATUS_TRANSITION", `Cannot change an order from ${order.status} to ${status}`);
    const updated = await transaction.order.update({ where: { id: orderId }, data: { status } });
    if (status === OrderStatus.CANCELLED) {
      await transaction.commission.updateMany({ where: { fromOrderId: orderId, status: { not: "REVERSED" } }, data: { status: "REVERSED" } });
      for (const item of order.items) await transaction.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
    }
    return updated;
  });
}
