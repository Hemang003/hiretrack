/* Copyright (c) 2026 Hemang Parmar
 *
 * The HireTrack AI engine.
 *
 * This module is the single integration point for every AI-powered feature
 * in the product (resume matcher, cover letter generator, interview prep).
 * The underlying provider is intentionally abstracted away — callers always
 * talk to "the AI engine" through this service. Swapping the inference
 * backend later is a single-file change.
 */
import OpenAI from "openai";
import crypto from "node:crypto";
import { config } from "../config.js";
import { logger } from "./logger.service.js";
import { getCached, setCached } from "./redis.service.js";

const aiEngine = new OpenAI({
  apiKey: config.ai.apiKey,
  baseURL: config.ai.baseUrl
});

export interface MatchResult {
  match_score: number;
  matched_keywords: string[];
  missing_keywords: string[];
  suggestions: string[];
  summary: string;
}

export interface InterviewQuestion {
  question: string;
  rationale: string;
}

const SYSTEM_PROMPTS = {
  match: `You are HireTrack's resume matching analyst. You compare a candidate's resume against a job description and return a precise, recruiter-grade analysis. Respond ONLY with strict JSON, no prose, no markdown fences.

Schema:
{
  "match_score": <integer 0-100>,
  "matched_keywords": [<string>, ...],   // 5-15 concrete skills/tools/phrases present in BOTH
  "missing_keywords": [<string>, ...],   // 3-10 important phrases in the JD but NOT in the resume
  "suggestions": [<string>, <string>, <string>],  // exactly 3 actionable, specific edits
  "summary": <2-3 sentence overall fit summary, professional tone>
}`,
  coverLetter: `You are HireTrack's professional writing assistant. Write a personalized, confident, concise cover letter (4 short paragraphs, ~280 words) from the candidate to the hiring manager. No clichés ("I am writing to apply..."), no flattery. Open with a hook tied to the company's mission or the role's most interesting challenge. Quantify achievements when the resume supports it. Close with a clear next step.

Use plain text only — no markdown, no headings, no bullet points. Begin directly with "Dear Hiring Team," (or the team name if obvious from the JD). End with the candidate's name on its own line.`,
  interview: `You are HireTrack's interview prep coach. Given a job description, generate exactly 5 high-signal interview questions a hiring panel is likely to ask for this role. Mix behavioral, technical, and role-specific. Each question should be one the candidate cannot answer with a generic script. Respond ONLY with strict JSON, no markdown:

{
  "questions": [
    { "question": <string>, "rationale": <1-sentence why-this-question-matters> },
    ... (exactly 5 entries)
  ]
}`
} as const;

export function jdHash(resumeKey: string, jobDescription: string): string {
  return crypto
    .createHash("sha256")
    .update(`${resumeKey}::${jobDescription.trim()}`)
    .digest("hex");
}

export async function matchResumeToJob(opts: {
  resumeText: string;
  jobDescription: string;
  cacheKey: string;
}): Promise<MatchResult> {
  const cached = await getCached<MatchResult>(`ai:match:${opts.cacheKey}`);
  if (cached) {
    logger.info("hiretrack.ai.match.cache_hit", { key: opts.cacheKey });
    return cached;
  }

  const completion = await aiEngine.chat.completions.create({
    model: config.ai.model,
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPTS.match },
      {
        role: "user",
        content: `RESUME:\n${opts.resumeText.slice(0, 12_000)}\n\nJOB DESCRIPTION:\n${opts.jobDescription.slice(0, 8_000)}`
      }
    ]
  });

  const raw = completion.choices[0]?.message?.content ?? "{}";
  const parsed = safeJson<MatchResult>(raw, {
    match_score: 0,
    matched_keywords: [],
    missing_keywords: [],
    suggestions: [],
    summary: ""
  });
  parsed.match_score = clamp(Number(parsed.match_score) || 0, 0, 100);

  await setCached(`ai:match:${opts.cacheKey}`, parsed, 60 * 60 * 24 * 7);
  return parsed;
}

export async function* streamCoverLetter(opts: {
  resumeText: string;
  jobDescription: string;
  companyName: string;
  candidateName: string;
}): AsyncGenerator<string> {
  const stream = await aiEngine.chat.completions.create({
    model: config.ai.model,
    temperature: 0.7,
    stream: true,
    messages: [
      { role: "system", content: SYSTEM_PROMPTS.coverLetter },
      {
        role: "user",
        content: `Candidate name: ${opts.candidateName}\nCompany: ${opts.companyName}\n\nRESUME:\n${opts.resumeText.slice(0, 10_000)}\n\nJOB DESCRIPTION:\n${opts.jobDescription.slice(0, 6_000)}`
      }
    ]
  });

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content;
    if (delta) yield delta;
  }
}

export async function generateInterviewQuestions(jobDescription: string): Promise<InterviewQuestion[]> {
  const completion = await aiEngine.chat.completions.create({
    model: config.ai.model,
    temperature: 0.4,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPTS.interview },
      { role: "user", content: jobDescription.slice(0, 10_000) }
    ]
  });

  const raw = completion.choices[0]?.message?.content ?? "{}";
  const parsed = safeJson<{ questions: InterviewQuestion[] }>(raw, { questions: [] });
  return (parsed.questions ?? []).slice(0, 5);
}

function safeJson<T>(raw: string, fallback: T): T {
  try {
    const cleaned = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    return JSON.parse(cleaned) as T;
  } catch (err) {
    logger.warn("hiretrack.ai.json_parse_failed", { error: String((err as Error).message) });
    return fallback;
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}
