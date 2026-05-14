/* Copyright (c) 2026 Hemang Parmar */
import { Request, Response } from "express";
import { z } from "zod";
import { query } from "../db/index.js";
import { AuthedRequest } from "../middleware/auth.middleware.js";
import { HttpError } from "../middleware/error.middleware.js";

const createSchema = z.object({
  applicationId: z.string().uuid().optional().nullable(),
  dueDate: z.string().datetime(),
  note: z.string().max(2_000).optional().nullable()
});

const updateSchema = createSchema.partial();

export async function list(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const r = await query(
    `SELECT r.id, r.due_date, r.note, r.sent, r.created_at,
            r.application_id, a.company_name, a.job_title
     FROM reminders r
     LEFT JOIN applications a ON a.id = r.application_id
     WHERE r.user_id=$1
     ORDER BY r.due_date ASC`,
    [user.sub]
  );
  res.json(r.rows);
}

export async function create(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const data = createSchema.parse(req.body);
  const r = await query(
    `INSERT INTO reminders (application_id, user_id, due_date, note)
     VALUES ($1,$2,$3,$4)
     RETURNING id, due_date, note, sent, created_at, application_id`,
    [data.applicationId ?? null, user.sub, data.dueDate, data.note ?? null]
  );
  await query(
    `INSERT INTO activity_log (user_id, application_id, action, metadata)
     VALUES ($1,$2,'reminder.created',$3)`,
    [user.sub, data.applicationId ?? null, JSON.stringify({ dueDate: data.dueDate })]
  );
  res.status(201).json(r.rows[0]);
}

export async function update(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const data = updateSchema.parse(req.body);
  const sets: string[] = [];
  const params: unknown[] = [];
  let i = 1;
  if (data.applicationId !== undefined) { sets.push(`application_id=$${i++}`); params.push(data.applicationId); }
  if (data.dueDate !== undefined) { sets.push(`due_date=$${i++}`); params.push(data.dueDate); }
  if (data.note !== undefined) { sets.push(`note=$${i++}`); params.push(data.note); }
  if (sets.length === 0) { res.json({ ok: true }); return; }
  params.push(req.params.id, user.sub);
  const r = await query(
    `UPDATE reminders SET ${sets.join(", ")} WHERE id=$${i++} AND user_id=$${i} RETURNING *`,
    params
  );
  if (!r.rowCount) throw new HttpError(404, "Reminder not found");
  res.json(r.rows[0]);
}

export async function remove(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const r = await query(`DELETE FROM reminders WHERE id=$1 AND user_id=$2`, [
    req.params.id,
    user.sub
  ]);
  if (!r.rowCount) throw new HttpError(404, "Reminder not found");
  res.json({ ok: true });
}
