import type { NextFunction, Request, Response } from "express";
import { Role } from "@prisma/client";
import jwt from "jsonwebtoken";
import { AppError } from "../types/api-error";

interface AccessTokenPayload extends jwt.JwtPayload {
  sub: string;
  role: Role;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret === undefined || secret.length < 32) throw new Error("JWT_SECRET must be at least 32 characters");
  return secret;
}

export function authenticate(request: Request, _response: Response, next: NextFunction): void {
  const authorization = request.header("authorization");
  if (authorization === undefined || !authorization.startsWith("Bearer ")) {
    next(new AppError(401, "UNAUTHENTICATED", "A bearer access token is required"));
    return;
  }
  try {
    const payload = jwt.verify(authorization.slice(7), getJwtSecret());
    if (typeof payload === "string" || typeof payload.sub !== "string" || (payload.role !== Role.ADMIN && payload.role !== Role.AGENT)) {
      throw new AppError(401, "UNAUTHENTICATED", "Invalid access token");
    }
    request.auth = { agentId: payload.sub, role: payload.role };
    next();
  } catch (error: unknown) {
    next(error instanceof AppError ? error : new AppError(401, "UNAUTHENTICATED", "Invalid or expired access token"));
  }
}

export function authorize(...roles: Role[]) {
  return (request: Request, _response: Response, next: NextFunction): void => {
    if (request.auth === undefined || !roles.includes(request.auth.role)) {
      next(new AppError(403, "FORBIDDEN", "You do not have permission to perform this action"));
      return;
    }
    next();
  };
}
