import prisma from "../lib/prisma";
import { CreateOrderInput } from "../types";
import { calculateAndStoreCommissions } from "./commissionService";

export async function createOrder(agentId: string, data: CreateOrderInput) {
  const itemsWithPrices = await Promise.all(
    data.items.map(async (item) => {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
      });

      if (!product) {
        throw new Error(`Product not found: ${item.productId}`);
      }

      if (product.stock < item.quantity) {
        throw new Error(`Insufficient stock for product: ${product.name}`);
      }

      return {
        productId: item.productId,
        quantity: item.quantity,
        priceAtOrder: product.basePrice,
      };
    })
  );

  const totalAmount = itemsWithPrices.reduce(
    (sum, item) => sum + item.priceAtOrder * item.quantity,
    0
  );

  const order = await prisma.$transaction(async (tx) => {
    const createdOrder = await tx.order.create({
      data: {
        agentId,
        totalAmount,
        status: "pending",
        items: {
          create: itemsWithPrices.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            priceAtOrder: item.priceAtOrder,
          })),
        },
      },
    });

    await calculateAndStoreCommissions(
      createdOrder.id,
      agentId,
      totalAmount
    );

    for (const item of itemsWithPrices) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      });
    }

    return createdOrder;
  });

  return order;
}

export async function getOrdersByAgent(agentId: string) {
  return prisma.order.findMany({
    where: { agentId },
    include: { items: { include: { product: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getOrderById(id: string, agentId: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: { include: { product: true } } },
  });

  if (!order) {
    throw new Error("Order not found");
  }

  if (order.agentId !== agentId) {
    throw new Error("Access denied");
  }

  return order;
}

export async function updateOrderStatus(
  id: string,
  status: string
) {
  const order = await prisma.order.update({
    where: { id },
    data: { status: status as any, updatedAt: new Date() },
  });

  if (status === "cancelled") {
    await prisma.$transaction(async (tx) => {
      const commissions = await tx.commission.findMany({
        where: {
          fromOrderId: id,
          status: { not: "reversed" },
        },
      });

      if (commissions.length > 0) {
        await tx.commission.updateMany({
          where: {
            fromOrderId: id,
            status: { not: "reversed" },
          },
          data: { status: "reversed" },
        });
      }

      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
    });
  }

  return order;
}