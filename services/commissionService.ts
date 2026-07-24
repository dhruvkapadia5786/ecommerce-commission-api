import prisma from "../lib/prisma";

interface CommissionLevel {
  level: number;
  percentage: number;
}

const COMMISSION_LEVELS: CommissionLevel[] = [
  { level: 1, percentage: 0.05 },
  { level: 2, percentage: 0.03 },
  { level: 3, percentage: 0.01 },
];

export async function calculateAndStoreCommissions(
  orderId: string,
  sellingAgentId: string,
  totalAmount: number
) {
  const commissions: Array<{
    agentId: string;
    fromOrderId: string;
    level: number;
    percentage: number;
    amount: number;
  }> = [];

  let currentAgentId: string | null = sellingAgentId;

  for (let i = 0; i < COMMISSION_LEVELS.length; i++) {
    const agent = await prisma.agent.findUnique({
      where: { id: currentAgentId! },
      select: { parentId: true },
    });

    if (!agent || !agent.parentId) {
      break;
    }

    if (agent.parentId === sellingAgentId) {
      break;
    }

    const levelConfig = COMMISSION_LEVELS[i];
    const amount = totalAmount * levelConfig.percentage;

    commissions.push({
      agentId: agent.parentId,
      fromOrderId: orderId,
      level: levelConfig.level,
      percentage: levelConfig.percentage,
      amount,
    });

    currentAgentId = agent.parentId;
  }

  if (commissions.length > 0) {
    await prisma.commission.createMany({
      data: commissions,
    });
  }

  return commissions;
}

export async function reverseCommissions(orderId: string) {
  const commissions = await prisma.commission.findMany({
    where: {
      fromOrderId: orderId,
      status: { not: "reversed" },
    },
  });

  await prisma.commission.updateMany({
    where: {
      fromOrderId: orderId,
      status: { not: "reversed" },
    },
    data: { status: "reversed" },
  });

  return commissions;
}

export async function getCommissionsByAgent(agentId: string) {
  return prisma.commission.findMany({
    where: { agentId },
    include: { order: { select: { id: true, status: true, totalAmount: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getCommissionSummary(agentId: string) {
  const commissions = await prisma.commission.findMany({
    where: { agentId },
  });

  const totalEarned = commissions
    .filter((c) => c.status !== "reversed")
    .reduce((sum, c) => sum + c.amount, 0);

  const totalReversed = commissions
    .filter((c) => c.status === "reversed")
    .reduce((sum, c) => sum + c.amount, 0);

  const net = totalEarned - totalReversed;

  return { totalEarned, totalReversed, net };
}

export async function getCommissionsByAgentId(agentId: string) {
  return prisma.commission.findMany({
    where: { agentId },
    include: { order: { select: { id: true, status: true, totalAmount: true } } },
    orderBy: { createdAt: "desc" },
  });
}