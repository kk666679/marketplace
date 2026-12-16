# Contributing to Marketplace

Thank you for your interest in improving Marketplace. This repository is an educational software project, and contributions should prioritize clarity, safety, and responsible use.

## Before You Contribute

- Read the [README](README.md) for project setup and scope.
- Read the [Code of Conduct](CODE_OF_CONDUCT.md). Participation in this project is expected to follow it.
- Read the [Security Policy](SECURITY.md) before reporting vulnerabilities. Do not open public issues for suspected security problems.
- Use this project only for lawful, authorized, and ethical work.

## Ways to Contribute

- Report reproducible bugs.
- Propose documentation improvements.
- Suggest or implement small, well-scoped features.
- Improve tests, accessibility, reliability, or developer experience.

For large changes, open an issue or discussion first so the scope and approach can be aligned before implementation.

## Development Setup

1. Fork the repository and clone your fork.
2. Install dependencies:

   ```bash
   python -m venv .venv
   # Windows PowerShell
   .\.venv\Scripts\Activate.ps1
   python -m pip install -r apps/api/requirements.txt
   corepack pnpm install
   ```

3. Create local API configuration:

   ```bash
   # Windows PowerShell
   Copy-Item apps/api/.env.example apps/api/.env
   ```

4. Start the application:

   ```bash
   corepack pnpm dev
   ```

See [README.md](README.md) for configuration details, optional services, and deployment notes.

## Branch Naming

Create a focused branch from `main`:

```text
<type>/<short-description>
```

Recommended types:

- `docs/` - documentation changes
- `fix/` - bug fixes
- `feat/` - new features
- `test/` - test additions or fixes
- `chore/` - maintenance or tooling
- `refactor/` - internal code improvements without behavior changes

Examples:

- `docs/add-api-setup-notes`
- `fix/cart-quantity-validation`
- `feat/seller-order-filter`

## Commit Messages

Write clear, descriptive commit messages. Recommended format:

```text
<type>: <short summary>
```

Examples:

- `docs: add security reporting guidance`
- `fix: validate checkout quantity limits`
- `test: cover magic link expiry flow`

Guidelines:

- Use the imperative mood ("add", "fix", "update").
- Keep the summary specific and concise.
- Keep unrelated changes in separate commits.

## Coding Standards

- Follow existing project structure and naming patterns.
- Keep changes small and focused.
- Prefer readable, maintainable code over clever abstractions.
- Do not add unrelated refactors to a bug fix or documentation PR.
- Do not commit secrets, `.env` files, local databases, or generated local artifacts.
- For frontend changes, follow existing Next.js/TypeScript/Tailwind patterns in `src/`.
- For API changes, follow existing FastAPI/SQLModel patterns in `apps/api/app/`.
- Preserve the educational-purpose and authorized-use positioning when changing user-facing docs or features.

## Testing and Checks

Run relevant checks before opening a pull request.

API tests:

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

If you cannot run a check, state what was not run and why in the pull request.

## Pull Request Process

1. Sync your branch with the latest `main`.
2. Make sure your change is scoped and documented.
3. Run the relevant tests/checks.
4. Update documentation when behavior, configuration, or workflows change.
5. Add a changelog entry under `[Unreleased]` for user-visible or notable changes.
6. Open a pull request with:
   - a clear summary of the problem and solution;
   - linked issue (if applicable);
   - test/check results;
   - screenshots for visible UI changes;
   - notes about configuration, migration, or security impact.

### Pull Request Checklist

- [ ] Change is focused and scoped.
- [ ] Branch is up to date with `main`.
- [ ] Relevant tests/checks pass locally.
- [ ] Docs were updated (if needed).
- [ ] `CHANGELOG.md` was updated (if needed).
- [ ] No secrets or local environment files are included.

## Reporting Bugs

When reporting a bug, include:

- a clear description of the expected and actual behavior;
- reproduction steps;
- environment details (OS, Node/Python versions, browser if relevant);
- logs or screenshots when helpful;
- whether the issue affects local demo mode, Stripe, email delivery, or the AI assistant.

## Responsible Use

Do not contribute code or documentation intended to facilitate unauthorized access, fraud, abuse, data exfiltration, or violations of applicable laws or third-party terms.
