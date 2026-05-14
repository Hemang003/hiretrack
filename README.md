# HireTrack — Smart Job Application Tracker

> **Track every application. Understand every opportunity. Land faster.**

HireTrack is a production-grade, full-stack job-hunt workspace. It combines a
beautiful drag-and-drop Kanban pipeline with a built-in **AI engine** that
scores your resume against any job description, drafts personalized cover
letters live, and prepares you for interviews — all in one place.

Built end-to-end by **Hemang Parmar**.

---

## Overview

The product is structured around three jobs to be done:

1. **Stay organized** — a six-stage Kanban board (Wishlist → Applied → Phone
   Screen → Interview → Offer → Rejected) for every application you're
   tracking, with notes, tags, salary, location, priority, and follow-up
   reminders.
2. **Tailor each application** — the HireTrack AI engine surfaces a match
   score with keyword feedback, streams a tailored cover letter as you watch,
   and drafts five high-signal interview questions specific to the role.
3. **Understand the trend** — a real dashboard with weekly application counts,
   response rates, top companies, and a goal tracker — so the hunt feels like
   progress, not a guessing game.

The codebase is a monorepo: React + TypeScript SPA, Node.js + Express API,
PostgreSQL, Redis, AWS infrastructure, Docker for local dev, and a full
GitHub Actions CI/CD pipeline.

---

## Screenshots

A quick visual tour through the app.

### Sign in
![Login page](docs/screenshots/01-login.png)

### Dashboard — momentum at a glance
![Dashboard, stats and weekly trend](docs/screenshots/02-dashboard-1.png)
![Dashboard, top companies and activity feed](docs/screenshots/03-dashboard-2.png)

### Board — every application in one pipeline
![Kanban board with drag-and-drop across six stages](docs/screenshots/04-board.png)

### AI tools — resume match, cover letter, interview prep
![AI tools page](docs/screenshots/05-ai-tools.png)

### Documents vault
![Documents page with resume and cover-letter management](docs/screenshots/06-documents.png)

### Settings
![Settings page with profile, weekly goal, theme, account](docs/screenshots/07-settings.png)

---

## Features

### Core workflow
- Email + password authentication with JWT access (15m) + refresh (30d) tokens
- Kanban board with drag-and-drop across all six stages
- Full application detail drawer (notes, tags, priority, reminders, AI tools)
- Inline filters: status, company, tag, date range
- Application form with auto-saved drafts and live company logo preview

### AI engine
- **Resume matcher** — upload a resume (PDF, stored in S3), paste any JD,
  receive a 0–100 match score, matched/missing keywords, three actionable
  suggestions, and a written fit summary. Results are cached in Redis so
  re-running the same pair is instant.
- **Cover letter generator** — one click, streamed token-by-token over
  Server-Sent Events into a rich text editor. Copy or export as PDF.
- **Interview prep** — five tailored questions per application with a
  practice answer space that's saved back to the record.

### Insights
- Animated stat cards: total applications, active pipeline, response rate,
  average time-to-response
- Weekly applications line chart, status donut, top-companies bar chart
- Goal tracker with a weekly target you can adjust in Settings
- Recent activity feed across applications, AI runs, reminders, and uploads

### Productivity
- Documents vault for multiple resume versions, cover letters, portfolios,
  and references — all stored in S3 with presigned download URLs
- In-app notification bell for upcoming reminders
- Email reminders + weekly digest via AWS SES, driven by a nightly Lambda
- Dark mode toggle, persisted in `localStorage`
- Fully responsive — mobile-first

---

## Tech stack

### Frontend
- **React 18** + **TypeScript** in strict mode
- **Tailwind CSS** with a custom design system (deep navy + accent purple)
- **Framer Motion** for transitions, drag visuals, micro-interactions
- **TanStack Query (React Query)** for server state
- **React Hook Form** + **Zod** for validation
- **Recharts** for analytics charts
- **@dnd-kit** for the Kanban board
- **React Quill** for the cover letter editor, **jsPDF** for PDF export
- **React Router v6**, **Axios**, **Lucide React**

### Backend
- **Node.js 20** + **Express** in TypeScript (strict)
- **JWT** auth (bcrypt-hashed passwords, refresh-token rotation)
- **Zod** validation on every endpoint
- **express-rate-limit** backed by Redis
- **Helmet** + **CORS** for transport security
- **Winston** structured JSON logs shipped to CloudWatch in production
- **Multer** for multipart uploads
- Chat-completions SDK pointed at the AI engine's base URL

### AWS services
| Service | Use |
| --- | --- |
| **EC2** | Production host running the compose stack via systemd |
| **S3** | Resume, avatar, document, and export uploads (presigned URLs) |
| **RDS (PostgreSQL)** | Production database; Docker Postgres for local |
| **ElastiCache (Redis)** | Session cache, rate limit state, AI response cache |
| **SES** | Welcome email on signup + weekly digest + reminder emails |
| **CloudWatch Logs** | Winston transport for structured production logs |
| **Lambda + EventBridge** | Nightly digest + due-reminder job |
| **ECR** | Container registry for the CI/CD pipeline |

