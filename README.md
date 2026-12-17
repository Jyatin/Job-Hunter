# JobHunter

**An AI-powered international job discovery, semantic resume matching, and assisted-application workspace.**

JobHunter aggregates live job listings across regional and remote job boards, indexes your resume and GitHub projects into a local vector store for semantic match scoring, provides a local LangGraph + Ollama career advisor, and assists with application form filling via Playwright and a browser bookmarklet while keeping you in full control of final submission.

![React](https://img.shields.io/badge/React-19-141510?style=flat-square&logo=react)
![Vite](https://img.shields.io/badge/Vite-8-141510?style=flat-square&logo=vite)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-141510?style=flat-square&logo=tailwindcss)
![FastAPI](https://img.shields.io/badge/FastAPI-0.137-141510?style=flat-square&logo=fastapi)
![LangGraph](https://img.shields.io/badge/LangGraph-1.2-141510?style=flat-square)
![ChromaDB](https://img.shields.io/badge/ChromaDB-1.5-141510?style=flat-square)
![Playwright](https://img.shields.io/badge/Playwright-1.65-141510?style=flat-square)

---

## Table of Contents

- [Overview](#overview)
- [Core Features](#core-features)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [Assisted-Apply Workflow](#assisted-apply-workflow)
- [Testing](#testing)
- [Security and Privacy](#security-and-privacy)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)
- [Author](#author)

---

## Overview

Job searching typically fragments across multiple job boards, spreadsheets, AI chat tabs, and repetitive employer forms. JobHunter consolidates the workflow into a single local-first workspace:

- **Live Multi-Provider Search**: Queries regional and remote job APIs simultaneously and normalizes listings into a consistent schema.
- **Local Semantic Matching**: Indexes your uploaded PDF resume and GitHub repositories in ChromaDB using SentenceTransformers so job results are ranked by actual skill and project overlap.
- **Local LLM Workflows**: Uses LangGraph and Ollama (via LiteLLM) for resume extraction, match/gap analysis, cover letter drafting, and career Q&A.
- **Human-in-the-Loop Application Assistance**: Helps prepare, autofill, and track applications without attempting to bypass logins, screening questions, or CAPTCHAs.

---

## Core Features

### 1. Job Discovery
- Aggregates live postings from **Adzuna Global** (supporting India, US, UK, Germany, Canada, Australia, France, Netherlands), **Remotive**, **Himalayas**, **Jobicy**, **Arbeitnow**, and **France Travail** (when configured).
- Dynamic country and city selection (defaulting to India `IN` with major tech hubs such as Bengaluru, Mumbai, Delhi NCR, Hyderabad, Pune, and Chennai).
- Filters by workplace mode (`All`, `Remote`, `Hybrid`, `On-site`), contract type, and experience level.
- Displays normalized job details, salary ranges, source provider tags, and direct official application URLs.

### 2. AI Resume Analyzer
- Drag-and-drop or file-picker PDF upload (`POST /cv/import`) parsed with `pypdf`.
- Extracts structured `CVProfile` data (candidate identity, contact info, LinkedIn/GitHub/Portfolio URLs, target role, technical skills, soft skills, languages, experiences, education, and projects) via LiteLLM + Ollama with a deterministic regex/keyword fallback if the local LLM times out.
- Persists the profile to SQLite (`cv_database.db`), saves `latest_resume.pdf` for assisted-apply attachment, and indexes CV sections into ChromaDB.

### 3. AI Career Assistance
- **AI Career Advisor (`POST /chat`)**: Conversational career assistant powered by LangGraph and Ollama, rendering structured Markdown responses and preserving multi-turn conversation history.
- **Match & Gap Analysis (`POST /jobs/analyze`)**: Retrieves top matching CV chunks from ChromaDB and generates a 3-part assessment (*Strengths*, *Gaps / Areas to Develop*, *Recommendations*).
- **Cover Letter Generation (`POST /cover/generate`)**: Multi-agent LangGraph workflow (`cover_graph`) that drafts a tailored cover letter from your stored CV, indexed GitHub matches, and job summary.

### 4. Job Matching & GitHub Indexing
- Embeds CV sections (`cv_index`) and GitHub repository READMEs (`github_projects`) using `paraphrase-multilingual-MiniLM-L12-v2` in ChromaDB.
- `POST /jobs/score` ranks offers by combining semantic cosine similarity, role-title alignment, normalized skill-alias matching (e.g., `react.js` ↔ `react`), and indexed GitHub project matches (`github_matches`).

### 5. Application Tracker & Saved Jobs
- Bookmark roles in **Saved Jobs** and track submissions across pipeline stages (`Saved`, `Applied`, `Interview`, `Offer`, `Rejected`) in **Application Tracker**.
- Persisted locally in browser `localStorage` with live sidebar badge counts and one-click JSON export in **Settings**.

### 6. Playwright Assisted-Apply & Browser Autofill
- **Playwright Assisted-Apply (`POST /jobs/auto-apply`)**: Launches a visible Chrome/Edge browser window to the job's `apply_url`, attaches listeners across redirects and newly opened tabs, matches `<input>`, `<textarea>`, and `<label>` metadata against your `CVProfile`, fills standard fields (name, email, phone, LinkedIn, GitHub, portfolio, cover letter), and attaches `latest_resume.pdf` on file inputs.
- **Browser Tab & Bookmarklet Fallback**: In **Find Jobs**, clicking **Apply & Copy Profile** opens the official apply URL in your active browser, copies your profile packet to the clipboard, and provides a draggable **JobHunter Autofill** bookmarklet that fetches `http://localhost:8000/cv/latest` to fill forms directly inside your existing browser session.
- **Human Control**: You remain responsible for logging into external portals, answering custom screening questions, solving any CAPTCHAs, and clicking the final **Submit** button.

### 7. Additional Workspace Capabilities
- **Light / Dark Theme Toggle**: Switch between Dark (`#0A0A0A`) and Warm Stone Light (`#F1F2EE`) workspace modes from the header.
- **Persisted Job Preferences**: Save default country, cities, target job titles, and workplace preferences via `GET/POST /jobs/preferences`.
- **Provider Health Diagnostics**: Live connectivity status modal and **Settings** panel via `GET /jobs/providers/status`.

---

## Architecture

```mermaid
flowchart LR
    UI["React 19 + Vite Frontend<br/>(Landing, Overview, Find Jobs, Assistant, Tracker)"]
    API["FastAPI Backend<br/>(Routers: /jobs, /cv, /chat, /cover, /github)"]
    PROVIDERS["Live Job Providers<br/>(Adzuna, Remotive, Himalayas, Jobicy, Arbeitnow, France Travail)"]
    AI["LangGraph + LiteLLM + Ollama<br/>(Chat, CV Parsing, Match Analysis, Cover Letters)"]
    STORE["SQLite + ChromaDB<br/>(CVProfile, Preferences, Vector Embeddings)"]
    PW["Playwright Runner<br/>(Visible Chrome/Edge Autofill)"]

    UI -->|"Vite Proxy / HTTP JSON"| API
    API --> PROVIDERS
    API --> AI
    API --> STORE
    API -->|"POST /jobs/auto-apply"| PW
```

### Key Modules
- **Frontend (`frontend/src/`)**: `App.jsx` manages landing-to-workspace routing and theme state; `components/layout/` (`AppShell.jsx`, `Sidebar.jsx`, `Header.jsx`) provides the persistent navigation frame; `components/pages/` implements the 8 workspace views plus `LandingPage.jsx`.
- **Backend (`backend/`)**: `main.py` initializes SQLite, CORS, and routers (`routers/job_offers.py`, `routers/cv.py`, `routers/cover.py`, `routers/github.py`); `providers/registry.py` aggregates normalized job feeds; `utils/rag.py` handles SentenceTransformers + ChromaDB indexing and scoring; `utils/auto_apply.py` manages Playwright form autofill; `graphs/` defines LangGraph state machines.

---

## Technology Stack

| Category | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Tailwind CSS 4 (`@tailwindcss/typography`), Lucide React, React Markdown, Leaflet / React-Leaflet |
| **Backend** | Python 3.12+, FastAPI, Uvicorn, Pydantic, HTTPX, `python-dotenv`, `python-multipart` |
| **AI & LLM** | LangGraph, `langgraph-checkpoint-sqlite`, LiteLLM, Ollama (local models), SentenceTransformers (`paraphrase-multilingual-MiniLM-L12-v2`), DeepEval, Weave / W&B |
| **Database & Vector Store** | SQLite (`cv_database.db`), ChromaDB (`chroma_db/`) |
| **Browser Automation** | Playwright (Python sync API) |
| **Document Parsing** | `pypdf` |
| **External APIs** | Adzuna API, Remotive API, Himalayas API, Jobicy API, Arbeitnow API, France Travail OAuth2 API, GitHub GraphQL/REST API |
| **Tooling & Testing** | ESLint 10, Pytest 9 |

---

## Project Structure

```text
Job-Hunter/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── main.py
│   ├── pyproject.toml
│   ├── cv_model.py
│   ├── dependencies.py
│   ├── prompts.py
│   ├── sections.py
│   ├── graphs/
│   │   ├── chat_graph.py
│   │   ├── cover_graph.py
│   │   ├── cv_graph.py
│   │   └── state.py
│   ├── providers/
│   │   ├── adzuna_provider.py
│   │   ├── arbeitnow_provider.py
│   │   ├── base.py
│   │   ├── demo_provider.py
│   │   ├── france_travail_provider.py
│   │   ├── himalayas_provider.py
│   │   ├── jobicy_provider.py
│   │   ├── registry.py
│   │   └── remotive_provider.py
│   ├── routers/
│   │   ├── cover.py
│   │   ├── cv.py
│   │   ├── github.py
│   │   └── job_offers.py
│   ├── tests/
│   │   ├── conftest.py
│   │   ├── test_database.py
│   │   ├── test_job_offers.py
│   │   └── test_rag.py
│   └── utils/
│       ├── auto_apply.py
│       ├── database.py
│       ├── france_travail.py
│       ├── github.py
│       ├── locations.py
│       ├── query_builder.py
│       └── rag.py
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── public/
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        └── components/
            ├── layout/
            │   ├── AppShell.jsx
            │   ├── Header.jsx
            │   └── Sidebar.jsx
            ├── pages/
            │   ├── ApplicationsPage.jsx
            │   ├── AssistantPage.jsx
            │   ├── FindJobsPage.jsx
            │   ├── LandingPage.jsx
            │   ├── OverviewPage.jsx
            │   ├── PreferencesPage.jsx
            │   ├── ResumeAnalyzerPage.jsx
            │   ├── SavedJobsPage.jsx
            │   └── SettingsPage.jsx
            └── ui/
                ├── Badge.jsx
                ├── Button.jsx
                ├── CrowdPortraits.jsx
                ├── EmptyState.jsx
                ├── HilosDoodles.jsx
                ├── Input.jsx
                └── Modal.jsx
```

---

## Getting Started

### Prerequisites
- **Node.js** (18+ recommended) and `npm`
- **Python** `>=3.12,<3.14`
- **Ollama** installed and running locally (`ollama serve`) with models such as `llama3.2:latest` and `qwen2.5:7b`
- **Google Chrome** or **Microsoft Edge** (used by Playwright Assisted-Apply)

### 1. Clone the Repository
```bash
git clone https://github.com/Jyatin/Job-Hunter.git
cd Job-Hunter
```

### 2. Backend Setup
```bash
cd backend
python -m venv .venv

# Windows PowerShell
.\.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install fastapi uvicorn litellm langgraph python-dotenv weave wandb langgraph-checkpoint-sqlite httpx sentence-transformers chromadb pypdf python-multipart pytest deepeval huggingface-hub playwright
playwright install chromium
```

Configure environment variables:
```bash
cp .env.example .env
# Edit backend/.env with your API credentials (see Environment Variables below)
```

Start the FastAPI backend:
```bash
uvicorn main:app --host 0.0.0.0 --port 8000
```

### 3. Frontend Setup
Open a second terminal from the repository root:
```bash
cd frontend
npm install
npm run dev -- --host 0.0.0.0 --port 5173
```

Open **`http://localhost:5173/`** in your browser. Vite proxies `/cv`, `/jobs`, `/chat`, `/cover`, `/github`, and `/health` requests to `http://localhost:8000`.

---

## Environment Variables

Template available in [`backend/.env.example`](backend/.env.example).

| Variable | Purpose | Required |
| :--- | :--- | :--- |
| `ADZUNA_APP_ID` (or `APP_ID`) | Adzuna developer Application ID for live India/global city job searches | Optional (recommended for local city jobs) |
| `ADZUNA_APP_KEY` (or `APP_KEY`) | Adzuna developer Application Key | Optional (recommended for local city jobs) |
| `CLIENT_ID` | France Travail OAuth2 Client ID for French job listings | Optional |
| `CLIENT_SECRET` | France Travail OAuth2 Client Secret | Optional |
| `GITHUB_TOKEN` | GitHub Personal Access Token for `/github/index` pinned repo & README fetching | Optional |
| `HF_TOKEN` | Hugging Face token for higher download rate limits & `deepeval` tests | Optional |
| `WANDB_API_KEY` | Weights & Biases / Weave API key for LLM tracing | Optional |

> **Note:** **Remotive**, **Himalayas**, **Jobicy**, and **Arbeitnow** work out of the box without any API keys.

---

## API Documentation

| Method | Endpoint | Purpose | Request / Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Health check | Returns `{"status": "ok"}` |
| `POST` | `/chat` | AI Career Advisor chat | `{"message": str, "history": list[dict]}` |
| `GET` | `/cv/latest` | Retrieve latest stored `CVProfile` | Returns `{"cv": dict \| null}` |
| `POST` | `/cv/import` | Upload & parse PDF resume | `multipart/form-data` (`file`); saves `latest_resume.pdf` and indexes ChromaDB |
| `POST` | `/cv/chat` | Stateful conversational CV builder | `{"message": str, "thread_id": str \| null}` |
| `GET` | `/jobs/locations/countries` | Supported countries list | Returns `{"countries": [...], "default_country": "IN"}` |
| `GET` | `/jobs/locations/cities` | Cities for selected country | Query param: `country=IN` |
| `GET` | `/jobs/providers/status` | Live health of all job providers | Returns `{"providers": [{name, status, message, requires_credentials}]}` |
| `GET` / `POST` | `/jobs/preferences` | Read or persist user job preferences | `preferred_country`, `preferred_cities`, `preferred_job_titles`, `employment_type`, `workplace_preference` |
| `POST` / `GET` | `/jobs/search` | Search live job providers | `keywords`, `country`, `city`, `workplace_type`, `type_contrat`, `experience`, `max_results` |
| `POST` | `/jobs/score` | Semantic CV + GitHub scoring | `{"offers": list[dict]}` |
| `GET` | `/jobs/{offer_id}/enrich` | LLM summary & matched/missing skills | Optional headers: `X-Llm-Model`, `X-Llm-Api-Key` |
| `POST` | `/jobs/analyze` | RAG match analysis against CV | `{"offer_id": str}` |
| `POST` | `/jobs/auto-apply` | Launch Playwright Assisted-Apply | `{"apply_url": str, "cover_letter": str}` |
| `POST` | `/cover/generate` | Generate tailored cover letter | `{"intitule": str, "summary": list[str]}` |
| `POST` | `/github/index` | Index pinned GitHub repos & READMEs | `{"username": str}` |
| `GET` | `/github/repos` | List indexed GitHub repos | Returns `{"repos": list[str]}` |

---

## Assisted-Apply Workflow

```mermaid
sequenceDiagram
    actor User
    participant UI as JobHunter Frontend
    participant API as FastAPI Backend
    participant PW as Playwright Browser
    participant Form as Employer Portal

    User->>UI: Click "Auto-Fill & Apply" or "Apply & Copy Profile"
    UI->>API: POST /jobs/auto-apply { apply_url, cover_letter }
    API->>PW: Launch visible Chrome/Edge with CVProfile & latest_resume.pdf
    PW->>Form: Navigate to apply_url (tracks redirects & new tabs)
    PW->>Form: Autofill matching inputs, textareas, and file upload
    User->>Form: Complete login, screening questions & CAPTCHA
    User->>Form: Review details and click Submit manually
```

### Limitations & Browser Requirements
- **Headed Desktop Requirement**: Playwright Assisted-Apply spawns a visible Chrome/Edge window (`headless=False`), so the backend must run in an interactive desktop session to display the window on your screen.
- **No Unattended Background Submission**: External ATS platforms (Workday, Greenhouse, Lever, LinkedIn, Naukri) require per-site authentication, custom screening answers, and CAPTCHA verification. JobHunter never attempts to bypass authentication or CAPTCHAs; final review and submission are always performed by the user.

---

## Retrieval, Ranking, Agent & Evaluation

### Hybrid Retrieval & Explainable Ranking (`backend/utils/rag.py`)
- **Hybrid Search**: Combines exact technical-term **Okapi BM25** (`tokenize_tech` preserving `C++`, `Node.js`, `PostgreSQL`, `CI/CD`, `JWT`) with **dense/cosine retrieval** via **Reciprocal Rank Fusion (RRF)**.
- **Explainable `score_offers()`**: Scores each job using configurable weights (`semantic=0.35`, `lexical_bm25=0.25`, `rrf=0.15`, `skill_overlap=0.15`, `role_alignment=0.07`, `preference_match=0.03`, plus `0.20` GitHub boost when indexed) and returns `score_breakdown`, `matched_skills`, and `missing_skills`.
- **Local vs. Cloud Trade-Off**: Locally, `SentenceTransformer("paraphrase-multilingual-MiniLM-L12-v2")` + ChromaDB run 384-dim neural embeddings. In 512 MB cloud containers (`LIGHTWEIGHT_RAG=1`), JobHunter switches to L2-normalized token-frequency cosine similarity + BM25 RRF (`<160 MB` RAM) to avoid OOM, trading off cross-lingual neural synonyms for exact-term speed.
- **Render Docker Build & Memory Optimization**: Switching the cloud Dockerfile (`f627e45`) from the full ML dependency tree (`788a28d`, `~14 min` build, failed >512 MB OOM) to `requirements.render.txt` + `LIGHTWEIGHT_RAG=1` cut Render deploy times to `1–2 min` while staying within the 512 MB free-tier memory limit.

### Tool-Using LangGraph Career Agent (`backend/graphs/chat_graph.py`)
- Multi-step `StateGraph` (`START -> agent -> tools -> agent -> END`, capped at `MAX_TOOL_STEPS = 3`) with `SqliteSaver` (`checkpoints.db`) persistent thread memory.
- Conditionally invokes 5 registered tools: `retrieve_cv`, `search_jobs`, `analyze_job_fit`, `get_github_repos`, and `generate_cover_letter`, while grounding responses in top-3 retrieved CV chunks.

### Offline Ranking & RAG Evaluation (`backend/eval/`)
Run the 50-pair offline ranking benchmark (`eval/benchmark_ranking.py`, `eval/ranking_dataset.json`):
```bash
cd backend
.\.venv\Scripts\python.exe eval\benchmark_ranking.py
```
Recorded `sentence_transformers_MiniLM` results (`eval/ranking_report.json`, 10 synthetic profiles × 5 graded jobs, including paraphrase & exact-stack cases):
- **Keyword Baseline**: `NDCG@5 = 0.9682` | `MRR = 1.0000` | `P@5 = 0.4000` | `R@5 = 1.0000`
- **Dense/Cosine Only (`MiniLM`)**: `NDCG@5 = 0.9909` | `MRR = 1.0000` | `P@5 = 0.4000` | `R@5 = 1.0000`
- **Hybrid BM25 + RRF**: `NDCG@5 = 0.9972` | `MRR = 1.0000` | `P@5 = 0.4000` | `R@5 = 1.0000`
- **10-Fold LOOCV Learning-to-Rank (`eval/train_ltr.py`, `eval/ltr_report.json`)**: `NDCG@5 = 0.9815` | `MRR = 1.0000` | `P@5 = 0.4000` | `R@5 = 1.0000` (learned weights persisted in `eval/ltr_weights.json`)

### Durable Persistence (`DATABASE_URL`)
- Supports **PostgreSQL** (`DATABASE_URL=postgresql://...` via `psycopg[binary]`, e.g. Neon or Supabase) for durable multi-session storage across cloud restarts, falling back automatically to local SQLite (`cv_database.db`) when `DATABASE_URL` is unset.

Run the 10-question DeepEval RAG suite (answerable, multi-section, and unanswerable refusal traps):
```bash
cd backend
.\.venv\Scripts\python.exe eval\run_deepeval.py
```
*(Requires a running local Ollama instance or `GROQ_API_KEY` / `GEMINI_API_KEY` / `OPENAI_API_KEY` in `backend/.env`.)*

---

## Testing

### Frontend Production Build & Lint
```bash
npm --prefix frontend run lint
npm --prefix frontend run build
```

### Backend Test Suite
```bash
cd backend
.\.venv\Scripts\pytest.exe -m "not deepeval"
```

- `tests/test_database.py`: SQLite `CVProfile` and preferences persistence tests.
- `tests/test_job_offers.py`: Job endpoints, LLM header forwarding, and mocked enrichment/analysis tests.
- `tests/test_rag.py`: CV chunking and mocked ChromaDB retrieval tests.
- `tests/test_agent_and_cover.py`: Cloud cover-letter LLM routing, CV RAG grounding, and tool-calling loop tests.
- `tests/test_hybrid_and_providers.py`: `tokenize_tech`, BM25/RRF fusion, explainable `score_offers`, concurrent provider deduplication/TTL cache, and PDF validation tests.
- Tests marked `@pytest.mark.deepeval` are deselected by default (`-m "not deepeval"`) because they require live LLM inference.

---

## Security and Privacy

- **Secrets Management**: API keys and tokens live exclusively in `backend/.env`, which is excluded via `.gitignore`. Only placeholder templates are committed in `backend/.env.example`.
- **Local-First Storage**: Resumes (`cv_database.db`, `latest_resume.pdf`), vector embeddings (`chroma_db/`), saved jobs, and application records (`localStorage`) stay on your machine.
- **Access Control & Anti-Bot Boundaries**: Assisted-Apply runs in a standard visible browser session and stops at logins, custom questions, and CAPTCHAs for manual user completion.

---

## Roadmap

### Implemented
- Multi-provider live job aggregation (Adzuna, Remotive, Himalayas, Jobicy, Arbeitnow, France Travail)
- PDF resume extraction with local LLM + deterministic fallback
- ChromaDB semantic scoring across CV sections and GitHub/OSS projects
- LangGraph + Ollama career assistant, match analysis, and cover letter generator
- Saved jobs, application pipeline tracker, light/dark workspace toggle, and Playwright + bookmarklet assisted-apply

### Planned / Future Work
- ATS-specific form adapters (Greenhouse, Lever, Ashby) for higher autofill coverage
- Interactive custom screening-question drafting from CV & project context
- Application pipeline analytics and follow-up reminders
- Configurable model selector UI for Ollama and hosted LLM providers

---

## Contributing

Contributions are welcome:

1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Keep changes focused and ensure existing tests and frontend build pass.
3. Never commit `.env` files, API keys, local databases, or personal resumes.
4. Open a pull request describing your changes and verification steps.

---

## License

No license file (`LICENSE`) is currently included in this repository. All rights remain with the repository author unless a license is explicitly added.

---

## Author

**Jyatin Kumar Singh**
- GitHub: [https://github.com/Jyatin](https://github.com/Jyatin)
- LinkedIn: [https://www.linkedin.com/in/jyatinsingh/](https://www.linkedin.com/in/jyatinsingh/)
