/**
 * Copyright (c) 2026 Hemang Parmar
 *
 * HireTrack — Weekly Digest Lambda.
 *
 * Triggered nightly by an EventBridge schedule (rate(1 day) at 14:00 UTC).
 * On Sundays it computes per-user weekly stats and emails a digest via SES.
 * On other days it scans `reminders` for any rows whose due_date has passed
 * and sends a one-off reminder email per row, marking them as sent.
 *
 * Environment variables required:
 *   DATABASE_URL          — Postgres connection string (RDS)
 *   SES_FROM_EMAIL        — verified sender
 *   APP_URL               — frontend base URL used in email links
 *   AWS_REGION            — for SES client
 */

"use strict";

const { Client } = require("pg");
const { SESClient, SendEmailCommand } = require("@aws-sdk/client-ses");

const ses = new SESClient({ region: process.env.AWS_REGION || "us-east-1" });

exports.handler = async () => {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const today = new Date();
    const isSunday = today.getUTCDay() === 0;

    const dueRemindersSent = await sendDueReminders(client);
    let digestsSent = 0;
    if (isSunday) digestsSent = await sendWeeklyDigests(client);

    return { dueRemindersSent, digestsSent };
  } finally {
    await client.end();
  }
};

async function sendDueReminders(client) {
  const due = await client.query(
    `SELECT r.id, r.note, r.due_date, u.email, u.name,
            a.company_name, a.job_title
     FROM reminders r
     JOIN users u ON u.id = r.user_id
     LEFT JOIN applications a ON a.id = r.application_id
     WHERE r.sent = FALSE
       AND r.due_date <= NOW()
       AND u.deleted_at IS NULL
       AND u.email_notifications = TRUE
     ORDER BY r.due_date ASC
     LIMIT 200`
  );

  let count = 0;
  for (const row of due.rows) {
    await sendEmail({
      to: row.email,
      subject: `Reminder: ${row.job_title || "follow up"}${row.company_name ? ` · ${row.company_name}` : ""}`,
      html: reminderHtml(row)
    });
    await client.query(`UPDATE reminders SET sent = TRUE WHERE id = $1`, [row.id]);
    count++;
  }
  return count;
}

async function sendWeeklyDigests(client) {
  const weekStart = mondayOfThisWeek();

  const users = await client.query(
    `SELECT id, email, name FROM users WHERE deleted_at IS NULL AND email_notifications = TRUE`
  );

  let count = 0;
  for (const user of users.rows) {
    const stats = await client.query(
      `SELECT
         (SELECT COUNT(*) FROM applications WHERE user_id = $1 AND created_at >= $2)::int AS applied,
         (SELECT COUNT(*) FROM applications WHERE user_id = $1 AND status IN ('phone_screen','interview','offer') AND updated_at >= $2)::int AS responses,
         (SELECT COUNT(*) FROM applications WHERE user_id = $1 AND status = 'interview' AND updated_at >= $2)::int AS interviews`,
      [user.id, weekStart]
    );

    const { applied, responses, interviews } = stats.rows[0];
    if (applied + responses + interviews === 0) continue;

    await client.query(
      `INSERT INTO weekly_stats (user_id, week_start, applications_count, responses_count, interviews_count)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, week_start) DO UPDATE
         SET applications_count = EXCLUDED.applications_count,
             responses_count    = EXCLUDED.responses_count,
             interviews_count   = EXCLUDED.interviews_count`,
      [user.id, weekStart, applied, responses, interviews]
    );

    await sendEmail({
      to: user.email,
      subject: "Your HireTrack week in review",
      html: digestHtml({ name: user.name, applied, responses, interviews })
    });
    count++;
  }
  return count;
}

async function sendEmail({ to, subject, html }) {
  await ses.send(
    new SendEmailCommand({
      Source: process.env.SES_FROM_EMAIL,
      Destination: { ToAddresses: [to] },
      Message: {
        Subject: { Data: subject, Charset: "UTF-8" },
        Body: { Html: { Data: html, Charset: "UTF-8" } }
      }
    })
  );
}

function digestHtml({ name, applied, responses, interviews }) {
  const appUrl = process.env.APP_URL || "https://hiretrack.app";
  const cell = (label, value) => `
    <td style="padding:18px;background:#F8FAFC;border-radius:12px;text-align:center;">
      <div style="font-size:28px;font-weight:700;color:#0F172A;">${value}</div>
      <div style="font-size:12px;color:#64748B;text-transform:uppercase;letter-spacing:.05em;">${label}</div>
    </td><td style="width:8px;"></td>`;
  return `
    <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:auto;color:#0F172A;">
      <h2 style="color:#7C3AED;margin-bottom:4px;">Your week on HireTrack</h2>
      <p style="color:#475569;margin-top:0;">Here's your job hunt at a glance, ${escapeHtml(name)}.</p>
      <table style="width:100%;border-collapse:collapse;margin-top:20px;">
        <tr>${cell("Applications", applied)}${cell("Responses", responses)}${cell("Interviews", interviews)}</tr>
      </table>
      <a href="${appUrl}/dashboard" style="display:inline-block;margin-top:24px;background:#0F172A;color:white;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600;">
        Open the full dashboard
      </a>
      <p style="color:#64748B;font-size:12px;margin-top:32px;">© 2026 Hemang Parmar — HireTrack</p>
    </div>`;
}

function reminderHtml(row) {
  const appUrl = process.env.APP_URL || "https://hiretrack.app";
  return `
    <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:auto;color:#0F172A;">
      <h2 style="color:#7C3AED;margin-bottom:4px;">Time to follow up</h2>
      <p>${row.job_title ? `<strong>${escapeHtml(row.job_title)}</strong>` : "Application reminder"}${row.company_name ? ` · ${escapeHtml(row.company_name)}` : ""}</p>
      ${row.note ? `<blockquote style="border-left:3px solid #7C3AED;padding-left:12px;color:#334155;">${escapeHtml(row.note)}</blockquote>` : ""}
      <a href="${appUrl}/board" style="display:inline-block;margin-top:16px;background:#7C3AED;color:white;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600;">
        Open my board
      </a>
      <p style="color:#64748B;font-size:12px;margin-top:32px;">© 2026 Hemang Parmar — HireTrack</p>
    </div>`;
}

function mondayOfThisWeek() {
  const d = new Date();
  const day = d.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diff);
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

function escapeHtml(s) {
  if (!s) return "";
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
