/* Copyright (c) 2026 Hemang Parmar */
import { Request, Response } from "express";
import { z } from "zod";
import { query } from "../db/index.js";
import { AuthedRequest } from "../middleware/auth.middleware.js";
import { HttpError } from "../middleware/error.middleware.js";
import {
  matchResumeToJob,
  streamCoverLetter,
  generateInterviewQuestions,
  jdHash
} from "../services/ai.service.js";
import { presignedGetUrl } from "../services/s3.service.js";
import { extractPdfText } from "../utils/pdf.js";
import { logger } from "../services/logger.service.js";

const matchSchema = z.object({
  applicationId: z.string().uuid().optional(),
  resumeText: z.string().max(50_000).optional(),
  resumeKey: z.string().optional(),
  jobDescription: z.string().min(20).max(20_000)
});

const coverLetterSchema = z.object({
  applicationId: z.string().uuid(),
  resumeText: z.string().min(20).max(50_000).optional(),
  resumeKey: z.string().optional()
});

const interviewSchema = z.object({
  applicationId: z.string().uuid()
});

const practiceAnswerSchema = z.object({
  applicationId: z.string().uuid(),
  questionIndex: z.number().int().min(0).max(20),
  answer: z.string().max(20_000)
});

async function resolveResumeText(opts: { text?: string; key?: string }): Promise<string> {
  if (opts.text && opts.text.trim().length > 0) return opts.text;
  if (!opts.key) throw new HttpError(400, "Either resumeText or resumeKey is required");
  const url = await presignedGetUrl(opts.key, 60);
  const res = await fetch(url);
  if (!res.ok) throw new HttpError(500, "Could not download resume from storage");
  const buf = Buffer.from(await res.arrayBuffer());
  return extractPdfText(buf);
}

export async function match(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const data = matchSchema.parse(req.body);
  const resumeText = await resolveResumeText({ text: data.resumeText, key: data.resumeKey });
  const cacheKey = jdHash(data.resumeKey ?? "inline", data.jobDescription);

  const result = await matchResumeToJob({
    resumeText,
    jobDescription: data.jobDescription,
    cacheKey
  });

  if (data.applicationId) {
    await query(
      `INSERT INTO ai_analyses (
        application_id, user_id, resume_s3_key, jd_hash,
        match_score, matched_keywords, missing_keywords, suggestions, summary
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        data.applicationId,
        user.sub,
        data.resumeKey ?? null,
        cacheKey,
        result.match_score,
        JSON.stringify(result.matched_keywords),
        JSON.stringify(result.missing_keywords),
        JSON.stringify(result.suggestions),
        result.summary
      ]
    );
    await query(
      `INSERT INTO activity_log (user_id, application_id, action, metadata)
       VALUES ($1, $2, 'ai.match_run', $3)`,
      [user.sub, data.applicationId, JSON.stringify({ score: result.match_score })]
    );
  }

  res.json(result);
}

export async function coverLetter(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const data = coverLetterSchema.parse(req.body);

  const app = await query<{
    job_title: string;
    company_name: string;
    job_description: string | null;
  }>(
    `SELECT job_title, company_name, job_description FROM applications WHERE id=$1 AND user_id=$2`,
    [data.applicationId, user.sub]
  );
  if (!app.rowCount) throw new HttpError(404, "Application not found");

  const profile = await query<{ name: string }>(`SELECT name FROM users WHERE id=$1`, [user.sub]);
  const candidateName = profile.rows[0]?.name ?? "Candidate";

  const resumeText = await resolveResumeText({ text: data.resumeText, key: data.resumeKey });

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  let buffer = "";
  try {
    const stream = streamCoverLetter({
      resumeText,
      jobDescription: app.rows[0].job_description ?? "",
      companyName: app.rows[0].company_name,
      candidateName
    });

    for await (const token of stream) {
      buffer += token;
      res.write(`event: token\ndata: ${JSON.stringify({ token })}\n\n`);
    }

    await query(
      `INSERT INTO ai_analyses (application_id, user_id, jd_hash, cover_letter)
       VALUES ($1, $2, $3, $4)`,
      [
        data.applicationId,
        user.sub,
        jdHash(data.resumeKey ?? "inline", app.rows[0].job_description ?? ""),
        buffer
      ]
    );
    await query(
      `INSERT INTO activity_log (user_id, application_id, action, metadata)
       VALUES ($1, $2, 'ai.cover_letter_generated', '{}'::jsonb)`,
      [user.sub, data.applicationId]
    );

    res.write(`event: done\ndata: ${JSON.stringify({ length: buffer.length })}\n\n`);
  } catch (err) {
    logger.error("hiretrack.ai.cover_letter_failed", { error: String((err as Error).message) });
    res.write(`event: error\ndata: ${JSON.stringify({ error: "AI engine failed to stream" })}\n\n`);
  } finally {
    res.end();
  }
}

export async function interviewPrep(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const data = interviewSchema.parse(req.body);

  const app = await query<{ job_description: string | null }>(
    `SELECT job_description FROM applications WHERE id=$1 AND user_id=$2`,
    [data.applicationId, user.sub]
  );
  if (!app.rowCount) throw new HttpError(404, "Application not found");

  const questions = await generateInterviewQuestions(app.rows[0].job_description ?? "");

  await query(
    `INSERT INTO ai_analyses (application_id, user_id, jd_hash, interview_questions)
     VALUES ($1, $2, $3, $4)`,
    [
      data.applicationId,
      user.sub,
      jdHash("inline", app.rows[0].job_description ?? ""),
      JSON.stringify(questions)
    ]
  );
  await query(
    `INSERT INTO activity_log (user_id, application_id, action, metadata)
     VALUES ($1, $2, 'ai.interview_prep_generated', $3)`,
    [user.sub, data.applicationId, JSON.stringify({ count: questions.length })]
  );

  res.json({ questions });
}

export async function savePracticeAnswer(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const data = practiceAnswerSchema.parse(req.body);
  await query(
    `UPDATE ai_analyses
       SET practice_answers = practice_answers || jsonb_build_object($1::text, $2::text)
     WHERE application_id=$3 AND user_id=$4 AND interview_questions IS NOT NULL`,
    [String(data.questionIndex), data.answer, data.applicationId, user.sub]
  );
  res.json({ ok: true });
}

export async function getAnalyses(req: Request, res: Response): Promise<void> {
  const { user } = req as AuthedRequest;
  const appId = typeof req.query.applicationId === "string" ? req.query.applicationId : undefined;
  const where = appId
    ? "WHERE user_id=$1 AND application_id=$2"
    : "WHERE user_id=$1";
  const params: unknown[] = appId ? [user.sub, appId] : [user.sub];
  const r = await query(
    `SELECT id, application_id, match_score, matched_keywords, missing_keywords,
            suggestions, summary, cover_letter, interview_questions, practice_answers, created_at
     FROM ai_analyses ${where} ORDER BY created_at DESC LIMIT 50`,
    params
  );
  res.json(r.rows);
}
