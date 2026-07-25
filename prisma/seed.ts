import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();
const password = "DemoPass123!";

async function main(): Promise<void> {
  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await prisma.agent.upsert({
    where: { email: "demo.admin@example.com" },
    update: { name: "Demo Administrator", passwordHash, role: Role.ADMIN, parentId: null },
    create: { name: "Demo Administrator", email: "demo.admin@example.com", passwordHash, role: Role.ADMIN },
  });

  const level1 = await prisma.agent.upsert({
    where: { email: "demo.agent.level1@example.com" },
    update: { name: "Demo Agent Level 1", passwordHash, role: Role.AGENT, parentId: null },
    create: { name: "Demo Agent Level 1", email: "demo.agent.level1@example.com", passwordHash, role: Role.AGENT },
  });
  const level2 = await prisma.agent.upsert({
    where: { email: "demo.agent.level2@example.com" },
    update: { name: "Demo Agent Level 2", passwordHash, role: Role.AGENT, parentId: level1.id },
    create: { name: "Demo Agent Level 2", email: "demo.agent.level2@example.com", passwordHash, role: Role.AGENT, parentId: level1.id },
  });
  const level3 = await prisma.agent.upsert({
    where: { email: "demo.agent.level3@example.com" },
    update: { name: "Demo Agent Level 3", passwordHash, role: Role.AGENT, parentId: level2.id },
    create: { name: "Demo Agent Level 3", email: "demo.agent.level3@example.com", passwordHash, role: Role.AGENT, parentId: level2.id },
  });
  const seller = await prisma.agent.upsert({
    where: { email: "demo.agent.seller@example.com" },
    update: { name: "Demo Selling Agent", passwordHash, role: Role.AGENT, parentId: level3.id },
    create: { name: "Demo Selling Agent", email: "demo.agent.seller@example.com", passwordHash, role: Role.AGENT, parentId: level3.id },
  });

  const products = [
    { name: "Demo Wireless Headphones", description: "Seeded test product", category: "electronics", basePrice: 99.99, stock: 25 },
    { name: "Demo Cotton T-Shirt", description: "Seeded test product", category: "clothing", basePrice: 19.5, stock: 50 },
    { name: "Demo TypeScript Handbook", description: "Seeded test product", category: "books", basePrice: 39.99, stock: 15 },
  ];
  for (const product of products) {
    const existing = await prisma.product.findFirst({ where: { name: product.name } });
    if (existing === null) await prisma.product.create({ data: product });
    else await prisma.product.update({ where: { id: existing.id }, data: product });
  }

  console.log(JSON.stringify({ adminId: admin.id, sellerId: seller.id, password, products: products.length }));
}

main()
  .catch((error: unknown) => { console.error(error); process.exitCode = 1; })
  .finally(async () => { await prisma.$disconnect(); });
