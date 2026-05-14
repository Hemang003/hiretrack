# HireTrack AI engine — Resume Match prompt

Used by `ai.service.ts → matchResumeToJob`.

The AI engine receives a resume + a job description and must return a strict JSON
object with the following keys:

- `match_score` — integer between 0 and 100 reflecting overall fit
- `matched_keywords` — concrete tools, skills, and phrases present in **both** documents
- `missing_keywords` — important phrases in the JD that are absent from the resume
- `suggestions` — exactly three actionable resume edits tailored to this role
- `summary` — a 2–3 sentence recruiter-grade fit summary

Output must be valid JSON. No prose, no markdown fences, no commentary.
