/* Copyright (c) 2026 Hemang Parmar */
import rateLimit from "express-rate-limit";
import { RedisStore, type RedisReply } from "rate-limit-redis";
import { redis } from "../services/redis.service.js";

export const rateLimiter = rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many requests — please slow down" },
  store: new RedisStore({
    sendCommand: (...args: string[]) => {
      const [command, ...rest] = args;
      return redis.call(command, ...rest) as Promise<RedisReply>;
    }
  })
});

export const strictAuthLimiter = rateLimit({
  windowMs: 60_000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many auth attempts — please wait a minute" },
  store: new RedisStore({
    sendCommand: (...args: string[]) => {
      const [command, ...rest] = args;
      return redis.call(command, ...rest) as Promise<RedisReply>;
    }
  })
});

export const aiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "AI engine rate limit reached — try again shortly" },
  store: new RedisStore({
    sendCommand: (...args: string[]) => {
      const [command, ...rest] = args;
      return redis.call(command, ...rest) as Promise<RedisReply>;
    }
  })
});
