/* Copyright (c) 2026 Hemang Parmar */
import { Request, Response } from "express";
import bcrypt from "bcrypt";
import crypto from "node:crypto";
import { z } from "zod";
import { query, withTx } from "../db/index.js";
import { config } from "../config.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken
} from "../middleware/auth.middleware.js";
import { HttpError } from "../middleware/error.middleware.js";
import { sendEmail, welcomeEmail } from "../services/ses.service.js";
import { logger } from "../services/logger.service.js";

const registerSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(8).max(200),
  name: z.string().min(1).max(120)
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

const refreshSchema = z.object({ refreshToken: z.string().min(1) });

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  weekly_goal: number;
  avatar_s3_key: string | null;
}

export async function register(req: Request, res: Response): Promise<void> {
  const data = registerSchema.parse(req.body);
  const existing = await query<UserRow>("SELECT id FROM users WHERE email=$1 AND deleted_at IS NULL", [
    data.email.toLowerCase()
  ]);
  if (existing.rowCount && existing.rowCount > 0) {
    throw new HttpError(409, "An account with that email already exists");
  }

  const hash = await bcrypt.hash(data.password, config.bcryptRounds);

  const inserted = await withTx(async (client) => {
    const r = await client.query<UserRow>(
      `INSERT INTO users (email, password_hash, name)
       VALUES ($1, $2, $3)
       RETURNING id, email, name, weekly_goal, avatar_s3_key`,
      [data.email.toLowerCase(), hash, data.name.trim()]
    );
    const user = r.rows[0];
    await client.query(
      `INSERT INTO activity_log (user_id, action, metadata) VALUES ($1, 'account.created', $2)`,
      [user.id, JSON.stringify({ email: user.email })]
    );
    return user;
  });

  const tokens = await issueTokenPair(inserted.id, inserted.email);

  sendEmail({
    to: inserted.email,
    subject: "Welcome to HireTrack",
    html: welcomeEmail(inserted.name)
  }).catch((err) =>
    logger.warn("hiretrack.email.welcome_failed", { error: String((err as Error).message) })
  );

  res.status(201).json({ user: publicUser(inserted), ...tokens });
}

export async function login(req: Request, res: Response): Promise<void> {
  const data = loginSchema.parse(req.body);
  const result = await query<UserRow>(
    `SELECT id, email, password_hash, name, weekly_goal, avatar_s3_key
     FROM users WHERE email=$1 AND deleted_at IS NULL`,
    [data.email.toLowerCase()]
  );
  const user = result.rows[0];
  if (!user) throw new HttpError(401, "Invalid email or password");

  const ok = await bcrypt.compare(data.password, user.password_hash);
  if (!ok) throw new HttpError(401, "Invalid email or password");

  const tokens = await issueTokenPair(user.id, user.email);
  res.json({ user: publicUser(user), ...tokens });
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const { refreshToken } = refreshSchema.parse(req.body);
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new HttpError(401, "Invalid refresh token");
  }

  const hash = sha256(refreshToken);
  const r = await query(
    `SELECT id FROM refresh_tokens WHERE token_hash=$1 AND user_id=$2 AND expires_at > NOW()`,
    [hash, payload.sub]
  );
  if (!r.rowCount) throw new HttpError(401, "Refresh token revoked or expired");

  await query(`DELETE FROM refresh_tokens WHERE token_hash=$1`, [hash]);
  const tokens = await issueTokenPair(payload.sub, payload.email);
  res.json(tokens);
}

export async function logout(req: Request, res: Response): Promise<void> {
  const { refreshToken } = refreshSchema.parse(req.body);
  await query(`DELETE FROM refresh_tokens WHERE token_hash=$1`, [sha256(refreshToken)]);
  res.json({ ok: true });
}

async function issueTokenPair(userId: string, email: string) {
  const access = signAccessToken({ sub: userId, email });
  const refresh = signRefreshToken({ sub: userId, email });
  const days = parseTtlToDays(config.jwt.refreshTtl);
  await query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + ($3 || ' days')::interval)`,
    [userId, sha256(refresh), String(days)]
  );
  return { accessToken: access, refreshToken: refresh };
}

function publicUser(u: UserRow) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    weeklyGoal: u.weekly_goal,
    avatarKey: u.avatar_s3_key
  };
}

function sha256(s: string): string {
  return crypto.createHash("sha256").update(s).digest("hex");
}

function parseTtlToDays(ttl: string): number {
  const m = /^(\d+)([dhm])$/i.exec(ttl);
  if (!m) return 30;
  const n = Number(m[1]);
  switch (m[2].toLowerCase()) {
    case "d": return n;
    case "h": return Math.max(1, Math.ceil(n / 24));
    case "m": return Math.max(1, Math.ceil(n / (24 * 60)));
    default: return 30;
  }
}
