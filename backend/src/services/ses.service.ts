/* Copyright (c) 2026 Hemang Parmar */
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import { config, isAwsConfigured } from "../config.js";
import { logger } from "./logger.service.js";

const client = new SESClient({
  region: config.aws.region,
  credentials: isAwsConfigured()
    ? { accessKeyId: config.aws.accessKeyId, secretAccessKey: config.aws.secretAccessKey }
    : undefined
});

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail({ to, subject, html, text }: EmailMessage): Promise<void> {
  if (!isAwsConfigured()) {
    logger.info("hiretrack.ses.email_logged", { to, subject });
    return;
  }
  await client.send(
    new SendEmailCommand({
      Source: config.aws.sesFromEmail,
      Destination: { ToAddresses: [to] },
      Message: {
        Subject: { Data: subject, Charset: "UTF-8" },
        Body: {
          Html: { Data: html, Charset: "UTF-8" },
          Text: { Data: text ?? stripHtml(html), Charset: "UTF-8" }
        }
      }
    })
  );
  logger.info("hiretrack.ses.email_sent", { to, subject });
}

export function welcomeEmail(name: string): EmailMessage["html"] {
  return `
  <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:auto;color:#0F172A;">
    <div style="background:linear-gradient(135deg,#0F172A,#7C3AED);padding:36px 24px;border-radius:16px;color:white;">
      <h1 style="margin:0;font-size:24px;">Welcome to HireTrack, ${escapeHtml(name)}</h1>
      <p style="margin:8px 0 0;opacity:.85;">Track every application. Understand every opportunity. Land faster.</p>
    </div>
    <div style="padding:24px 0;line-height:1.6;">
      <p>You're in. HireTrack helps you keep every job application organized in one beautiful Kanban board, with built-in resume matching, cover letter drafts, and interview prep powered by the HireTrack AI engine.</p>
      <p>Start by adding your first application — drag it across the pipeline as it moves through stages, and let the AI engine help you stand out.</p>
      <a href="${config.appUrl}/board"
         style="display:inline-block;background:#7C3AED;color:white;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600;">
        Open my board
      </a>
    </div>
    <p style="color:#64748B;font-size:12px;margin-top:32px;">© 2026 Hemang Parmar — HireTrack</p>
  </div>`;
}

export function weeklyDigestEmail(opts: {
  name: string;
  applied: number;
  responses: number;
  interviews: number;
}): EmailMessage["html"] {
  return `
  <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:auto;color:#0F172A;">
    <h2 style="color:#7C3AED;margin-bottom:4px;">Your week on HireTrack</h2>
    <p style="color:#475569;margin-top:0;">Here's a quick look at your job hunt this week, ${escapeHtml(opts.name)}.</p>
    <table style="width:100%;border-collapse:collapse;margin-top:20px;">
      <tr>
        ${digestCell("Applications", opts.applied)}
        ${digestCell("Responses", opts.responses)}
        ${digestCell("Interviews", opts.interviews)}
      </tr>
    </table>
    <a href="${config.appUrl}/dashboard"
       style="display:inline-block;margin-top:24px;background:#0F172A;color:white;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600;">
      View full dashboard
    </a>
    <p style="color:#64748B;font-size:12px;margin-top:32px;">© 2026 Hemang Parmar — HireTrack</p>
  </div>`;
}

function digestCell(label: string, value: number): string {
  return `<td style="padding:18px;background:#F8FAFC;border-radius:12px;text-align:center;">
    <div style="font-size:28px;font-weight:700;color:#0F172A;">${value}</div>
    <div style="font-size:12px;color:#64748B;text-transform:uppercase;letter-spacing:.05em;">${label}</div>
  </td><td style="width:8px;"></td>`;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
