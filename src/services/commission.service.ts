import { CommissionStatus, Prisma, type PrismaClient } from "@prisma/client";
import { commissionAmount, commissionRules } from "./commission-rules";

type TransactionClient = Prisma.TransactionClient;

export async function createCommissions(transaction: TransactionClient, orderId: string, sellingAgentId: string, totalAmount: Prisma.Decimal): Promise<void> {
  let currentAgentId = sellingAgentId;
  const visited = new Set<string>([sellingAgentId]);
  for (const rule of commissionRules) {
    const current = await transaction.agent.findUnique({ where: { id: currentAgentId }, select: { parentId: true } });
    const parentId = current?.parentId;
    if (parentId === null || parentId === undefined || visited.has(parentId)) break;
    visited.add(parentId);
    await transaction.commission.create({ data: { agentId: parentId, fromOrderId: orderId, level: rule.level, percentage: rule.percentage, amount: commissionAmount(totalAmount, rule.rate) } });
    currentAgentId = parentId;
  }
}

export async function listCommissions(agentId: string) {
  return (await import("../lib/prisma")).prisma.commission.findMany({ where: { agentId }, include: { order: { select: { id: true, status: true, totalAmount: true } } }, orderBy: { createdAt: "desc" } });
}

export async function getCommissionSummary(agentId: string) {
  const { prisma } = await import("../lib/prisma");
  const [earned, reversed] = await Promise.all([
    prisma.commission.aggregate({ where: { agentId, status: { not: CommissionStatus.REVERSED } }, _sum: { amount: true } }),
    prisma.commission.aggregate({ where: { agentId, status: CommissionStatus.REVERSED }, _sum: { amount: true } }),
  ]);
  const totalEarned = earned._sum.amount ?? new Prisma.Decimal(0);
  const totalReversed = reversed._sum.amount ?? new Prisma.Decimal(0);
  return { totalEarned, totalReversed, netCommissions: totalEarned.minus(totalReversed) };
}
