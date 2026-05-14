/* Copyright (c) 2026 Hemang Parmar */
import { api, apiBaseUrl, tokenStore } from "./client";
import type { InterviewQuestion, MatchResult } from "../types";

export const aiApi = {
  match: (data: {
    applicationId?: string;
    resumeText?: string;
    resumeKey?: string;
    jobDescription: string;
  }) => api.post<MatchResult>("/ai/match", data),
  interviewPrep: (applicationId: string) =>
    api.post<{ questions: InterviewQuestion[] }>("/ai/interview-prep", { applicationId }),
  savePracticeAnswer: (data: { applicationId: string; questionIndex: number; answer: string }) =>
    api.post<{ ok: true }>("/ai/practice-answer", data)
};

export async function streamCoverLetter(opts: {
  applicationId: string;
  resumeText?: string;
  resumeKey?: string;
  onToken: (token: string) => void;
  onDone: () => void;
  onError: (msg: string) => void;
  signal?: AbortSignal;
}): Promise<void> {
  const res = await fetch(`${apiBaseUrl}/api/ai/cover-letter`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${tokenStore.access ?? ""}`,
      Accept: "text/event-stream"
    },
    body: JSON.stringify({
      applicationId: opts.applicationId,
      resumeText: opts.resumeText,
      resumeKey: opts.resumeKey
    }),
    signal: opts.signal
  });

  if (!res.ok || !res.body) {
    opts.onError(`AI engine returned status ${res.status}`);
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let streaming = true;

  while (streaming) {
    const { value, done } = await reader.read();
    if (done) {
      streaming = false;
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";
    for (const evt of events) {
      const lines = evt.split("\n");
      let name = "message";
      let data = "";
      for (const line of lines) {
        if (line.startsWith("event:")) name = line.slice(6).trim();
        else if (line.startsWith("data:")) data += line.slice(5).trim();
      }
      if (!data) continue;
      try {
        const parsed = JSON.parse(data);
        if (name === "token") opts.onToken(parsed.token ?? "");
        else if (name === "done") opts.onDone();
        else if (name === "error") opts.onError(parsed.error ?? "Unknown error");
      } catch {
        /* ignore malformed frame */
      }
    }
  }
  opts.onDone();
}
