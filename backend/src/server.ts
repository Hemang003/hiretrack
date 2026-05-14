/* Copyright (c) 2026 Hemang Parmar */
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { config } from "./config.js";
import { logger } from "./services/logger.service.js";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware.js";
import { rateLimiter } from "./middleware/rateLimit.middleware.js";
import { ensureSchema } from "./db/index.js";

import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import applicationRoutes from "./routes/applications.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import documentRoutes from "./routes/documents.routes.js";
import reminderRoutes from "./routes/reminders.routes.js";

const app = express();

app.set("trust proxy", 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: [config.appUrl, "http://localhost:5173", "http://localhost:3000"],
    credentials: true
  })
);
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(rateLimiter);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", env: config.env, uptime: process.uptime() });
});

app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/reminders", reminderRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function start(): Promise<void> {
  await ensureSchema();
  app.listen(config.port, () => {
    logger.info("hiretrack.api.started", { port: config.port, env: config.env });
  });
}

start().catch((err) => {
  logger.error("hiretrack.api.startup_failed", { error: String(err?.message ?? err) });
  process.exit(1);
});

export default app;
