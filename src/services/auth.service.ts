import { Role, type Agent } from "@prisma/client";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma";
import { AppError } from "../types/api-error";
import type { LoginInput, RegisterInput } from "../schemas/auth.schema";

const PASSWORD_COST = 12;

function issueToken(agent: Agent): string {
  const secret = process.env.JWT_SECRET;
  if (secret === undefined || secret.length < 32) throw new Error("JWT_SECRET must be at least 32 characters");
  const options: jwt.SignOptions = { subject: agent.id, expiresIn: (process.env.JWT_EXPIRES_IN ?? "24h") as jwt.SignOptions["expiresIn"] };
  return jwt.sign({ role: agent.role }, secret, options);
}

function safeAgent(agent: Agent) {
  const { passwordHash: _passwordHash, ...safe } = agent;
  return safe;
}

export async function register(input: RegisterInput) {
  if (input.parentId !== undefined && input.parentId !== null) {
    const parent = await prisma.agent.findUnique({ where: { id: input.parentId }, select: { id: true, role: true } });
    if (parent === null || parent.role !== Role.AGENT) throw new AppError(422, "INVALID_PARENT", "parentId must belong to an existing agent");
  }
  const passwordHash = await bcrypt.hash(input.password, PASSWORD_COST);
  const agent = await prisma.agent.create({ data: { name: input.name, email: input.email, passwordHash, role: Role.AGENT, parentId: input.parentId ?? null } });
  return { token: issueToken(agent), agent: safeAgent(agent) };
}

export async function login(input: LoginInput) {
  const agent = await prisma.agent.findUnique({ where: { email: input.email } });
  if (agent === null || !(await bcrypt.compare(input.password, agent.passwordHash))) throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  return { token: issueToken(agent), agent: safeAgent(agent) };
}
