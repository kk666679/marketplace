# Marketplace

Marketplace is a full-stack educational marketplace application for discovering and purchasing products, with seller workflows and an AI shopping assistant. The repository contains a Next.js web application and a FastAPI API service.

> This project is developed strictly for educational, research, and learning purposes. It is intended to demonstrate software engineering concepts, application architecture, API development, authentication, and marketplace functionality. Users are responsible for ensuring that their use complies with applicable laws, regulations, and third-party terms of service.

## Educational Purpose and Authorized Use

This repository is provided as a learning and demonstration project. It is not presented as a production-ready commerce platform.

- Use the project only for lawful, authorized, and ethical purposes.
- Do not use the project to violate applicable laws, platform rules, payment-provider terms, privacy requirements, or third-party service terms.
- Do not deploy the project with real customer data, real payment credentials, or production secrets unless you have performed your own security, legal, and compliance review.
- Demo and development configurations are for controlled local evaluation only.

## Features

- Responsive storefront with product browsing, search, categories, product details, filtering, and pagination.
- Passwordless buyer and seller sign-in using email magic links.
- Cart, checkout, order history, and order status management.
- Account features including addresses, wishlists, reviews, and notifications.
- Seller product management, Stripe Connect onboarding, and payout request flows.
- Admin tools for marketplace, order, refund, payout, and user management.
- Streaming AI shopping assistant for product discovery and authenticated cart/order actions.
- Stripe payment sessions and webhook handling, plus a development-only demo payment mode.
- ACP product feed (`/acp/feed.tsv`) and discovery manifest (`/.well-known/acp.json`).

## Architecture

```mermaid
flowchart TB
    User["Browser / API Client"]

    subgraph Web["Next.js Web App"]
      UI["Storefront and dashboards"]
      Proxy["Route handlers / server actions"]
      Webhook["Webhook proxy route<br/>/api/webhooks/stripe"]
    end

    subgraph API["FastAPI Service"]
      App["Marketplace API"]
      Chat["Assistant chat endpoint"]
      ACP["ACP feed and manifest"]
    end

    DB[("Database<br/>SQLite dev / PostgreSQL prod")]
    Stripe["Stripe<br/>Payments and Connect"]
    Resend["Resend<br/>Magic-link email"]
    OpenAI["OpenAI<br/>Assistant model"]

    User --> UI
    UI --> Proxy
    Proxy -->|"API requests"| App
    Proxy -->|"Streaming chat"| Chat
    User -->|"/acp/* and /.well-known/*"| ACP
    Stripe -->|"Signed webhook events"| Webhook
    Webhook -->|"Forward payload"| App
    App --> DB
    Chat --> DB
    Chat --> OpenAI
    App --> Resend
    App --> Stripe
```

The web app serves the UI and uses same-origin route handlers/server actions to call the FastAPI service. Vercel rewrites ACP discovery and feed paths directly to the API service. Stripe webhooks are received by the Next.js webhook route and forwarded to the API for signature verification and order processing.

## Repository Layout

```text
.
├── apps/
│   └── api/                 # FastAPI service, SQLModel models, migrations, tests
├── src/                     # Next.js App Router web application
├── scripts/                 # Local development helpers
├── .github/workflows/       # CI workflow
├── vercel.json              # Vercel service and rewrite configuration
├── LICENSE                  # MIT license
└── package.json             # Web scripts and dependencies
```

The web app uses Next.js route handlers and server actions to call the API. In local development, the API defaults to `http://localhost:8000`. On Vercel, the API URL is provided by the platform service binding. The API OpenAPI docs are available at `http://localhost:8000/docs` when the API is running locally.

## Prerequisites

- Python 3.12+ (recommended) and `pip`
- Node.js compatible with Next.js 16
- Corepack with pnpm (the project pins `pnpm@12.16.1`)
- Optional external services:
  - Resend for magic-link email delivery
  - OpenAI for the AI assistant
  - Stripe for live payments and Connect flows

## Installation

From the repository root:

1. Create a Python virtual environment and install API dependencies:

   ```bash
   python -m venv .venv
   # Windows PowerShell
   .\.venv\Scripts\Activate.ps1
   # macOS/Linux
   # source .venv/bin/activate
   python -m pip install -r apps/api/requirements.txt
   ```

2. Create the API environment file:

   ```bash
   # Windows PowerShell
   Copy-Item apps/api/.env.example apps/api/.env
   # macOS/Linux
   # cp -n apps/api/.env.example apps/api/.env
   ```

3. Install web dependencies:

   ```bash
   corepack pnpm install
   ```

## Configuration

API settings are read from `apps/api/.env`. The web app reads `API_URL` and defaults to `http://localhost:8000` when it is not set.

