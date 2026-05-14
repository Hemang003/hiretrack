/* Copyright (c) 2026 Hemang Parmar */
import { Request, Response } from "express";
import { z } from "zod";
import { query, withTx } from "../db/index.js";
import { AuthedRequest } from "../middleware/auth.middleware.js";
import { HttpError } from "../middleware/error.middleware.js";
import { invalidate } from "../services/redis.service.js";

const STATUSES = ["wishlist", "applied", "phone_screen", "interview", "offer", "rejected"] as const;
const PRIORITIES = ["low", "medium", "high"] as const;
const WORK_TYPES = ["remote", "hybrid", "onsite"] as const;

const createSchema = z.object({
  jobTitle: z.string().min(1).max(200),
  companyName: z.string().min(1).max(200),
  companyDomain: z.string().max(200).optional().nullable(),
  jobDescription: z.string().max(20_000).optional().nullable(),
  jobUrl: z.string().url().max(500).optional().nullable(),
  salaryMin: z.number().int().min(0).max(10_000_000).optional().nullable(),
  salaryMax: z.number().int().min(0).max(10_000_000).optional().nullable(),
  location: z.string().max(200).optional().nullable(),
  workType: z.enum(WORK_TYPES).optional().nullable(),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  appliedDate: z.string().optional().nullable(),
  notes: z.string().max(20_000).optional().nullable(),
  tags: z.array(z.string().max(40)).max(20).optional()
});

const updateSchema = createSchema.partial();

const statusSchema = z.object({ status: z.enum(STATUSES) });

interface AppRow {
  id: string;
  user_id: string;
  job_title: string;
  company_name: string;
  company_domain: string | null;
  job_description: string | null;
  job_url: string | null;
  salary_min: number | null;
  salary_max: number | null;
  location: string | null;
  work_type: string | null;
  status: string;
  priority: string;
  applied_date: Date | null;
  notes: string | null;
  position: number;
  created_at: Date;
  updated_at: Date;
}

const mapApp = (a: AppRow, tags: string[] = []) => ({
  id: a.id,
  jobTitle: a.job_title,
  companyName: a.company_name,
  companyDomain: a.company_domain,
  jobDescription: a.job_description,
  jobUrl: a.job_url,
  salaryMin: a.salary_min,
  salaryMax: a.salary_max,
  location: a.location,
  workType: a.work_type,
  status: a.status,
  priority: a.priority,
  appliedDate: a.applied_date,
  notes: a.notes,
  position: a.position,
  tags,
  createdAt: a.created_at,
  updatedAt: a.updated_at
});

export async function list(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const company = typeof req.query.company === "string" ? req.query.company : undefined;
  const tag = typeof req.query.tag === "string" ? req.query.tag : undefined;
  const from = typeof req.query.from === "string" ? req.query.from : undefined;
  const to = typeof req.query.to === "string" ? req.query.to : undefined;

  const where: string[] = ["a.user_id = $1"];
  const params: unknown[] = [user.sub];
  let i = 2;
  if (status) { where.push(`a.status = $${i++}`); params.push(status); }
  if (company) { where.push(`a.company_name ILIKE $${i++}`); params.push(`%${company}%`); }
  if (from) { where.push(`a.created_at >= $${i++}`); params.push(from); }
  if (to) { where.push(`a.created_at <= $${i++}`); params.push(to); }
  if (tag) {
    where.push(`EXISTS (SELECT 1 FROM application_tags t WHERE t.application_id = a.id AND t.tag ILIKE $${i++})`);
    params.push(tag);
  }

  const r = await query<AppRow>(
    `SELECT a.* FROM applications a WHERE ${where.join(" AND ")}
     ORDER BY a.status, a.position, a.created_at DESC`,
    params
  );

  const ids = r.rows.map((row) => row.id);
  const tagsByApp = new Map<string, string[]>();
  if (ids.length > 0) {
    const t = await query<{ application_id: string; tag: string }>(
      `SELECT application_id, tag FROM application_tags WHERE application_id = ANY($1::uuid[])`,
      [ids]
    );
    for (const row of t.rows) {
      const list = tagsByApp.get(row.application_id) ?? [];
      list.push(row.tag);
      tagsByApp.set(row.application_id, list);
    }
  }

  res.json(r.rows.map((row) => mapApp(row, tagsByApp.get(row.id) ?? [])));
}

export async function getOne(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const r = await query<AppRow>(
    `SELECT * FROM applications WHERE id=$1 AND user_id=$2`,
    [req.params.id, user.sub]
  );
  const app = r.rows[0];
  if (!app) throw new HttpError(404, "Application not found");
  const t = await query<{ tag: string }>(
    `SELECT tag FROM application_tags WHERE application_id=$1`,
    [app.id]
  );
  res.json(mapApp(app, t.rows.map((x) => x.tag)));
}

