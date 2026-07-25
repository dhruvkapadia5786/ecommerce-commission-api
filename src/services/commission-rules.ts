import { Prisma } from "@prisma/client";

export const commissionRules = [
  { level: 1, percentage: new Prisma.Decimal(5), rate: new Prisma.Decimal("0.05") },
  { level: 2, percentage: new Prisma.Decimal(3), rate: new Prisma.Decimal("0.03") },
  { level: 3, percentage: new Prisma.Decimal(1), rate: new Prisma.Decimal("0.01") },
] as const;

export function commissionAmount(totalAmount: Prisma.Decimal, rate: Prisma.Decimal): Prisma.Decimal {
  return totalAmount.mul(rate).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}