### Infrastructure
- **Docker + Docker Compose** for one-command local dev
- **GitHub Actions** for lint → test → build → push to ECR → SSH deploy to EC2
- **systemd** unit + `deploy.sh` for production rollout

---

## Architecture

```mermaid
flowchart LR
  subgraph Client
    UI[React 18 SPA<br/>Tailwind + Framer Motion]
  end

  subgraph Edge[EC2 host]
    NGINX[nginx<br/>SPA + /api proxy]
    API[Node.js / Express API]
  end

  subgraph Data
    PG[(RDS PostgreSQL)]
    RDS_CACHE[(ElastiCache Redis)]
    S3[(S3 bucket<br/>resumes / avatars / docs)]
  end

  subgraph AI
    ENG[AI engine<br/>chat completions + SSE]
  end

  subgraph Async[AWS asynchronous]
    LMB[Lambda<br/>weekly digest + reminders]
    EVB[EventBridge<br/>cron 14:00 UTC daily]
    SES[SES — transactional email]
  end

  CW[CloudWatch Logs]
  ECR[(ECR — container images)]
  GHA[GitHub Actions CI/CD]

  UI -->|HTTPS| NGINX --> API
  API <--> PG
  API <--> RDS_CACHE
  API <--> S3
  API <-->|chat completions + SSE| ENG
  API -->|structured logs| CW
  API --> SES
  EVB --> LMB --> PG
  LMB --> SES
  GHA -->|push images| ECR -->|pull| Edge
```

The frontend talks to the API through nginx on the EC2 host. The API caches
AI engine responses and rate-limit counters in Redis, persists every domain
object in PostgreSQL, stores binary files in S3, and writes structured JSON
logs that ship to CloudWatch. A scheduled Lambda handles weekly digests and
due reminders out-of-band.

---

## Getting started (local with Docker)

You'll need Docker Desktop and a free AI engine API key.

```bash
# 1. Clone
git clone https://github.com/hemangparmar/hiretrack.git
cd hiretrack

# 2. Configure environment
cp .env.example .env
#    open .env and set at least AI_ENGINE_API_KEY

# 3. Start the stack — backend, frontend, Postgres, Redis
docker compose up --build
```

Then open <http://localhost:5173>. The backend listens on <http://localhost:4000>.

