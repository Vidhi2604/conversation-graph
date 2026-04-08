# Conversation Graph

A Next.js app that turns **Call IDs** or **User IDs** into a visual customer journey: conversation graph, QA-style scoring, insights, and recommended actions. It pulls call data from the Nurix API and uses Groq for LLM-backed features.

## Features

- **Journey view** — Interactive graph of the conversation (React Flow)
- **QA scoring** — Per-interaction quality signals
- **Query & recommendations** — Natural-language style exploration over the journey
- **Health check** — `GET /api/health` for uptime checks

## Stack

- **Next.js 14** (App Router), **React 18**, **TypeScript**
- **Tailwind CSS**
- **React Flow** — graph UI
- **Groq** (`groq-sdk`) — LLM API; key is `GROQ_API_KEY`
- **Nurix** — call/journey data

## Prerequisites

- Node.js 18+ recommended
- Nurix API access and a Groq API key

## Setup

1. Clone the repository and install dependencies:

   ```bash
   npm install
   ```

2. Copy environment template and fill in secrets:

   ```bash
   cp .env.example .env.local
   ```

   Variables (see `.env.example`):

   | Variable | Purpose |
   |----------|---------|
   | `GROQ_API_KEY` | Groq API key for LLM calls |
   | `NURIX_API_BASE_URL` | Nurix API base URL (default in example) |
   | `NURIX_API_KEY` | Nurix bearer token |

   Optional for server-side fetches in some deployments:

   | Variable | Purpose |
   |----------|---------|
   | `NEXT_PUBLIC_BASE_URL` | Public app URL (defaults to `http://localhost:3000`) |

3. Run the dev server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000), enter a Call ID or User ID, and open the journey page.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | ESLint |
| `npm test` | Jest tests |
| `npm run test:watch` | Jest watch mode |
| `npm run test:ci` | CI test run with coverage |

## Docker

Build and run with Docker Compose (expects `.env.local` next to `docker-compose.yml`):

```bash
docker compose up --build
```

App listens on port **3000**.

## API routes (overview)

- `GET /api/health` — Liveness
- `GET /api/journey/[id]` — Journey payload for an ID
- `POST /api/query` — Query over journey context
- `POST /api/qa` — QA scoring
- `POST /api/recommend` — Recommended actions

## License

Private project — see repository owner for terms of use.
