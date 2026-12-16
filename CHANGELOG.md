# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Professional repository documentation: `CONTRIBUTING.md`, `CHANGELOG.md`, `SECURITY.md`, and `CODE_OF_CONDUCT.md`.

### Changed

- Rewrote `README.md` to clarify educational purpose, setup, configuration, testing, deployment, and responsible-use expectations.

## [0.1.0] - 2026-12-16

### Added

- Next.js marketplace web application with storefront, search, categories, cart, checkout, account, seller, and admin pages.
- FastAPI backend for catalog, authentication, cart, orders, seller, admin, and account workflows.
- Passwordless email magic-link authentication.
- Stripe checkout session creation, webhook handling, and Stripe Connect onboarding/payout flows.
- Development-only demo payment mode for local evaluation when Stripe is not configured.
- AI shopping assistant with streaming responses and tool-backed product/cart/order actions.
- ACP discovery manifest and product feed endpoints.
- API test suite and GitHub Actions CI workflow for API tests and web lint/typecheck/build checks.
- Vercel deployment configuration for the web app and API service.

### Security

- Signed-cookie authentication and server-side authorization checks for protected API routes.
- Stripe webhook signature verification in configured environments.
- Environment-based controls for demo payments and production-safe configuration expectations.

[Unreleased]: https://github.com/kk666679/marketplace/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/kk666679/marketplace/releases/tag/v0.1.0
