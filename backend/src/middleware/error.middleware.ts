/* Copyright (c) 2026 Hemang Parmar */
import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { logger } from "../services/logger.service.js";

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ error: "Not found", path: req.originalUrl });
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: "Validation failed",
      issues: err.errors.map((e) => ({ path: e.path.join("."), message: e.message }))
    });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, details: err.details });
    return;
  }
  const message = err instanceof Error ? err.message : "Internal server error";
  logger.error("hiretrack.api.unhandled_error", { path: req.originalUrl, error: message });
  res.status(500).json({ error: "Internal server error" });
}
