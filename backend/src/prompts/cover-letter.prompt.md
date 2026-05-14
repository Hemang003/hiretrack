# HireTrack AI engine — Cover Letter prompt

Used by `ai.service.ts → streamCoverLetter`.

The AI engine streams a personalized cover letter as plain text. Constraints:

- Four short paragraphs, ~280 words total
- Open with a hook tied to the company's mission or the role's most interesting challenge
- Quantify achievements when supported by the resume
- Close with a clear, confident next step
- No markdown, no headings, no bullet points
- Begin with `Dear Hiring Team,` (or the team name if obvious from the JD)
- End with the candidate's name on its own line
