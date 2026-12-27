# SkillMatch - Resume Analyzer & Skill Gap Detector

SkillMatch helps freshers answer three questions before they apply for a job:

1. **Is my resume ATS friendly?** Clear checks with a fix for each problem.
2. **Am I a good candidate for this job?** A verdict, a score out of 10, and the skills you have and miss.
3. **How do I improve it?** AI edits shown on the exact line they change, and a LaTeX resume builder.

---

## Features

**For users**

* Upload a PDF, DOCX or TXT resume (up to 5 MB), or paste the text. Progress is shown live.
* ATS score with up to 13 checks: readable text, contact details, section headings, length, layout, keywords and more.
* Fit verdict for a job description. Projects count when you have no work experience yet.
* AI edits you accept or reject one by one. The AI is told not to invent facts and leaves placeholders such as `[X%]`.
* LaTeX resume builder: three templates, live PDF preview, autosave, PDF and `.tex` download, as many resumes as you want.
* Turn an analyzed resume into a builder resume, or score a builder resume against a job.
* 5 free analyses a day without an account. Guest results are deleted after 7 days.

**For admins**

* Overview, user list, and an activity log of what users do.
* Disable or delete users, or make them admins.
* Save a shared Groq key and choose which users may use it (20 calls a day each by default).
* Edit job roles and the skills the analyzer looks for.
* Flower dashboard for the background jobs.

---

## Tech stack

| Part | Built with |
| --- | --- |
| Frontend | React, TypeScript, Tailwind CSS, Zustand, PDF.js |
| Backend | FastAPI, SQLAlchemy, Alembic, uv |
| Background jobs | Celery, RabbitMQ, Flower |
| AI | LangChain with Groq |
| PDF | LaTeX (pdflatex) |
| Database | PostgreSQL |

### How an analysis runs

```text
Browser ── upload ──> FastAPI ── job ──> RabbitMQ ──> Celery worker ──> PostgreSQL
   ^                     ^                                 │
   └──── WebSocket ──────┴──── progress (fan-out) ─────────┘
```

The worker deletes the uploaded file when it is done. Only the extracted text is kept, so AI edits can point at its lines.
Scoring uses rules and TF-IDF, so it works without any AI key.

---

## Run it with Docker (easiest)

