/* Copyright (c) 2026 Hemang Parmar */
import Redis from "ioredis";
import { config } from "../config.js";
import { logger } from "./logger.service.js";

export const redis = new Redis(config.redis.url, {
  lazyConnect: false,
  maxRetriesPerRequest: 3,
  enableReadyCheck: true
});

redis.on("error", (err) => logger.error("hiretrack.redis.error", { error: err.message }));
redis.on("connect", () => logger.info("hiretrack.redis.connected"));

export async function getCached<T>(key: string): Promise<T | null> {
  try {
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch (err) {
    logger.warn("hiretrack.redis.get_failed", { key, error: String((err as Error).message) });
    return null;
  }
}

export async function setCached(key: string, value: unknown, ttlSeconds = 3600): Promise<void> {
  try {
    await redis.setex(key, ttlSeconds, JSON.stringify(value));
  } catch (err) {
    logger.warn("hiretrack.redis.set_failed", { key, error: String((err as Error).message) });
  }
}

export async function invalidate(pattern: string): Promise<void> {
  const keys = await redis.keys(pattern);
  if (keys.length > 0) await redis.del(...keys);
}
