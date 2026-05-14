# HireTrack AI engine — Interview Prep prompt

Used by `ai.service.ts → generateInterviewQuestions`.

The AI engine receives a job description and returns exactly five high-signal
interview questions in JSON:

```json
{
  "questions": [
    { "question": "...", "rationale": "..." }
  ]
}
```

The five questions should be a deliberate mix of behavioral, technical, and
role-specific. Each rationale is a single sentence explaining why a panel
would likely ask it.
