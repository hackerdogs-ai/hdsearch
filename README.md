<div align="center">

# <img src="docs/hdsearch-logo.svg" alt="hdsearch" width="48" height="48" align="absmiddle" /> hdsearch (Stop paying for search API subscriptions)

**One self-hosted API for search, crawl, vector search, and agentic AI answers — across 20+ engines.**

hdsearch is an aggregated **search results cache** with built-in modalities and an AI Search mode. It saves you **cash**. You work hard for money, save it, don't give it away in credits and subscriptions. 

A free, open-source alternative to SerpAPI + Perplexity that you run on your own
box. Prioritized multi-engine search with fallback & dedup, a Redis cache with
configurable TTLs, per-user **encrypted** provider keys, vector search + RAG over
your own files, agentic **AI Search** with persistent threads, and an **MCP server**
— TypeScript throughout.

**WHY?** 
Because I was tired of paying subscriptions and credits to all these search providers. You don't need to index everything to search. What is Serp doing for you? It's just a wrapper on search APIs. I wanted a choice between multiple engines: free and paid. And I don't want long term index. AI agents can query, results are cached, you query the cache again and SAVE!!!

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Docker: hackerdogs/hdsearch](https://img.shields.io/badge/docker-hackerdogs%2Fhdsearch-2496ED?logo=docker&logoColor=white)](https://hub.docker.com/r/hackerdogs/hdsearch)
![Self-hosted](https://img.shields.io/badge/self--hosted-100%25-brightgreen)
![No API bills](https://img.shields.io/badge/aggregator-%240%2Fmo-blueviolet)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![PRs welcome](https://img.shields.io/badge/PRs-welcome-orange)

[Quickstart](#-quickstart-2-minutes) · [Features](#-features) · [API](#-api) · [AI Search](#-ai-search-agentic) · [MCP](#-mcp-server) · [Config](#%EF%B8%8F-configuration) · [Security](#-security--privacy) · [Self-host at scale](#-production--scaling) · [Credits](#-built-on-credits--links)

</div>

---

## ✨ Features

- **🔎 Meta-search across 20+ engines** — [SearXNG](https://github.com/searxng/searxng), [OpenSERP](https://github.com/karust/openserp) (Google/Yandex/Baidu/Bing), [DuckDuckGo](https://duckduckgo.com), [Wikipedia](https://www.mediawiki.org/wiki/API:REST_API), and more. Prioritized **fallback** (free/self-hosted first) or **aggregate** mode with cross-engine **dedup** and **facets**. Per-user **enable/disable + per-modality ranking** of engines in the UI.
- **🗂️ Search modalities** — web, news, images, videos, **maps** / places, scholar, code, social, **web archive** ([Wayback](https://archive.org/help/wayback_api.php) + [Common Crawl](https://commoncrawl.org/)), **darkweb** ([Ahmia](https://github.com/ahmia/ahmia-site) over [Tor](https://www.torproject.org/)), **semantic** (vector KNN grounded with live web), and agentic **AI Search**.
- **🕷️ Crawl** — fetch any URL to clean markdown / links / text via self-hosted [Crawl4AI](https://github.com/unclecode/crawl4ai) + a [Browserless](https://github.com/browserless/browserless) headless-Chrome fallback for JS pages (optional [Firecrawl](#optional-self-hosted-firecrawl)).
- **🧠 Vector search + RAG** — index documents (TTL’d) and run semantic KNN via Redis **[RediSearch](https://github.com/RediSearch/RediSearch)** (HNSW), with a brute-force fallback. Upload your own files → parse → embed → retrieve, with **citations**.
- **🤖 AI Search (agentic)** — a chat that plans and calls tools (`search`, `maps`, `crawl`, `archive`, `chart`, `weather`, render UI) and streams the answer. **Threads**, **folders**, and **file attachments** persist (Redis + S3); **temporary chat** skips server history. Works with **local [Ollama](https://github.com/ollama/ollama) (no API key, $0)** or any commercial model you add. Also exposes an **OpenAI-compatible** `/v1/openai/chat/completions` endpoint.
- **⏱️ Cache & history TTLs** — Redis **result-cache TTL** (user preference, admin default + hard max) and **history / AI-thread TTL** (1–30 days). **Temporary search** opts a query out of server history.
- **📈 Trends** — `/trends` headlines panel (platform defaults; optional [hd-feeds](docs/HDSEARCH_HDFEEDS_TRENDS_PRD.md) integration).
- **🔌 [MCP](https://modelcontextprotocol.io) server** — expose `hd_search`, `hd_crawl`, `hd_vector_search`, `hd_vector_index`, `hd_list_engines` to Claude / any MCP client (Streamable HTTP on `:8792`, or stdio).
- **🔐 Bring-your-own keys, encrypted** — commercial engine/LLM keys are entered in the UI and stored **AES-256-GCM encrypted** in your DB. Nothing leaves your infra. Admins can also set **system-wide default keys**.
- **📦 Truly self-contained** — one `docker compose up` bundles [Postgres](https://github.com/postgres/postgres)/[TimescaleDB](https://github.com/timescale/timescaledb), [Redis](https://github.com/redis/redis), [SeaweedFS](https://github.com/seaweedfs/seaweedfs), embeddings, and every provider. No accounts, no SaaS, no per-request bills for the aggregator.

## 🚀 Quickstart (2 minutes)

You need **Docker** (with Compose). Nothing else.

Pick a **deployment topology** — all on the `hdsearchnet` network. The helper
scripts (`./start_docker.sh`, `./stop_docker.sh`) are thin wrappers; you can
always run `docker compose` directly.

| Compose file | What it runs |
|---|---|
| [`docker-compose-full.yml`](docker-compose-full.yml) | **Everything** — infra + api + web (includes the two below) |
| [`docker-compose-infra.yml`](docker-compose-infra.yml) | Datastores + providers only |
| [`docker-compose-core.yml`](docker-compose-core.yml) | `hds-api` + `hds-web` only (point at your own services) |

**Full — everything in one command (recommended to start):**
```bash
git clone https://github.com/hackerdogs-ai/hdsearch.git && cd hdsearch
cp .env.example .env
# Set CRAWL4AI_API_TOKEN in .env to the output of: openssl rand -hex 32
docker compose -f docker-compose-full.yml up -d
open http://localhost:3000                          # first run → setup wizard, then admin account
# stop:  docker compose -f docker-compose-full.yml down
# optional wrappers: ./start_docker.sh · ./stop_docker.sh
```

Local development (API / web on the host, against Docker infra or your own services):
```bash
./start_api.sh          # API on :8791 (tsx watch)
./start_web.sh 3005     # Web UI (pick a free port)
# stop: ./stop_local.sh
```

**Split — run infra and core separately (scale them independently):**
```bash
docker compose -f docker-compose-infra.yml up -d    # datastores + providers
docker compose -f docker-compose-core.yml up -d     # api + web
```

**Core only — point HD-Search at services you already run** (Postgres, Redis, S3, …):
```bash
docker compose -f docker-compose-core.yml up -d     # then open the wizard and enter your endpoints
```
No env vars required — the **setup wizard** (below) collects and verifies your
endpoints in the browser. You *can* still pre-seed them with
`HDSEARCH_DATABASE_URL` / `HDSEARCH_REDIS_URL` / `HDSEARCH_S3_ENDPOINT` if you
prefer a headless bootstrap.

### First-run setup wizard

On first visit every page redirects to **`/setup`** — an OS-installer-style wizard
that connects HD-Search to its infrastructure:

1. **Welcome** → 2. **Datastores** (Postgres, Redis, S3, embeddings) → 3. **Providers**
   (SearXNG, OpenSERP, Crawl4AI, Browserless, Tor) → 4. **Review & finish**.
- Every field **defaults to the bundled container name** on `hdsearchnet`
  (`hds-db`, `hds-redis`, …), so the Full/Split stacks are all green out of the box —
  just click through.
- Each service has a **Test** button that runs a live reachability probe. Required
  services (Database, Redis) must be reachable — **the Next button stays greyed until they are**.
- Running your own datastores? Replace the defaults, click Test, continue.
- Finishing writes the endpoints to a config volume and marks setup complete;
  the gate lifts and you proceed to **create the admin account** (or set
  `HDSEARCH_ADMIN_EMAIL` / `HDSEARCH_ADMIN_PASSWORD` for a headless bootstrap).
- Change endpoints later at **System Admin → Infrastructure** (admin-only).
  Infrastructure changes take effect after `docker restart hds-api`.

The app auto-generates its crypto secrets on first boot. The bundled crawler
requires the locally generated token configured above.

### Crawl4AI authentication

Crawl4AI 0.9+ requires an operator-generated API token. Without it, the container
binds only to its own loopback interface and rejects crawl requests, even when
`/health` is healthy. This is free; no Crawl4AI account or paid API key is needed.

Set `CRAWL4AI_API_TOKEN` in the root `.env` to a random value from
`openssl rand -hex 32`. The full/split Compose stacks pass the same value to the
crawler server and HDSearch client. Bundled infra refuses to start with a missing
or empty token; it never disables authentication. The crawler stays private on
`hdsearchnet` with no published host port. Use the same env file for both halves
of a split deployment.

For an external crawler, set `HDSEARCH_CRAWL4AI_URL` and
`HDSEARCH_CRAWL4AI_API_TOKEN` to its endpoint and token. The client sends
`Authorization: Bearer <token>`; `CRAWL4AI_API_TOKEN` is its fallback. For terminal
development, put the client settings in `api/.env`. Only older/external servers
that intentionally do not require authentication may leave the client token unset
(no Authorization header is sent). Restart/recreate the API after changing a
token and recreate the bundled crawler too when rotating its token. Keep env files
private and never commit real tokens.

After upgrading an existing deployment, build/pull an HDSearch API image containing
this support, configure the token, and recreate `hds-api` and `hds-crawl4ai`.
Verify a real `/v1/crawl` request with `"engine":"crawl4ai","noCache":true`;
a TCP probe or `/health` alone does not verify authentication.

### Accounts

- **First run → create the admin.** With no accounts yet, the sign-in page shows
  **"Create your admin account"**; the account you create becomes the administrator.
- **Self-service sign-up is open by default** — the sign-in page has a *Create an
  account* link (email, password, confirm) that creates a normal user.
- **Lock it down anytime** at **System Admin → User registration**: flip to
  **invite-only** and the sign-up form disappears (admins create accounts). Or set
  `HDSEARCH_OPEN_SIGNUP=false` at deploy time.
- **Optional SMTP** (*System Admin → Email*) unlocks **email verification**,
  **forgot / reset password**, and **magic-link** sign-in. Without SMTP, local
  password auth still works.
- After sign-in, a one-time **disclaimer** gate records consent before the app unlocks.

- **Add search/LLM provider keys later, in the UI** — *Account → Provider Keys* (per-user) or *System Admin* (system-wide). Rank engines under *Dashboard → Services*. The free/self-hosted engines and local Ollama work with no keys.
- The API also serves the **MCP server (Streamable HTTP) on `:8792`**, in the same container — no separate process to run.
- **Build from source** instead of pulling images: `./publish_to_docker.sh --build-only --native <ns>` then run any compose above (they use `<ns>/hdsearch:*`).

### Optional: self-hosted Firecrawl

[Firecrawl](https://github.com/firecrawl/firecrawl) (AGPL-3.0) is available as an extra
crawl provider. It is **opt-in**, not part of the default stack — it brings its own
Postgres, Redis, RabbitMQ and Playwright service and wants ~8 GB RAM, while the bundled
`crawl4ai` + `browserless` pair already covers most crawling.

```bash
docker compose -f docker-compose-firecrawl.yml up -d          # start it on hdsearchnet
HDSEARCH_FIRECRAWL_URL=http://hds-firecrawl:3002 \
  docker compose -f docker-compose-full.yml up -d hds-api      # point HD-Search at it
```

A self-hosted instance runs with auth disabled, so **no API key is needed** — HD-Search
detects the local endpoint and stops asking for the `firecrawl` credential. You can also
set the endpoint in the setup wizard or *System Admin → Infrastructure*.

Worth knowing: Firecrawl's anti-bot engine is closed-source and cloud-only, so a
self-hosted instance has no anti-bot capability and uses your own proxies.

### Try it

```bash
# issue an API key: Account → API Keys in the UI, or:
docker compose -f docker-compose-full.yml exec hds-api node dist/scripts/hds-keys.js issue --user me --name laptop

KEY=sk-hds-...
curl http://localhost:8791/v1/search -H "authorization: Bearer $KEY" \
  -H 'content-type: application/json' \
  -d '{"q":"open source search","mode":"aggregate","facets":true}'
```

## 🧩 Architecture

```
                          ┌─────────────────────────── hdsearchnet (private) ───────────────────────────┐
  Browser ─▶ hds-web ─▶ hds-api ─▶ engine ─▶ providers  (searxng, openserp, crawl4ai, browserless, tor) │
             (Next.js)   (Hono)  │  ├─ Redis Stack  ── cache · history · threads · RediSearch vectors    │
                                 │  ├─ Postgres/TimescaleDB ── users · encrypted keys · usage            │
                                 │  ├─ SeaweedFS (S3) ── crawl archive · AI files · thread archive       │
                                 │  ├─ embeddings (MiniLM-384) ── vectors for search + RAG               │
                                 │  └─ Ollama (host) ── local LLMs for AI Search (no key, $0)            │
  MCP client ─▶ :8792 /mcp ──────┘                                                                       │
                          └────────────────────────────────────────────────────────────────────────────┘
```

Every backend is bundled and internal-only. The API degrades gracefully if an
optional dependency is down (search still works without Postgres; vector falls
back to brute-force without RediSearch, etc.).

## 📚 API

Base URL `http://localhost:8791`. Auth: `Authorization: Bearer sk-hds-…`.
OpenAPI at `GET /openapi.json`; interactive Swagger UI at `/api` (public) and
`/dashboard/api-reference` (signed-in). In-app docs: `/docs`.

| Endpoint | Purpose |
|---|---|
| `POST /v1/search` · `GET /v1/search` | Aggregated/fallback search. Body: `q, modality, engine?, mode(fallback\|aggregate), limit, page, facets, freshness?, country?, lang?, ttl?, noCache?` |
| `POST /v1/crawl` | Crawl a URL → `{ result: { markdown, links, ... } }`. `render:true` for JS pages. |
| `POST /v1/search/vector/index` · `POST /v1/search/vector` | Index documents (per-namespace, TTL) and semantic KNN (`groundWithWeb` optional). |
| `GET /v1/archive` | Extract a Wayback / Common Crawl capture. |
| `GET /v1/engines` | List engines, modalities, access type, and availability. |
| `GET/DELETE /v1/history` | Signed-in search history (respects history TTL / temporary mode). |
| `POST /v1/ai/chat` | Agentic AI Search (SSE stream). |
| `GET/PATCH/DELETE /v1/ai/threads` · `/v1/ai/threads/:id` | AI thread list and persistence. |
| `POST/GET/DELETE /v1/files` · `/v1/folders` | File upload RAG + chat folders. |
| `POST /v1/openai/chat/completions` | OpenAI-compatible chat endpoint (+ `/v1/openai/models`). |
| `GET /v1/trends` | Trends headlines payload (powers `/trends`). |
| `PUT /v1/keys/providers` · `POST /v1/keys/api` | Manage provider keys (encrypted) and API keys. |
| `GET /health` · `GET /healthz` | Liveness / deep health (redis/postgres/seaweedfs/rediSearch). |

<details><summary>Search response (trimmed)</summary>

```json
{ "query":"open source search","total":16,"cached":false,"tookMs":1254,
  "engines":[{"engine":"searxng","ok":true,"count":16}],
  "results":[{"title":"…","url":"https://…","snippet":"…","engine":"searxng"}],
  "facets":{"engine":[…],"site":[…]} }
```
</details>

## 🤖 AI Search (agentic)

A chat that **plans, calls tools, and streams** a cited answer. Tools:
`hd_search`, `hd_maps`, `hd_plot_map`, `hd_crawl`, `hd_archive`, `hd_chart`,
`hd_weather`, and `hd_render` (rich UI components).

- **Local & free by default:** point it at a host-run **[Ollama](https://ollama.com)** — models are auto-discovered from whatever you've pulled, no API key, $0. The compose already wires `host.docker.internal:11434`.
- **Or any commercial model** — add the key in the UI and pick the model from the dropdown.
- **Threads & folders:** conversations persist server-side (Redis hot tier + S3 archive) with the same history TTL as search; organize them into folders; **temporary chat** keeps a session local-only.
- **RAG:** upload files to a chat → they're parsed, embedded, indexed, and retrieved to ground the answer with citations (delete cascades with the thread).
- **Tokens, not credits:** each answer reports the tokens it actually consumed. No metering, no quotas, no per-request billing by hdsearch.

### LLM providers

Ten providers ship in the registry. **Only Ollama is required for AI Search to
work** — everything else is optional and needs your own key, entered in the UI and
stored AES-256-GCM encrypted.

| Provider | Type | Key field | Docs |
|---|---|---|---|
| [Ollama](https://github.com/ollama/ollama) | self-hosted, free | none | [API docs](https://github.com/ollama/ollama/blob/main/docs/api.md) |
| [Anthropic](https://www.anthropic.com) | commercial | `anthropic` | [docs](https://docs.anthropic.com) |
| [OpenAI](https://openai.com) | commercial | `openai` | [docs](https://platform.openai.com/docs) |
| [Google (Gemini)](https://ai.google.dev) | commercial | `google` | [docs](https://ai.google.dev/gemini-api/docs) |
| [xAI (Grok)](https://x.ai) | commercial | `xai` | [docs](https://docs.x.ai) |
| [Groq](https://groq.com) | commercial | `groq` | [docs](https://console.groq.com/docs) |
| [Mistral AI](https://mistral.ai) | commercial | `mistral` | [docs](https://docs.mistral.ai) |
| [OpenRouter](https://openrouter.ai) | commercial (gateway) | `openrouter` | [docs](https://openrouter.ai/docs) |
| [AWS Bedrock](https://aws.amazon.com/bedrock) | commercial | `aws_bedrock` (Bedrock API key) | [docs](https://docs.aws.amazon.com/bedrock) |
| [Azure OpenAI](https://azure.microsoft.com/en-us/products/ai-services/openai-service) | commercial | `azure_openai` | [docs](https://learn.microsoft.com/en-us/azure/ai-services/openai) |

**Add your own.** *System Admin → LLM providers* takes any **OpenAI-compatible**
endpoint — [vLLM](https://github.com/vllm-project/vllm), [LM Studio](https://lmstudio.ai),
[llama.cpp server](https://github.com/ggml-org/llama.cpp), [Together](https://www.together.ai),
[Fireworks](https://fireworks.ai), [DeepSeek](https://www.deepseek.com), [Perplexity](https://docs.perplexity.ai)
— by base URL alone, no code change. Register its models under *AI Search models* on
the same page. Both are stored in Postgres and take effect without a restart.

Model metadata (context window, max output, tool/vision/thinking support) is admin-editable,
so you can add a model the day it ships rather than waiting on a release.

## 🔌 MCP server

The stack runs a **Streamable HTTP** MCP server at **`http://localhost:8792/mcp`**.
Connect any MCP client (Claude, Cursor, …) — each caller authenticates with their
own key via the `Authorization` header (so their scopes and rate limits apply):

```jsonc
{ "mcpServers": { "hd-search": {
  "type": "streamable-http",
  "url": "http://localhost:8792/mcp",
  "headers": { "Authorization": "Bearer sk-hds-…" }
}}}
```

Prefer a local process (stdio)? That works too:

```jsonc
{ "mcpServers": { "hd-search": {
  "command": "node", "args": ["dist/mcp/server.js"],
  "env": { "HDSEARCH_API_URL": "http://127.0.0.1:8791", "HDSEARCH_API_KEY": "sk-hds-…" }
}}}
```

Tools: `hd_search`, `hd_crawl`, `hd_vector_search`, `hd_vector_index`, `hd_list_engines`.

## ⚙️ Configuration

`.env.selfhost` / `.env` is **optional** and contains **no secrets** — only ports,
URLs, and flags. Copy `.env.selfhost.example` to change a default.

| Var | Default | Purpose |
|---|---|---|
| `WEB_PORT` / `API_PORT` | `3000` / `8791` | Published host ports |
| `PUBLIC_API_URL` / `APP_BASE_URL` | localhost | Public URLs (set to your domain in prod) |
| `HDSEARCH_ADMIN_EMAIL` / `_PASSWORD` | – | Headless admin bootstrap (else use the UI) |
| `HDSEARCH_OPEN_SIGNUP` | `true` | Allow self-service signup (admin can override at **System Admin → User registration**) |
| `HDSEARCH_OLLAMA_URL` | `host.docker.internal:11434` | Local LLMs for AI Search |
| `HDSEARCH_OPENSERP_ENGINES` | `google,yandex,bing,baidu` | OpenSERP engine order |
| `HDSEARCH_EMBEDDINGS_PROVIDER` | `minilm` | `minilm` \| `openai` \| `none` |
| `HDSEARCH_GEOCODER_URL` | public Photon | Self-hosted maps geocoder (`--profile maps`) |

SMTP (`SMTP_HOST` / `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_FROM`, or *System Admin → Email*) is optional — it enables verification, password reset, and magic-link sign-in.

**Provider keys and all secrets are handled in the UI or auto-generated — never in env.** See [docs/CONFIGURATION_DEPLOYMENT.md](docs/CONFIGURATION_DEPLOYMENT.md).

## 🔐 Security & privacy

- **Your data stays on your infra.** No telemetry, no external SaaS, no per-request calls home.
- **No secrets in files.** Encryption / session / internal-BFF secrets are auto-generated into a Docker volume; back it up for disaster recovery.
- **Provider keys are encrypted at rest** (AES-256-GCM) in your Postgres — plaintext keys never touch disk.
- **Local auth** — email + password (scrypt-hashed), first-run admin, DB-driven roles (`admin`/`user`). Sessions are an encrypted, `httpOnly` cookie. With SMTP: email verification, password reset, magic-link sign-in.
- **Privacy controls** — temporary search/chat, configurable history TTL, and a one-time disclaimer acceptance gate.
- **Rate limiting** per identity (default 120/min) with `X-RateLimit-*` headers; CORS is configurable.

## ⚠️ Limitations & caveats

- **Free search engines vary.** Google via OpenSERP frequently hits CAPTCHAs from datacenter IPs — results lean on Yandex/Baidu/SearXNG unless you add residential proxies or a 2captcha key ([docs/OPENSERP.md](docs/OPENSERP.md)). This is inherent to scraping, not a bug.
- **AI answer quality tracks the model.** A small local Ollama model gives weaker open-ended answers than a frontier model; the tool-calling pipeline is the same. Add a commercial key for best results.
- **Darkweb/maps/scholar** coverage depends on upstream availability and may return empty cleanly.
- **First `up` is heavy** — it pulls a few GB (embeddings, browsers, providers). The embeddings image is amd64 (emulated on Apple Silicon).

## 📈 Production & scaling

- Front the API + web with a reverse proxy (Caddy/Nginx) and TLS; set `PUBLIC_API_URL`/`APP_BASE_URL` to your `https://` origin and restrict `HDSEARCH_CORS_ORIGINS`.
- The API and web are **stateless** — run multiple replicas. Give Postgres and Redis adequate resources; set Timescale retention + S3 lifecycle for the archive.
- **Back up two volumes:** `hds-secrets` (crypto keys) and `hds-postgres-data` (users, encrypted keys, history).
- Add residential proxies / 2captcha behind OpenSERP for reliable Google.
- See [docs/PERFORMANCE_SCALE_SECURITY.md](docs/PERFORMANCE_SCALE_SECURITY.md).

## 🐳 Publish your own images

Build & push multi-arch images to your own Docker Hub namespace:

```bash
./publish_to_docker.sh --help                 # full usage
./publish_to_docker.sh <namespace> v1.0.0     # build+push :api :web (multi-arch)
./publish_to_docker.sh --native <namespace>   # fast, this-arch only
./publish_to_docker.sh --build-only <namespace>
```

Then run them anywhere: `HDSEARCH_IMAGE_NS=<namespace> docker compose -f docker-compose-full.yml up -d`.

## 🛠️ Development

```bash
# Full Docker stack (compose directly, or ./start_docker.sh)
docker compose -f docker-compose-full.yml up -d
docker compose -f docker-compose-full.yml down
# Host-side API / web (against Docker infra or your own services)
./start_api.sh                                  # :8791 (tsx watch)
./start_web.sh 3005                             # pick a free port
# Or classic npm:
cd api && npm install && npm run dev            # :8791 ; npm run typecheck ; npm run test
cd web && npm install && npm run dev            # :3000
```

- Test plan: [docs/E2E_TEST_PLAN.md](docs/E2E_TEST_PLAN.md) (190 cases across every subsystem).
- Migration/architecture notes: [docs/OPEN_SOURCE_MIGRATION.md](docs/OPEN_SOURCE_MIGRATION.md).
- Docs index: [docs/README.md](docs/README.md).

## 🗺️ Roadmap

- Optional OIDC/SSO on top of local auth · SQLite single-binary mode · more built-in providers · in-app **Apps** tab for OAuth MCP connectors ([draft](docs/apps-mcp.md)) · a public benchmark vs SerpAPI.

## 🙏 Built on (credits & links)

hdsearch is an aggregator — almost all the heavy lifting is done by other people's
work. Everything it bundles, calls, or can be pointed at is listed here. If you find
hdsearch useful, please star the projects below too.

### Self-hosted engines & crawlers (bundled, no key needed)

| Project | License | What it does here |
|---|---|---|
| [SearXNG](https://github.com/searxng/searxng) | AGPL-3.0 | Meta-search across many engines — the default for web/news/images/videos/scholar, and the **only** provider for code & social |
| [OpenSERP](https://github.com/karust/openserp) | MIT | Scrapes Google / Yandex / Baidu / Bing SERPs without an API key |
| [Crawl4AI](https://github.com/unclecode/crawl4ai) | Apache-2.0 | Primary crawler — URL → clean LLM-ready markdown |
| [Browserless](https://github.com/browserless/browserless) | SSPL / commercial | Headless-Chrome fallback for JS-rendered pages, screenshots, PDF |
| [Firecrawl](https://github.com/firecrawl/firecrawl) | AGPL-3.0 | Optional extra crawler ([opt-in](#optional-self-hosted-firecrawl)) |
| [Ahmia](https://github.com/ahmia/ahmia-site) | BSD-3-Clause | `.onion` search for the darkweb modality |
| [Tor](https://gitweb.torproject.org/tor.git) | BSD-3-Clause | SOCKS proxy that reaches `.onion` services |
| [Photon](https://github.com/komoot/photon) · [Nominatim](https://github.com/osm-search/Nominatim) | Apache-2.0 / GPL-2.0 | Geocoding for the maps modality, over [OpenStreetMap](https://www.openstreetmap.org/copyright) data |

### Datastores & infrastructure (bundled)

| Project | License | Role |
|---|---|---|
| [PostgreSQL](https://github.com/postgres/postgres) | PostgreSQL | Users, API keys, encrypted provider keys, model registry, history |
| [TimescaleDB](https://github.com/timescale/timescaledb) | Apache-2.0 / TSL | Hypertables for usage metrics and search history |
| [Redis](https://github.com/redis/redis) + [RediSearch](https://github.com/RediSearch/RediSearch) | AGPL-3.0 / RSAL | Result cache, rate limiting, and HNSW vector index |
| [SeaweedFS](https://github.com/seaweedfs/seaweedfs) | Apache-2.0 | S3-compatible store for crawl archives and uploaded files |
| [sentence-transformers](https://github.com/UKPLab/sentence-transformers) · [multi-qa-MiniLM-L6-cos-v1](https://huggingface.co/sentence-transformers/multi-qa-MiniLM-L6-cos-v1) | Apache-2.0 | 384-dim embeddings for vector search and RAG |
| [Ollama](https://github.com/ollama/ollama) | MIT | Local LLMs, so AI Search works with no API key and no bill |

### Free / open data sources (no key)

- [Wikipedia (MediaWiki API)](https://www.mediawiki.org/wiki/API:REST_API) — [Wikimedia Foundation](https://wikimediafoundation.org/)
- [Common Crawl](https://commoncrawl.org/) — open web-scale crawl archive ([GitHub](https://github.com/commoncrawl))
- [Internet Archive Wayback Machine](https://archive.org/help/wayback_api.php) — historical captures
- [DuckDuckGo](https://duckduckgo.com) — Instant Answer / HTML endpoints
- **Torch** — classic darkweb index; onion-only, reached through [Tor](https://www.torproject.org/)

### Commercial search APIs (optional, bring your own key)

All optional — hdsearch works fully without any of them. Keys are entered in the UI and
stored AES-256-GCM encrypted; nothing leaves your infrastructure.

| Service | Free tier | Notes |
|---|---|---|
| [Brave Search API](https://brave.com/search/api/) | yes | Independent index (not Google-derived) |
| [Serper](https://serper.dev) | yes | Fast Google SERP; most generous free tier |
| [SerpApi](https://serpapi.com/search-api) | limited | Broadest engine coverage — scholar, places |
| [Tavily](https://docs.tavily.com) | yes | Search built for LLM/RAG pipelines |
| [Exa](https://docs.exa.ai) | yes | Neural/semantic web search |
| [Kagi Search API](https://help.kagi.com/kagi/api/search.html) | no | Premium ad-free index |
| [Google Programmable Search](https://developers.google.com/custom-search/v1/overview) | limited | Official Google CSE |
| [Jina Reader](https://jina.ai/reader/) | yes | URL → markdown |
| [Intelligence X](https://intelx.io/product) | no | Darkweb / leak archive |

### LLM providers (AI Search)

Listed with key fields and docs in [AI Search → LLM providers](#llm-providers).
[Ollama](https://github.com/ollama/ollama) (MIT) is the only one needed for a
$0 setup; [Anthropic](https://www.anthropic.com), [OpenAI](https://openai.com),
[Google](https://ai.google.dev), [xAI](https://x.ai), [Groq](https://groq.com),
[Mistral](https://mistral.ai), [OpenRouter](https://openrouter.ai),
[AWS Bedrock](https://aws.amazon.com/bedrock) and
[Azure OpenAI](https://azure.microsoft.com/en-us/products/ai-services/openai-service)
are optional commercial APIs. Any OpenAI-compatible endpoint can be added at runtime.

### Frameworks & libraries

[Hono](https://github.com/honojs/hono) · [Next.js](https://github.com/vercel/next.js) ·
[React](https://github.com/facebook/react) · [Vercel AI SDK](https://github.com/vercel/ai) ·
[Model Context Protocol SDK](https://github.com/modelcontextprotocol/typescript-sdk) ·
[assistant-ui](https://github.com/assistant-ui/assistant-ui) · [Zod](https://github.com/colinhacks/zod) ·
[ioredis](https://github.com/redis/ioredis) · [node-postgres](https://github.com/brianc/node-postgres) ·
[Nodemailer](https://github.com/nodemailer/nodemailer) · [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) ·
[Vitest](https://github.com/vitest-dev/vitest) · [AWS SDK for JavaScript](https://github.com/aws/aws-sdk-js-v3)

> Licences are listed as a convenience and may change — check each project for the
> authoritative terms. hdsearch runs these as unmodified upstream containers or
> dependencies; copyleft obligations (AGPL etc.) stay with the projects themselves.

## 🤝 Contributing

Issues and PRs welcome. Providers follow a small plugin pattern (`api/src/providers/**`) — adding an engine is a self-contained file. Please run `npm run typecheck && npm run test` in `api/` before opening a PR.

## 📄 License

[MIT](LICENSE) © Hackerdogs.
