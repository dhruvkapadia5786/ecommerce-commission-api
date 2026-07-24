import type { NextFunction, Request, Response } from "express";
import { AppError } from "../types/api-error";

interface RateLimitEntry { count: number; resetAt: number; }

const entries = new Map<string, RateLimitEntry>();

export function rateLimit(maxAttempts: number, windowMs: number) {
  return (request: Request, _response: Response, next: NextFunction): void => {
    const key = request.ip ?? "unknown";
    const now = Date.now();
    const current = entries.get(key);
    if (current === undefined || current.resetAt <= now) {
      entries.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (current.count >= maxAttempts) {
      next(new AppError(429, "RATE_LIMITED", "Too many login attempts; please try again later"));
      return;
    }
    current.count += 1;
    next();
  };
}
