# Multi-Asset Tokenization Platform

A full-stack AI-powered platform for exploring tokenized real-world assets (RWA). Users walk through an immersive 3D world, click on assets, and talk to them directly —> powered by a RAG (Retrieval-Augmented Generation) AI backend that grounds every answer in live structured data.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│  Experience Layer  (React 19 + Three.js / R3F)          │
│  3D world · holographic hotspots · in-world chat panel  │
└────────────────────────┬────────────────────────────────┘
                         │ /api/*
┌────────────────────────▼────────────────────────────────┐
│  Asset Intelligence API  (Node.js + Express)            │
│  GET /api/assets · GET /api/assets/:id/twin             │
│  POST /api/chat  ← RAG engine                           │
└──────────┬──────────────────────────┬───────────────────┘
           │                          │
    ┌──────▼──────┐           ┌───────▼───────────┐
    │  Asset      │           │  AI Agent Layer   │
    │  Registry   │           │                   │
    │  (SQLite)   │──────────▶│  1. Retrieve      │
    │             │           │  2. Build context │
    │  assets     │           │  3. Augment prompt│
    │  tokens     │           │  4. Gemini reasons│
    │  transactions│          │  5. Cite sources  │
    └─────────────┘           └───────────────────┘
```

### How the RAG Chat Works

When a user asks a question, the `/api/chat` endpoint does not just forward the message to Gemini. It runs a 5-step pipeline:

1. **RetrievalStep** — fetches the full asset record, token metadata, and recent transaction history from SQLite
2. **ContextStep** — builds a structured grounding object from the retrieved data
3. **AugmentStep** — injects the context into Gemini's system instruction
4. **ReasoningStep** — Gemini reasons strictly over the provided data (cannot invent values)
5. **ResponseStep** — returns the reply with source citations and an agent trace

Every response includes:
```json
{
  "reply": "Based on the asset registry, the Gold Mine has 1000 tokens at $4,200 each...",
  "sources": ["asset_registry", "token_ledger", "transaction_ledger"],
  "agentTrace": "RetrievalAgent → fetched asset #1 → ContextBuilder → Gemini 2.5 Flash → synthesized",
  "grounded": true
}
```

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, Vite 8, Three.js (R3F + Drei) |
| Backend | Node.js 20, Express 5 |
| Database | SQLite (better-sqlite3) |
| AI | Google Gemini 2.5 Flash (free tier) |
| Deployment | Vercel (frontend) + Railway (backend) |

---

## Getting Started

### Prerequisites
- Node.js 20+
- A free [Gemini API key](https://aistudio.google.com/apikey)

### Setup

```bash
# 1. Clone and install
git clone <repo-url>
cd multi-asset-app
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY

# 3. Run full stack (API + frontend together)
npm run dev:all
```

Open `http://localhost:5173` — the 3D world loads, assets are served from the live API, and every chat message goes through the RAG pipeline.

### Individual commands

```bash
npm run dev:server   # API server only  → http://localhost:3001
npm run dev          # Vite frontend only → http://localhost:5173
npm run seed         # Re-seed the database
npm run build        # Production build
```

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Server status |
| `GET` | `/api/assets` | All assets from registry |
| `GET` | `/api/assets/:id` | Single asset detail |
| `GET` | `/api/assets/:id/twin` | Digital twin (asset + token + activity) |
| `POST` | `/api/chat` | RAG chat — grounded Gemini response |

### POST /api/chat

```json
// Request
{
  "assetId": 1,
  "message": "What is the token price?",
  "history": []
}

// Response
{
  "reply": "Each of my 1,000 tokens is priced at $4,200...",
  "sources": ["asset_registry", "token_ledger", "transaction_ledger"],
  "agentTrace": "RetrievalAgent → ContextBuilder → Gemini 2.5 Flash",
  "grounded": true,
  "retrievedAt": "2025-03-30T18:00:00.000Z"
}
```

---

## Project Structure

```
multi-asset-app/
├── src/                        # Frontend (React + Three.js)
│   ├── App.jsx                 # Fetches assets from /api/assets
│   ├── assets-data.js          # Static fallback (offline mode)
│   └── components/
│       ├── Scene3D.jsx         # 3D world, hotspots, camera rig
│       └── GenieChat.jsx       # AI chat → /api/chat (RAG)
│
├── server/                     # Backend (Node.js + Express)
│   ├── index.js                # Server entry, auto-seeds on boot
│   ├── db.js                   # SQLite schema + connection
│   ├── seed.js                 # Asset + token data seeder
│   └── routes/
│       ├── assets.js           # Asset registry endpoints
│       └── chat.js             # RAG chat pipeline
│
├── public/                     # Static 3D assets and images
├── .env.example                # Environment variable template
├── vite.config.js              # Vite + /api proxy config
└── package.json                # Scripts: dev:all, dev:server, seed
```

---

## Deployment (Free)

### Frontend → Vercel
```bash
npm run build
# Deploy the dist/ folder to Vercel
```

### Backend → Railway
1. Connect your GitHub repo to [Railway](https://railway.app)
2. Set the start command: `node server/index.js`
3. Add environment variable: `GEMINI_API_KEY=your_key`
4. Railway auto-deploys on every push to `main`

---

*Built as a showcase of AI systems architecture — RAG pipelines, digital twin concepts, and RWA tokenization.*
