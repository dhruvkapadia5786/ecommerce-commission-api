import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import prisma from "../lib/prisma";
import { RegisterInput } from "../types";

const JWT_SECRET = process.env.JWT_SECRET ?? "fallback-secret-change-in-production";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? "24h";
const SALT_ROUNDS = 10;

export async function registerUser(data: RegisterInput) {
  const existing = await prisma.agent.findUnique({
    where: { email: data.email },
  });

  if (existing) {
    throw new Error("Email already registered");
  }

  const hashedPassword = await bcrypt.hash(data.password, SALT_ROUNDS);

  const agent = await prisma.agent.create({
    data: {
      name: data.name,
      email: data.email,
      password: hashedPassword,
      role: data.role ?? "agent",
      parentId: data.parentId ?? null,
    },
  });

  const token = jwt.sign(
    { id: agent.id, role: agent.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  return { token, agent };
}

export async function loginUser(email: string, password: string) {
  const agent = await prisma.agent.findUnique({
    where: { email },
  });

  if (!agent) {
    throw new Error("Invalid credentials");
  }

  const valid = await bcrypt.compare(password, agent.password);

  if (!valid) {
    throw new Error("Invalid credentials");
  }

  const token = jwt.sign(
    { id: agent.id, role: agent.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  return { token, agent };
}