export async function create(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const data = createSchema.parse(req.body);

  const result = await withTx(async (client) => {
    const positionRow = await client.query<{ max_position: number | null }>(
      `SELECT COALESCE(MAX(position), -1) AS max_position FROM applications WHERE user_id=$1 AND status=$2`,
      [user.sub, data.status ?? "wishlist"]
    );
    const nextPos = (positionRow.rows[0].max_position ?? -1) + 1;

    const inserted = await client.query<AppRow>(
      `INSERT INTO applications (
         user_id, job_title, company_name, company_domain, job_description, job_url,
         salary_min, salary_max, location, work_type, status, priority,
         applied_date, notes, position
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING *`,
      [
        user.sub,
        data.jobTitle,
        data.companyName,
        data.companyDomain ?? null,
        data.jobDescription ?? null,
        data.jobUrl ?? null,
        data.salaryMin ?? null,
        data.salaryMax ?? null,
        data.location ?? null,
        data.workType ?? null,
        data.status ?? "wishlist",
        data.priority ?? "medium",
        data.appliedDate ?? null,
        data.notes ?? null,
        nextPos
      ]
    );
    const app = inserted.rows[0];

    if (data.tags && data.tags.length > 0) {
      const values = data.tags.map((_, idx) => `($1, $${idx + 2})`).join(", ");
      await client.query(
        `INSERT INTO application_tags (application_id, tag) VALUES ${values} ON CONFLICT DO NOTHING`,
        [app.id, ...data.tags]
      );
    }

    await client.query(
      `INSERT INTO activity_log (user_id, application_id, action, metadata)
       VALUES ($1, $2, 'application.created', $3)`,
      [user.sub, app.id, JSON.stringify({ company: app.company_name, title: app.job_title })]
    );

    return { app, tags: data.tags ?? [] };
  });

  await invalidate(`dashboard:${user.sub}:*`);
  res.status(201).json(mapApp(result.app, result.tags));
}

export async function update(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const data = updateSchema.parse(req.body);

  const existing = await query<AppRow>(
    `SELECT * FROM applications WHERE id=$1 AND user_id=$2`,
    [req.params.id, user.sub]
  );
  if (!existing.rowCount) throw new HttpError(404, "Application not found");

  const fields: Record<string, unknown> = {
    job_title: data.jobTitle,
    company_name: data.companyName,
    company_domain: data.companyDomain,
    job_description: data.jobDescription,
    job_url: data.jobUrl,
    salary_min: data.salaryMin,
    salary_max: data.salaryMax,
    location: data.location,
    work_type: data.workType,
    status: data.status,
    priority: data.priority,
    applied_date: data.appliedDate,
    notes: data.notes
  };

  const sets: string[] = [];
  const params: unknown[] = [];
  let i = 1;
  for (const [col, val] of Object.entries(fields)) {
    if (val !== undefined) { sets.push(`${col} = $${i++}`); params.push(val); }
  }

  await withTx(async (client) => {
    if (sets.length > 0) {
      params.push(req.params.id, user.sub);
      await client.query(
        `UPDATE applications SET ${sets.join(", ")} WHERE id=$${i++} AND user_id=$${i}`,
        params
      );
    }

    if (data.tags) {
      await client.query(`DELETE FROM application_tags WHERE application_id=$1`, [req.params.id]);
      if (data.tags.length > 0) {
        const values = data.tags.map((_, idx) => `($1, $${idx + 2})`).join(", ");
        await client.query(
          `INSERT INTO application_tags (application_id, tag) VALUES ${values} ON CONFLICT DO NOTHING`,
          [req.params.id, ...data.tags]
        );
      }
    }

    await client.query(
      `INSERT INTO activity_log (user_id, application_id, action, metadata)
       VALUES ($1, $2, 'application.updated', $3)`,
      [user.sub, req.params.id, JSON.stringify({ fields: Object.keys(fields).filter((k) => fields[k] !== undefined) })]
    );
  });

  const r = await query<AppRow>(`SELECT * FROM applications WHERE id=$1 AND user_id=$2`, [
    req.params.id,
    user.sub
  ]);
  const t = await query<{ tag: string }>(
    `SELECT tag FROM application_tags WHERE application_id=$1`,
    [req.params.id]
  );
  await invalidate(`dashboard:${user.sub}:*`);
  res.json(mapApp(r.rows[0], t.rows.map((x) => x.tag)));
}

export async function remove(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const r = await query(`DELETE FROM applications WHERE id=$1 AND user_id=$2`, [
    req.params.id,
    user.sub
  ]);
  if (!r.rowCount) throw new HttpError(404, "Application not found");
  await invalidate(`dashboard:${user.sub}:*`);
  res.json({ ok: true });
}

export async function patchStatus(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const { status } = statusSchema.parse(req.body);
  const target = await query<{ max_position: number | null }>(
    `SELECT COALESCE(MAX(position), -1) AS max_position FROM applications WHERE user_id=$1 AND status=$2`,
    [user.sub, status]
  );
  const nextPos = (target.rows[0].max_position ?? -1) + 1;
  const r = await query<AppRow>(
    `UPDATE applications SET status=$1, position=$2 WHERE id=$3 AND user_id=$4 RETURNING *`,
    [status, nextPos, req.params.id, user.sub]
  );
  if (!r.rowCount) throw new HttpError(404, "Application not found");

  await query(
    `INSERT INTO activity_log (user_id, application_id, action, metadata)
     VALUES ($1, $2, 'application.status_changed', $3)`,
    [user.sub, req.params.id, JSON.stringify({ status })]
  );
  await invalidate(`dashboard:${user.sub}:*`);
  res.json(mapApp(r.rows[0]));
}
