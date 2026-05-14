/* Copyright (c) 2026 Hemang Parmar */
import { Request, Response } from "express";
import { z } from "zod";
import { query } from "../db/index.js";
import { AuthedRequest } from "../middleware/auth.middleware.js";
import { HttpError } from "../middleware/error.middleware.js";
import { deleteFile, presignedGetUrl, uploadFile } from "../services/s3.service.js";

const DOC_TYPES = ["resume", "cover_letter", "portfolio", "reference", "other"] as const;
const MAX_TOTAL_BYTES = 100 * 1024 * 1024;

const metaSchema = z.object({
  name: z.string().min(1).max(200),
  type: z.enum(DOC_TYPES).default("resume")
});

export async function list(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const r = await query<{
    id: string;
    name: string;
    type: string;
    s3_key: string;
    size_bytes: string;
    created_at: Date;
  }>(
    `SELECT id, name, type, s3_key, size_bytes, created_at
     FROM documents WHERE user_id=$1 ORDER BY created_at DESC`,
    [user.sub]
  );
  const docs = await Promise.all(
    r.rows.map(async (d) => ({
      id: d.id,
      name: d.name,
      type: d.type,
      s3Key: d.s3_key,
      sizeBytes: Number(d.size_bytes),
      createdAt: d.created_at,
      url: await presignedGetUrl(d.s3_key)
    }))
  );
  res.json(docs);
}

export async function upload(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  if (!req.file) throw new HttpError(400, "No file uploaded");
  const meta = metaSchema.parse({
    name: req.body.name ?? req.file.originalname,
    type: req.body.type ?? "resume"
  });

  const usage = await query<{ total: string | null }>(
    `SELECT COALESCE(SUM(size_bytes), 0)::text AS total FROM documents WHERE user_id=$1`,
    [user.sub]
  );
  const currentTotal = Number(usage.rows[0].total ?? 0);
  if (currentTotal + req.file.size > MAX_TOTAL_BYTES) {
    throw new HttpError(413, "Storage quota exceeded (100MB)");
  }

  const { key } = await uploadFile({
    userId: user.sub,
    folder: meta.type === "resume" ? "resumes" : "documents",
    filename: req.file.originalname,
    contentType: req.file.mimetype,
    body: req.file.buffer
  });

  const inserted = await query<{
    id: string;
    name: string;
    type: string;
    s3_key: string;
    size_bytes: string;
    created_at: Date;
  }>(
    `INSERT INTO documents (user_id, name, type, s3_key, size_bytes)
     VALUES ($1,$2,$3,$4,$5)
     RETURNING id, name, type, s3_key, size_bytes, created_at`,
    [user.sub, meta.name, meta.type, key, req.file.size]
  );
  await query(
    `INSERT INTO activity_log (user_id, action, metadata)
     VALUES ($1, 'document.uploaded', $2)`,
    [user.sub, JSON.stringify({ name: meta.name, type: meta.type })]
  );

  if (meta.type === "resume") {
    await query(`UPDATE users SET default_resume_s3_key=$1 WHERE id=$2 AND default_resume_s3_key IS NULL`, [
      key,
      user.sub
    ]);
  }

  const url = await presignedGetUrl(key);
  res.status(201).json({
    id: inserted.rows[0].id,
    name: inserted.rows[0].name,
    type: inserted.rows[0].type,
    s3Key: inserted.rows[0].s3_key,
    sizeBytes: Number(inserted.rows[0].size_bytes),
    createdAt: inserted.rows[0].created_at,
    url
  });
}

export async function remove(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const r = await query<{ s3_key: string }>(
    `DELETE FROM documents WHERE id=$1 AND user_id=$2 RETURNING s3_key`,
    [req.params.id, user.sub]
  );
  if (!r.rowCount) throw new HttpError(404, "Document not found");
  await deleteFile(r.rows[0].s3_key);
  res.json({ ok: true });
}

export async function download(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const r = await query<{ s3_key: string; name: string }>(
    `SELECT s3_key, name FROM documents WHERE id=$1 AND user_id=$2`,
    [req.params.id, user.sub]
  );
  if (!r.rowCount) throw new HttpError(404, "Document not found");
  const url = await presignedGetUrl(r.rows[0].s3_key, 300);
  res.json({ url, name: r.rows[0].name });
}