You need [Docker](https://docs.docker.com/get-docker/) with Compose. The first build takes a few minutes because it installs LaTeX.

```bash
git clone https://github.com/enrituraj/SkillMatch---Resume-Analyzer-Skill-Gap-Detector/
cd SkillMatch---Resume-Analyzer-Skill-Gap-Detector

cp .env.example .env
openssl rand -hex 32        # paste the result after SECRET_KEY= in .env

docker compose up -d --build
```

| What | Address | Login |
| --- | --- | --- |
| Website | http://localhost:8080 | your account |
| API docs | http://localhost:8000/docs | |
| Flower | http://localhost:5555 | `admin` / `admin` |
| RabbitMQ | http://localhost:15672 | `admin` / `admin` |
| Adminer (database) | http://localhost:8081 | server `db`, user `postgres`, password `example` |

Database migrations run by themselves on every start.

### Make yourself an admin

Sign up on the website first, then:

```bash
docker compose exec api python -m src.cli make-admin you@example.com
# or if you are running in developement 
uv run python -m src.cli make-admin you@example.com
```

Reload the website and open **Admin** in the menu.

---

## Set up AI

AI features need a Groq API key. You can create one at [console.groq.com/keys](https://console.groq.com/keys).

* **Your own key:** open **Settings** and paste it.
* **A shared key:** an admin saves it under **Admin > AI key**, then ticks **May use shared key** for each user in **Admin > Users**.

Your own key is always used first. A user with neither sees a message asking for a key.
Keys are checked with Groq, stored encrypted, and never shown again in full.

The default model is `openai/gpt-oss-120b`. Groq retires models from time to time; an admin can switch to another
[current model](https://console.groq.com/docs/models) in the admin panel.

> AI features send the resume text and job description to Groq. Everything else stays on your server.

---

## Run it for development

You need Python 3.10+, [uv](https://docs.astral.sh/uv/), Node.js 20.19+ and pdflatex. On Debian or Ubuntu:

```bash
sudo apt install texlive-latex-recommended texlive-fonts-recommended lmodern
```

**1. Database and queue**

```bash
cp .env.example .env        # in the project folder; set SECRET_KEY
docker compose up -d db rabbitmq
```

**2. Backend**

```bash
cd backend
cp .env.example .env        # set SECRET_KEY here too
uv sync
uv run alembic upgrade head
uv run uvicorn main:app --reload
```

**3. Worker** (second terminal). Without it, analyses stay on "Waiting for a free worker".

```bash
cd backend
uv run celery -A src.queue.celery_app worker --loglevel=info
```

On Windows add `--pool=solo`.

**4. Flower** (optional, third terminal)

```bash
cd backend
uv run celery -A src.queue.celery_app flower --port=5555
```

**5. Frontend** (another terminal), then open http://localhost:5173

```bash
cd client
npm install
npm run dev
```

To become an admin here: `cd backend && uv run python -m src.cli make-admin you@example.com`

### Tests

```bash
cd backend && uv run pytest     # needs no database or queue
cd client && npm run build      # type check and build
```

---

## Settings

Docker reads `.env` in the project folder. A development backend reads `backend/.env`.

| Variable | Meaning | Default |
| --- | --- | --- |
| `SECRET_KEY` | **Required**, 32+ characters. Signs logins and encrypts saved Groq keys. If you change it, everyone signs in again and re-enters their key. | none |
| `GROQ_API_KEY` | Shared key, if you prefer a file over the admin panel | empty |
| `GROQ_MODEL` | Model used until an admin picks another | `openai/gpt-oss-120b` |
| `SHARED_KEY_DAILY_LIMIT` | AI calls per user per day on the shared key | `20` |
| `GUEST_DAILY_LIMIT` | Free analyses per day without an account | `5` |
| `POSTGRES_PASSWORD`, `RABBITMQ_PASSWORD`, `FLOWER_BASIC_AUTH` | Docker only | `example`, `admin`, `admin:admin` |
| `DATABASE_URL`, `RABBITMQ_URL`, `CORS_ORIGINS`, `TEMP_DIR` | Development only, set for you in Docker | see `backend/.env.example` |

`POSTGRES_PASSWORD` and `RABBITMQ_PASSWORD` only apply the first time the containers start with empty volumes.

### Before you put it online

* Change the three passwords above.
* Put a reverse proxy with HTTPS in front of the website port (8080). Behind one, nginx sees every guest as the same
  address, so configure `real_ip` in `client/nginx.conf` or all guests share one daily limit.
* Add rate limiting for `/api/auth/signin`. The app logs failed sign-ins but does not block them.

---

## Problems?

| You see | Do this |
| --- | --- |
| `SECRET_KEY must be set` | Copy `.env.example` to `.env` and fill it in |
| "Waiting for a free worker" forever | Start the Celery worker. With Docker: `docker compose logs worker` |
| "The analysis queue is not available" | RabbitMQ is not running: `docker compose up -d rabbitmq` |
| "These characters cannot be printed in the PDF" | The templates support Latin letters only. Remove emoji and other scripts |
| "The configured Groq model is not available" | Pick a current model in **Admin > AI key** |
| `port is already allocated` | Another program uses the port. Change the left number in `docker-compose.yml` |

---

## Folder structure

```text
backend/
  main.py               API entry point and WebSocket
  alembic/              database migrations
  src/models/           database tables
  src/routes/           API endpoints (auth, analysis, resumes, admin)
  src/services/         analyzer, file extraction, LaTeX, AI
  src/queue/            Celery app and tasks
  src/cli.py            make-admin command
  tests/
client/
  src/page/             one folder per page
  src/components/       shared components
docker-compose.yml
```

## Ideas for later

* Password reset by email, which needs a mail server
* Resumes in other languages and scripts
* More templates