| Variable | Purpose |
| --- | --- |
| `APP_ENV` | Runtime environment (`development` locally, `production` in production). |
| `FRONTEND_ORIGIN` | Canonical web origin used for CORS, magic-link URLs, and payment redirects. |
| `DATABASE_URL` | SQLAlchemy database URL. Defaults to local SQLite (`marketplace.db` in `apps/api`). |
| `JWT_SECRET` | Secret used to sign authentication cookies. Use a long random value outside local development. |
| `JWT_TTL_MIN` | Authentication session lifetime in minutes. |
| `MAGIC_LINK_TTL_MIN` | Magic-link expiry in minutes (5-60). |
| `RESEND_API_KEY` | Resend API key for magic-link email delivery. |
| `MAGIC_LINK_FROM` | Verified sender address/name configured in Resend. |
| `OPENAI_API_KEY` | OpenAI API key for the shopping assistant. |
| `STRIPE_SECRET_KEY` | Stripe secret key for checkout and Connect operations. |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret for `/webhooks/stripe` verification. |
| `STRIPE_CONNECT_CLIENT_ID` | Stripe Connect application identifier, when Connect is enabled. |
| `STRIPE_CONNECT_COUNTRY` | Country used for seller Connect onboarding (default `US`). |
| `ALLOW_DEMO_PAYMENTS` | Enables local demo checkout when Stripe is not configured. Keep disabled in production. |
| `PLATFORM_COMMISSION_RATE` | Marketplace commission rate as a decimal fraction (default `0.10`). |

Configuration notes:

- Magic-link sign-in requires `RESEND_API_KEY` and a verified `MAGIC_LINK_FROM`. In development, the API logs a local sign-in link when email delivery is not configured.
- The AI assistant requires `OPENAI_API_KEY`.
- Live payments require Stripe configuration and a signed webhook endpoint. Production mode disables the demo payment fallback.
- PostgreSQL deployments should use a managed database and the `psycopg` driver included in `apps/api/requirements.txt`.
- Do not commit real secrets. `.env*` files are ignored by Git except example files.

## Usage

### Run locally

Start both services from the repository root:

```bash
corepack pnpm dev
```

This starts:

- Next.js web app on `http://localhost:3000`
- FastAPI API on `http://localhost:8000` (when a local Python environment is available)

Run services separately when needed:

```bash
# API (from apps/api)
python -m uvicorn app.main:app --reload --port 8000

# Web (from repository root)
corepack pnpm dev:web
```

### Database initialization

The API creates/updates the SQLite-compatible schema on startup. To run the explicit migration entrypoint:

```bash
cd apps/api
python -m app.migrate
```

Optional sample data:

```bash
cd apps/api
python -m app.seed
# or
python -m app.seed_100_products
```

### Common workflows

- Browse products at `/` and product/category/search pages.
- Sign in at `/login` using a magic link.
- Add items to cart and complete checkout.
- Use seller routes under `/seller` for product and payout workflows.
- Use admin routes under `/admin` for marketplace management.
- Use the assistant UI for product discovery and authenticated cart/order actions.

## Testing

API tests (pytest is installed separately):

```bash
python -m pip install pytest
python -m pytest apps/api/tests
```

Web checks:

```bash
corepack pnpm lint
corepack pnpm exec tsc --noEmit
corepack pnpm build
```

CI runs API tests and web lint/typecheck/build checks on pull requests and pushes to `main` (see `.github/workflows/ci.yml`).

## Deployment

### Vercel

The repository includes `vercel.json` for a Next.js web deployment plus a separate FastAPI service rooted at `apps/api/`.

- Set the Vercel project root to the repository root so `vercel.json` is detected.
- Configure API environment variables in the Vercel dashboard for the API service (Development, Preview, Production).
- Use separate managed PostgreSQL databases per environment.
- Set a unique `JWT_SECRET` (at least 32 bytes) per environment.
- In Production, set `APP_ENV=production`, set `FRONTEND_ORIGIN` to the canonical HTTPS storefront origin, and keep `ALLOW_DEMO_PAYMENTS=false`.
- Configure Stripe webhooks to send signed events to the storefront `/api/webhooks/stripe` route.
- Configure `NEXT_PUBLIC_SITE_URL` for the web service where required by your deployment settings.

See `apps/api/.env.production.example` for the production API variable template. Do not deploy local `.env` files or local SQLite databases.

## Security

Please review [SECURITY.md](SECURITY.md) before reporting a vulnerability. Do not disclose security issues in public issues or pull requests.

## Contributing

Contribution guidelines are available in [CONTRIBUTING.md](CONTRIBUTING.md).

## Changelog

Release notes and notable changes are tracked in [CHANGELOG.md](CHANGELOG.md).

## Code of Conduct

Community expectations are defined in [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
