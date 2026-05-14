/* Copyright (c) 2026 Hemang Parmar */
import { Request, Response } from "express";
import { query } from "../db/index.js";
import { AuthedRequest } from "../middleware/auth.middleware.js";
import { getCached, setCached } from "../services/redis.service.js";

export async function stats(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const cacheKey = `dashboard:${user.sub}:stats`;
  const cached = await getCached<unknown>(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }

  const [totals, byStatus, byWeek, topCompanies, goal, responseStats] = await Promise.all([
    query<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM applications WHERE user_id=$1`,
      [user.sub]
    ),
    query<{ status: string; count: number }>(
      `SELECT status, COUNT(*)::int AS count FROM applications WHERE user_id=$1 GROUP BY status`,
      [user.sub]
    ),
    query<{ week_start: string; count: number }>(
      `SELECT to_char(date_trunc('week', created_at), 'YYYY-MM-DD') AS week_start,
              COUNT(*)::int AS count
       FROM applications
       WHERE user_id=$1 AND created_at > NOW() - INTERVAL '8 weeks'
       GROUP BY week_start
       ORDER BY week_start ASC`,
      [user.sub]
    ),
    query<{ company_name: string; count: number }>(
      `SELECT company_name, COUNT(*)::int AS count
       FROM applications
       WHERE user_id=$1
       GROUP BY company_name
       ORDER BY count DESC
       LIMIT 5`,
      [user.sub]
    ),
    query<{ weekly_goal: number }>(`SELECT weekly_goal FROM users WHERE id=$1`, [user.sub]),
    query<{ applied: number; responses: number; avg_response_days: number | null }>(
      `WITH apps AS (
         SELECT id, status, created_at,
                EXISTS (
                  SELECT 1 FROM activity_log al
                  WHERE al.application_id = a.id
                  AND al.action = 'application.status_changed'
                ) AS responded
         FROM applications a
         WHERE user_id=$1
       )
       SELECT
         (SELECT COUNT(*) FROM apps WHERE status != 'wishlist')::int AS applied,
         (SELECT COUNT(*) FROM apps WHERE status IN ('phone_screen','interview','offer'))::int AS responses,
         (
           SELECT AVG(EXTRACT(EPOCH FROM (al.created_at - a.created_at)) / 86400)::numeric(10,1)
           FROM applications a
           JOIN activity_log al ON al.application_id = a.id
           WHERE a.user_id = $1
             AND al.action = 'application.status_changed'
         ) AS avg_response_days`,
      [user.sub]
    )
  ]);

  const statusCounts = Object.fromEntries(byStatus.rows.map((r) => [r.status, r.count]));
  const active = ["applied", "phone_screen", "interview", "offer"].reduce(
    (s, k) => s + (statusCounts[k] ?? 0),
    0
  );
  const total = totals.rows[0].total;
  const responseRate = responseStats.rows[0].applied
    ? Math.round((responseStats.rows[0].responses / responseStats.rows[0].applied) * 100)
    : 0;

  const currentWeekStart = new Date();
  currentWeekStart.setUTCHours(0, 0, 0, 0);
  currentWeekStart.setUTCDate(currentWeekStart.getUTCDate() - currentWeekStart.getUTCDay());
  const weekKey = currentWeekStart.toISOString().slice(0, 10);
  const thisWeek = byWeek.rows.find((r) => r.week_start === weekKey)?.count ?? 0;

  const payload = {
    totalApplications: total,
    activePipeline: active,
    responseRate,
    avgResponseDays: responseStats.rows[0].avg_response_days ?? 0,
    byStatus: statusCounts,
    byWeek: byWeek.rows,
    topCompanies: topCompanies.rows,
    weeklyGoal: goal.rows[0]?.weekly_goal ?? 10,
    thisWeekProgress: thisWeek
  };

  await setCached(cacheKey, payload, 60);
  res.json(payload);
}

export async function activity(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const r = await query(
    `SELECT al.id, al.action, al.metadata, al.created_at,
            a.company_name, a.job_title
     FROM activity_log al
     LEFT JOIN applications a ON a.id = al.application_id
     WHERE al.user_id = $1
     ORDER BY al.created_at DESC
     LIMIT 10`,
    [user.sub]
  );
  res.json(r.rows);
}
