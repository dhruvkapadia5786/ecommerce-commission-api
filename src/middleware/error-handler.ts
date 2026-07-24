import type { ErrorRequestHandler, RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { logError } from "../lib/logger";
import { AppError } from "../types/api-error";

export const notFoundHandler: RequestHandler = (request, response) => {
  response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: `Route ${request.method} ${request.path} was not found` } });
};

export const errorHandler: ErrorRequestHandler = (error: unknown, request, response, _next) => {
  if (error instanceof ZodError) {
    response.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Request validation failed", details: error.flatten() } });
    return;
  }
  if (error instanceof AppError) {
    response.status(error.statusCode).json({ success: false, error: { code: error.code, message: error.message, details: error.details } });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    response.status(409).json({ success: false, error: { code: "CONFLICT", message: "A record with this unique value already exists" } });
    return;
  }
  logError("unhandled_error", { method: request.method, path: request.path, message: error instanceof Error ? error.message : "Unknown error" });
  response.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } });
};
