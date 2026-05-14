/* Copyright (c) 2026 Hemang Parmar */
import { Request, Response } from "express";
import { z } from "zod";
import { query } from "../db/index.js";
import { AuthedRequest } from "../middleware/auth.middleware.js";
import { HttpError } from "../middleware/error.middleware.js";
import { uploadFile, presignedGetUrl } from "../services/s3.service.js";

const updateSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  email: z.string().email().max(200).optional(),
  weeklyGoal: z.number().int().min(1).max(200).optional(),
  emailNotifications: z.boolean().optional()
});

export async function getProfile(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const r = await query<{
    id: string;
    email: string;
    name: string;
    weekly_goal: number;
    avatar_s3_key: string | null;
    email_notifications: boolean;
    created_at: Date;
  }>(
    `SELECT id, email, name, weekly_goal, avatar_s3_key, email_notifications, created_at
     FROM users WHERE id=$1 AND deleted_at IS NULL`,
    [user.sub]
  );
  const u = r.rows[0];
  if (!u) throw new HttpError(404, "User not found");

  const avatarUrl = u.avatar_s3_key ? await presignedGetUrl(u.avatar_s3_key) : null;
  res.json({
    id: u.id,
    email: u.email,
    name: u.name,
    weeklyGoal: u.weekly_goal,
    avatarUrl,
    emailNotifications: u.email_notifications,
    createdAt: u.created_at
  });
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const data = updateSchema.parse(req.body);
  const sets: string[] = [];
  const params: unknown[] = [];
  let i = 1;

  if (data.name !== undefined) { sets.push(`name=$${i++}`); params.push(data.name.trim()); }
  if (data.email !== undefined) { sets.push(`email=$${i++}`); params.push(data.email.toLowerCase()); }
  if (data.weeklyGoal !== undefined) { sets.push(`weekly_goal=$${i++}`); params.push(data.weeklyGoal); }
  if (data.emailNotifications !== undefined) {
    sets.push(`email_notifications=$${i++}`); params.push(data.emailNotifications);
  }

  if (sets.length === 0) {
    res.json({ ok: true, updated: 0 });
    return;
  }
  params.push(user.sub);
  await query(`UPDATE users SET ${sets.join(", ")} WHERE id=$${i}`, params);
  res.json({ ok: true, updated: sets.length });
}

export async function uploadAvatar(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  if (!req.file) throw new HttpError(400, "No file uploaded");
  const { key } = await uploadFile({
    userId: user.sub,
    folder: "avatars",
    filename: req.file.originalname,
    contentType: req.file.mimetype,
    body: req.file.buffer
  });
  await query(`UPDATE users SET avatar_s3_key=$1 WHERE id=$2`, [key, user.sub]);
  const url = await presignedGetUrl(key);
  res.json({ key, url });
}

export async function deleteAccount(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  await query(`UPDATE users SET deleted_at=NOW() WHERE id=$1`, [user.sub]);
  await query(`DELETE FROM refresh_tokens WHERE user_id=$1`, [user.sub]);
  res.json({ ok: true });
}
