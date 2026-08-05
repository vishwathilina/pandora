# Pandora Knowledge Guardian

A grounded, evidence-aware RAG assistant for Pandora field researchers, guardians, and citizens — built for the **Pandora RAG Buildertoon/Hackathon 2026**.

Navi register with an ID, name, gender, a **soul animal** (Tulkun or Skimwing), and a **role** (Researcher / Guardian / Citizen), then chat with an animated soul-animal companion that answers *only* from the Pandora knowledge corpus, always cites its sources, preserves conflicting field reports instead of hiding them, and explicitly says so when the evidence is insufficient.

## Table of contents
- [Architecture](#architecture)
- [Tech stack](#tech-stack--disclosed-components)
- [Repository layout](#repository-layout)
- [Setup](#setup)
- [Running locally](#running-locally)
- [Deviations from the original plan](#deviations-from-the-original-plan)
- [Demo questions](#demo-questions)
- [Known limitations](#known-limitations--hackathon-simplifications)

## Architecture

```mermaid
flowchart TB
    User[Navi User]
    User --> Frontend["Next.js Frontend\n(register, login, chat, floating rock map)"]
    Frontend -->|REST + SSE, JWT| API["FastAPI Backend"]

    subgraph API_internals [FastAPI]
        AuthRouter[Auth Router]
        ChatRouter[Chat Router]
        DocsRouter[Documents Router]
        RAG[RAG Service]
        LLM[Ollama Client - Gemma Chat]
        Embed[Local Embeddings - fastembed]
    end

    API --> AuthRouter
    API --> ChatRouter
    API --> DocsRouter
    ChatRouter --> RAG
    DocsRouter --> RAG
    RAG --> LLM
    RAG --> Embed

    AuthRouter --> Postgres[(Neon Postgres)]
    ChatRouter --> Postgres
    DocsRouter --> Postgres
    AuthRouter --> Redis[(Upstash Redis)]
    ChatRouter --> Redis

    RAG --> Qdrant[(Qdrant Cloud)]
    LLM --> OllamaCloud["Ollama Cloud API - Gemma (chat only)"]
```

### RAG pipeline (grounded, evidence-preserving)

```mermaid
flowchart LR
    Q[User Question] --> Embed["Embed Query\n(local fastembed model)"]
    Embed --> Dense[Dense Vector Search - Qdrant]
    Q --> Sparse[BM25 Sparse Search - in-process]
    Dense --> Fuse["Reciprocal Rank Fusion"]
    Sparse --> Fuse
    Fuse --> Filter["Optional document_id filter"]
    Filter --> Context["Build Context Block\n(text + source + page + evidence label)"]
    Context --> Prompt["Grounded Prompt\n+ persona role"]
    Prompt --> Gemma["Ollama Cloud - Gemma"]
    Gemma --> Check{"Enough evidence\nin context?"}
    Check -->|No| Fallback["Insufficient-evidence message"]
    Check -->|Yes| Answer["Answer + preserved\nconflicts/labels"]
    Answer --> Citations["Attach sources\n(doc, page, excerpt)"]
    Fallback --> Stream[Stream to Frontend via SSE]
    Citations --> Stream
```

## Tech stack / disclosed components

Per the hackathon's disclosure rule, everything below is a pre-built framework/library — no proprietary or closed-source scaffolding was used beyond what's listed:

**Backend** (`backend/`, Python/FastAPI)
- [FastAPI](https://fastapi.tiangolo.com/) + [Uvicorn](https://www.uvicorn.org/) — HTTP/ASGI server
- [SQLModel](https://sqlmodel.tiangolo.com/) + [Alembic](https://alembic.sqlalchemy.org/) + `asyncpg` — Postgres ORM/migrations
- [Qdrant Python client](https://github.com/qdrant/qdrant-client) — vector DB
- [rank-bm25](https://github.com/dorianbrown/rank_bm25) — in-process keyword/BM25 index
- [fastembed](https://github.com/qdrant/fastembed) (ONNX runtime, CPU) — local dense-vector embeddings
- [pypdf](https://pypdf.readthedocs.io/) — PDF text extraction
- [upstash-redis](https://github.com/upstash/redis-python) — REST Redis client
- `bcrypt` + `pyjwt` — password hashing and JWT auth
- `httpx` — async HTTP client to Ollama Cloud

**Frontend** (`frontend/`, TypeScript/Next.js)
- [Next.js 16](https://nextjs.org/) (App Router) + React 19
- [Tailwind CSS 4](https://tailwindcss.com/)
- [Framer Motion](https://www.framer.com/motion/) — avatar/rock-path animations
- Custom Pandora-themed fonts (`ProximaNova`, `TorukSC`) and imagery supplied for the hackathon

**Infrastructure**
- [Neon](https://neon.tech/) — serverless Postgres
- [Upstash](https://upstash.com/) — serverless Redis (REST API)
- [Qdrant Cloud](https://cloud.qdrant.io/) — managed vector database
- [Ollama Cloud (Turbo)](https://ollama.com/) — hosted Gemma chat model

## Repository layout

```
backend/
  app/
    core/        # settings/config
    models/      # SQLModel tables: User, ChatSession, ChatMessage, Document
    routers/     # auth, sessions, chat (SSE), documents
    services/    # llm (chat), embeddings (local), vector_store, bm25_index,
                 # chunking, retrieval (RRF), ingestion, rag, cache (Redis)
    schemas/     # Pydantic request/response models
  alembic/       # DB migrations
  scripts/
    ingest_corpus.py  # seeds the shared knowledge base from the corpus PDF
  requirements.txt
  .env.example

frontend/
  app/                  # /register, /login, /chat (Next.js App Router)
  components/           # SoulAnimalAvatar, ChatRockPath, MessageBubble, ...
  lib/                  # api client, auth context, useChat hook, fonts
  public/{fonts,images}/
  .env.local.example

Pandora_RAG_Knowledge_2026.pdf   # preloaded base knowledge corpus
```

## Setup

### Prerequisites
- Python 3.11+ (tested on 3.14)
- Node.js 20+
- Accounts/credentials for: Neon Postgres, Upstash Redis, Qdrant Cloud, Ollama Cloud

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env   # then fill in real credentials, see below

alembic upgrade head                                  # create tables in Neon
python scripts/ingest_corpus.py                       # seed the knowledge base

uvicorn app.main:app --reload --port 8099
```

Backend environment variables (`backend/.env`, see `backend/.env.example`):

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon Postgres, `postgresql+asyncpg://...` (pooled connection string) |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Upstash REST API credentials (login rate-limit + short-term session memory) |
| `QDRANT_URL` / `QDRANT_API_KEY` / `QDRANT_COLLECTION` | Qdrant Cloud cluster |
| `OLLAMA_BASE_URL` / `OLLAMA_API_KEY` / `OLLAMA_CHAT_MODEL` | Ollama Cloud, **chat generation only** (see [Deviations](#deviations-from-the-original-plan)) |
| `EMBEDDING_MODEL` / `EMBEDDING_DIM` | Local fastembed model for dense vectors (default `BAAI/bge-small-en-v1.5`, 384-dim) |
| `JWT_SECRET` | Any long random string |

> Tip: Upstash also exposes a `rediss://default:<token>@<host>:6379` connection string — the `<token>` there is the same value as `UPSTASH_REDIS_REST_TOKEN`, and `https://<host>` is `UPSTASH_REDIS_REST_URL`.

### Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local   # set NEXT_PUBLIC_API_BASE_URL to the backend URL
npm run dev
```

## Running locally

1. Start the backend: `uvicorn app.main:app --port 8099` (from `backend/`, venv active).
2. Start the frontend: `npm run dev` (from `frontend/`).
3. Visit `http://localhost:3000` → redirects to `/register` (or `/chat` if already logged in).
4. Register a Navi (ID, password, name, gender, soul animal, role), land on `/chat`.
5. Ask a question. The Tulkun/Skimwing avatar animates through idle → thinking → speaking while the answer streams in, with a sources panel underneath.
6. Use **+PDF** to upload additional documents into the shared knowledge base at any time while logged in.

## Deviations from the original plan

The plan called for Ollama Cloud to serve **both** chat and embeddings, and for the `gemma3:27b-cloud` chat model. Two things changed once real credentials were provisioned:

1. **`gemma3:27b-cloud` was retired** by Ollama Cloud (`HTTP 410 Gone`). Swapped to **`gemma4:31b`**, which is available on the same Ollama Cloud plan and is still part of the Gemma family. `OLLAMA_CHAT_MODEL` is a plain env var, so any model returned by `GET https://ollama.com/api/tags` for your key can be substituted with no code changes.
2. **Ollama Cloud's hosted `/api/embed` endpoint returned `401 Unauthorized`** for the provisioned API key (chat and model-listing endpoints worked fine with the same key — embeddings simply aren't included on this plan/tier). Rather than block the hackathon submission on that, dense-vector embeddings are computed **locally** via [fastembed](https://github.com/qdrant/fastembed) (`BAAI/bge-small-en-v1.5`, ONNX runtime, CPU-only, 384-dim, no external API or key required). Ollama Cloud is still used for **chat generation**, exactly as planned. This is a strict improvement in resilience: ingestion and retrieval no longer depend on a second external network call per chunk/query.

Everything else (Neon Postgres schema, Qdrant hybrid RRF retrieval, Upstash rate-limiting/session-memory, persona-aware evidence-preserving prompting, the two soul animals, the three persona roles, the floating rock-path chat history) matches the plan as specified.

## Demo questions

Try these against the preloaded `Pandora_RAG_Knowledge_2026.pdf` corpus:

1. **"Tell me about the Kelutral Canopy Rest guest house and visitor safety on Pandora."**
   → Grounded, structured answer citing capacity limits, facilities, arrival briefings, and sustainability rules, with an 8-source citation panel (`Accommodation, Travel and Visitor Safety`, pp. 35–49).
2. **"Why did the water turn turquoise at Awa Reef? Is there any disagreement between reports?"**
   → Demonstrates **conflict-preserving** evidence: surfaces three disagreeing records (a plankton-bloom field note, a pigment-workshop spill field note, and a lab note with an incomplete chain-of-custody) instead of picking one and hiding the rest.
3. **"What water quality indicators are used to assess reef health?"** / **"What are the incident command roles during an environmental emergency?"**
   → Pulls from `Water Quality Indicators`/`Reef Health` and `Incident Command Roles` sections respectively, with page-cited sources.
4. **"What is the Tree of Souls, and how do Na'vi commune with Eywa?"** *(deliberately unanswerable)*
   → The corpus is a field-survey/operations manual (flora, fauna, water safety, visitor logistics), not Na'vi mythology, so the assistant correctly returns an **"Insufficient evidence in the knowledge base"** banner instead of hallucinating an answer.

Answers change tone based on the registered **role**: Researcher responses lean technical/precise, Guardian responses lead with action-first steps, Citizen responses stay in plain language.

## Known limitations / hackathon simplifications

- JWT is stored client-side (not an httpOnly cookie) for simplicity in this split-origin dev setup — documented trade-off, not production-hardened auth.
- The BM25 keyword index is rebuilt in-process on ingestion/startup and lives in memory; it isn't persisted or sharded, which is fine for the corpus sizes in scope here.
- fastembed downloads its ONNX model weights from Hugging Face on first use and caches them locally; the very first embedding call after a cold start takes longer than subsequent ones.
- Neon's serverless Postgres can have a few seconds of cold-start latency on the first query after idling — visible as a brief delay on the very first register/login of a session.
