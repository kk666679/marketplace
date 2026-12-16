# Marketplace

Marketplace is a full-stack marketplace for discovering and buying products, with seller tools and an AI shopping assistant. The repository contains a Next.js web application and a FastAPI API service.

## What’s included

- Responsive storefront with product search, categories, product details, filtering, and pagination.
- Passwordless buyer and seller sign-in by email magic link.
- Cart, checkout, order history, and order status management.
- Account features including addresses, wishlists, reviews, and notifications.
- Seller product management, Stripe Connect onboarding, and payout requests.
- Admin marketplace, order, refund, and payout tools.
- Streaming AI shopping assistant for product discovery and authenticated cart/order actions.
- Stripe payment sessions and webhook handling, plus a development-only demo payment mode.
- An ACP product feed at `/acp/feed.tsv` and a discovery manifest at `/.well-known/acp.json`.

## Repository layout

```text
marketplace/
├── apps/
│   ├── api/                 # FastAPI, SQLModel, marketplace API and tests
│   └── web/                 # Next.js App Router storefront
├── dev.sh                   # Starts API and web development servers
└── vercel.json              # Web/API service roots and request rewrites
```

The web app uses Next.js route handlers and server actions to call the API. In local development, the API defaults to `http://localhost:8000`; on Vercel, a private service binding supplies `API_URL`. The API's interactive OpenAPI page is available at `http://localhost:8000/docs` locally.

## Prerequisites

- Python 3 and `pip`
- Node.js compatible with Next.js 16
- Corepack with pnpm (the web package pins pnpm 12.16.1)

External services are optional for local exploration, but required to use their associated features: Resend for magic-link email, OpenAI for the assistant, and Stripe for live payments and Connect.

## Local development

From the repository root, create the Python environment and install the API dependencies:

```bash
cd marketplace
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r apps/api/requirements.txt
cp -n apps/api/.env.example apps/api/.env
```

`cp -n` preserves an existing local `.env`. Edit `apps/api/.env` and set the values needed for your development setup (see [Configuration](#configuration)).

Install the web dependencies:

```bash
cd marketplace/apps/web
corepack pnpm install
```

Start both services from the `marketplace` directory:

```bash
cd marketplace
bash dev.sh
```

The script starts FastAPI on port `8000` and the Next.js development server on its default port `3000`. To run them independently, start `uvicorn app.main:app --reload --port 8000` from `marketplace/apps/api` and `pnpm dev` from `marketplace/apps/web`.

The API creates the database schema on startup. By default, it uses SQLite at `marketplace/apps/api/marketplace.db`. To initialize or update the schema explicitly, run `python -m app.migrate` from `marketplace/apps/api`. Optional sample catalog data can be loaded with `python -m app.seed`; `python -m app.seed_100_products` seeds the larger sample catalog.

## Configuration

API settings are read from `marketplace/apps/api/.env`. The web app reads `API_URL` from its environment and defaults to `http://localhost:8000`.

| Variable | Purpose |
| --- | --- |
| `APP_ENV` | Set to `development` locally and `production` in production. |
| `FRONTEND_ORIGIN` | Web app origin; used for API CORS, magic-link URLs, and payment redirects. |
| `DATABASE_URL` | SQLAlchemy database URL. SQLite is the local default; production configuration should use managed PostgreSQL. |
| `JWT_SECRET` | Secret used to sign authentication cookies. Use a unique, long random value outside local development. |
| `JWT_TTL_MIN` | Authentication session lifetime in minutes. |
| `RESEND_API_KEY` | Resend API key for sending sign-in links. |
| `MAGIC_LINK_FROM` | Verified sender address/name configured in Resend. |
| `MAGIC_LINK_TTL_MIN` | Magic-link expiry in minutes (5–60; defaults to 15). |
| `OPENAI_API_KEY` | OpenAI API key for the shopping assistant. |
| `STRIPE_SECRET_KEY` | Stripe secret key for checkout and Connect operations. |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for the `/webhooks/stripe` endpoint. |
| `STRIPE_CONNECT_CLIENT_ID` | Stripe Connect application identifier, when Connect is enabled. |
| `STRIPE_CONNECT_COUNTRY` | Country used for seller Connect onboarding (defaults to `US`). |
| `ALLOW_DEMO_PAYMENTS` | Allows the local demo checkout when Stripe is not configured. Keep disabled in production. |
| `PLATFORM_COMMISSION_RATE` | Marketplace commission as a fraction (defaults to `0.10`). |

Magic-link sign-in will not send email until `RESEND_API_KEY` and a verified `MAGIC_LINK_FROM` are configured. The example sender and provider keys are placeholders. For live payments, configure Stripe keys and a webhook; production mode disables the demo payment fallback. The PostgreSQL URL in `.env.production.example` uses the `psycopg` driver, which must be installed separately when using PostgreSQL.

## Tests and checks

The API tests use pytest, which is not listed in the runtime requirements:

```bash
cd marketplace
source .venv/bin/activate
python -m pip install pytest
python -m pytest apps/api/tests
```

Run web checks from `marketplace/apps/web`:

```bash
cd marketplace/apps/web
pnpm lint
pnpm exec tsc --noEmit
pnpm build
```

## Deployment notes

### Vercel

The Vercel project root must be `marketplace/` so Vercel reads [vercel.json](marketplace/vercel.json) and builds both services together. This uses Vercel Services (currently Beta): the Next.js service binds privately to FastAPI as `API_URL`; only the ACP feed and discovery manifest are routed directly to the API. The web service's same-origin `/api/*` handlers remain responsible for authentication, cart, checkout, and Stripe webhook requests.

Configure environment variables in the Vercel dashboard for the **API service** in each environment (Development, Preview, and Production). Use a separate managed PostgreSQL database per environment and a unique `JWT_SECRET` of at least 32 bytes. Set `APP_ENV=production`, `FRONTEND_ORIGIN` to the canonical HTTPS storefront origin, and `ALLOW_DEMO_PAYMENTS=false` in Production. For Preview, `FRONTEND_ORIGIN` may be left unset to use Vercel's deployment URL automatically. Add Resend credentials and a verified `MAGIC_LINK_FROM` for passwordless sign-in; add OpenAI and Stripe credentials for those features. Configure `NEXT_PUBLIC_SITE_URL` on the web service to the canonical Production URL; Preview builds fall back to their Vercel deployment URL. `API_URL` is injected by the service binding and should not be set manually.

Import the repository as a Vercel project with the root directory set to `marketplace/`, then configure the required API environment variables before deploying. The [production environment example](marketplace/apps/api/.env.production.example) lists the API variables. Configure Stripe to send signed events to the storefront's `/api/webhooks/stripe` route. The API initializes schema on startup but does not seed a production catalog; add products through seller/admin tools after configuring the production database. Do not deploy the local `.env` or SQLite database; `.vercelignore` excludes local state and test files.

#### CI/CD

The [GitHub Actions workflow](.github/workflows/ci.yml) runs API tests and web lint, type-check, and production-build checks for pull requests into `main` and pushes to `main`. For deployment, connect this GitHub repository to the Vercel project with its root directory set to `marketplace/`; Vercel then creates Preview deployments for pull requests and Production deployments from `main`. No Vercel token is needed in GitHub Actions secrets.

To gate merges, protect `main` in GitHub and require the `CI / api` and `CI / web` checks. To gate Production promotion as well, add those GitHub checks under the Vercel project's **Deployment Checks** settings. Preview deployments can still be used to review changes before merge.