Database migrations run automatically on boot via `ensureSchema()` (also
mounted into Postgres' `docker-entrypoint-initdb.d` for the first start).

### AI engine

The HireTrack AI engine speaks a standard chat-completions protocol. Before
the AI features will work locally, three env vars must be set in `.env`:

- `AI_ENGINE_API_KEY` — your secret key
- `AI_ENGINE_BASE_URL` — the chat-completions base URL
- `AI_ENGINE_MODEL` — the model identifier

Any backend speaking the same wire contract drops in; the integration lives
entirely in [`backend/src/services/ai.service.ts`](backend/src/services/ai.service.ts).
Without these values the API still boots — only the AI routes return an
upstream error.

### Useful scripts

```bash
docker compose logs -f backend           # tail backend logs
docker compose exec backend npm run migrate
docker compose exec postgres psql -U hiretrack
docker compose down -v                   # full reset including volumes
```

---

## Production deployment

The production stack is two containers (`hiretrack-backend`, `hiretrack-frontend`)
managed on EC2 by a systemd unit and rolled forward by `deploy.sh` on every
green push to `main`.

### One-time host preparation

```bash
# 1. Install Docker, AWS CLI v2, and the CloudWatch Agent on the EC2 instance.

# 2. Lay out the deployment directories.
sudo mkdir -p /opt/hiretrack /etc/hiretrack
sudo cp docker/docker-compose.prod.yml /opt/hiretrack/docker-compose.yml
sudo cp infrastructure/deploy.sh        /opt/hiretrack/deploy.sh
sudo cp infrastructure/.env.production.example /etc/hiretrack/.env.production
sudo chmod 600 /etc/hiretrack/.env.production

# 3. Register the service.
sudo cp infrastructure/hiretrack.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable hiretrack

# 4. (Optional) Ship logs to CloudWatch.
sudo cp infrastructure/cloudwatch_config.json /opt/aws/amazon-cloudwatch-agent/etc/
sudo /opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl \
  -a fetch-config -m ec2 -c file:/opt/aws/amazon-cloudwatch-agent/etc/cloudwatch_config.json -s

# 5. Provision the S3 bucket once.
S3_BUCKET=hiretrack-uploads AWS_REGION=us-east-1 bash infrastructure/s3_setup.sh

# 6. Build and register the Lambda (see infrastructure/lambda/README.md).
```

### Continuous integration

`.github/workflows/ci.yml` runs on every push and PR to `main`. It lints
and builds both the backend and frontend in parallel — a green checkmark
means the codebase compiles cleanly and passes ESLint in both packages.

```
push → checkout → setup-node 20 → npm ci → npm run lint → npm run build
```

### Continuous delivery (when you want it)

The deploy half of the pipeline is intentionally not wired in this repo,
so it stays portable and free of AWS dependencies. When you're ready to
ship, the runbook lives above (provision EC2 / RDS / ECR, copy
`infrastructure/deploy.sh` to the host, and add a workflow job that
builds + pushes images to ECR, then SSHes to EC2 to run `deploy.sh`).
The secrets you'd need are:

| Secret | Purpose |
| --- | --- |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | ECR push + AWS API access |
| `EC2_HOST` | DNS name or IP of the production host |
| `EC2_USER` | SSH username (typically `ec2-user` or `ubuntu`) |
| `EC2_SSH_KEY` | Private key authorized on the host |
| `PROD_API_URL` | Public base URL baked into the frontend build |

---

## Environment variables

| Variable | Used by | Description |
| --- | --- | --- |
| `NODE_ENV` | both | `development` or `production` |
| `PORT` | backend | API listen port (default `4000`) |
| `APP_URL` | backend, lambda | Public frontend URL — used in emails |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | backend | Long random strings, rotated per environment |
| `JWT_ACCESS_TTL` / `JWT_REFRESH_TTL` | backend | Token lifetimes (default `15m` / `30d`) |
| `BCRYPT_ROUNDS` | backend | Password hashing cost (default `12`) |
| `DATABASE_URL` | backend, lambda | Postgres connection string |
| `REDIS_URL` | backend | Redis connection string |
| `AI_ENGINE_API_KEY` | backend | Key used by the HireTrack AI engine |
| `AI_ENGINE_BASE_URL` | backend | Chat-completions base URL the AI engine reaches |
| `AI_ENGINE_MODEL` | backend | Model identifier the AI engine uses |
| `AWS_REGION` | backend, lambda | AWS region for all services |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | backend, lambda | Optional if running on EC2 with an instance role |
| `S3_BUCKET` | backend | Upload bucket name |
| `SES_FROM_EMAIL` | backend, lambda | Verified sender identity |
| `CLOUDWATCH_LOG_GROUP` | backend | Log group for production logs |
| `VITE_API_URL` | frontend | Public API base URL baked at build time |

A full template lives in [`.env.example`](.env.example); the production
counterpart with comments is at
[`infrastructure/.env.production.example`](infrastructure/.env.production.example).

---

## Project layout

```
/hiretrack
├─ backend/                     # Express + TypeScript API
│  └─ src/
│     ├─ routes/                # auth · user · applications · ai · dashboard · documents · reminders
│     ├─ controllers/           # request handlers (Zod-validated)
│     ├─ services/              # ai · s3 · ses · redis · logger
│     ├─ middleware/            # auth · error · rateLimit · upload
│     ├─ db/                    # pool, migrations, ensureSchema
│     └─ prompts/               # markdown system prompts per AI feature
├─ frontend/                    # React + TypeScript SPA
│  └─ src/
│     ├─ components/
│     │  ├─ ui/                 # Button · Card · Modal · Drawer · Skeleton · Avatar · Badge · ProgressBar · Tooltip · EmptyState · AnimatedNumber
│     │  ├─ kanban/             # KanbanBoard · KanbanColumn · ApplicationCard · ApplicationDrawer · ApplicationFormModal
│     │  ├─ ai/                 # MatchPanel · CoverLetterEditor · InterviewPrep
│     │  ├─ dashboard/          # StatCard · Charts · ActivityFeed
│     │  └─ layout/             # AppShell · RequireAuth
│     ├─ pages/                 # Landing · Login · Register · Dashboard · Board · AITools · Documents · Settings
│     ├─ store/                 # theme · auth · toast (React Context)
│     ├─ api/                   # Typed axios clients per resource
│     ├─ lib/                   # cn helper, formatters
│     └─ types/                 # Shared TS contracts
├─ docker/                      # Dockerfiles + production compose + nginx config
├─ infrastructure/              # deploy.sh · s3_setup.sh · systemd unit · cloudwatch config · Lambda
└─ .github/workflows/           # CI/CD pipeline
```

---

## API surface

```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/refresh
POST   /api/auth/logout

GET    /api/user/profile
PUT    /api/user/profile
POST   /api/user/avatar
DELETE /api/user/account

GET    /api/applications
POST   /api/applications
GET    /api/applications/:id
PUT    /api/applications/:id
DELETE /api/applications/:id
PATCH  /api/applications/:id/status

POST   /api/ai/match              # resume + JD → match score + keywords + suggestions
POST   /api/ai/cover-letter       # → SSE stream (text/event-stream)
POST   /api/ai/interview-prep     # → 5 questions
POST   /api/ai/practice-answer
GET    /api/ai/analyses

GET    /api/dashboard/stats
GET    /api/dashboard/activity

GET    /api/documents
POST   /api/documents/upload
DELETE /api/documents/:id
GET    /api/documents/:id/download

GET    /api/reminders
POST   /api/reminders
PUT    /api/reminders/:id
DELETE /api/reminders/:id
```

All authenticated routes accept `Authorization: Bearer <accessToken>`. Stale
access tokens are auto-refreshed by the frontend axios interceptor using the
refresh token.

---

## License

MIT — © 2026 Hemang Parmar. See [LICENSE](LICENSE).
