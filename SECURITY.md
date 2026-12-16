# Security Policy

## Project Status and Scope

Marketplace is an educational and learning project. It is not represented as a hardened production commerce system. Security reports are appreciated, especially for issues that could affect learners running the project locally or adapting it responsibly.

## Supported Versions

| Version | Supported |
| --- | --- |
| 0.1.x | Yes (best-effort) |
| < 0.1.0 | No |

Only the latest code on the `main` branch and the latest `0.1.x` release are eligible for best-effort security review.

## Reporting a Vulnerability

Please report suspected vulnerabilities privately. **Do not open a public GitHub issue, pull request, or discussion for a security report.**

Preferred reporting method:

- Use GitHub private vulnerability reporting for this repository: https://github.com/kk666679/marketplace/security/advisories/new

If private vulnerability reporting is unavailable, contact the repository maintainer through a private GitHub channel and include the word `SECURITY` in the subject/title.

### What to Include

Please provide enough detail to reproduce and assess the issue:

- A clear description of the vulnerability and impact.
- Affected component (web app, API, auth, payments, webhooks, admin/seller flows, etc.).
- Affected version, commit, or branch.
- Reproduction steps or proof of concept.
- Preconditions (configuration, role, test account, environment).
- Any suggested mitigation, if known.

Do not include real secrets, personal data, or payment data in reports. Use redacted examples.

## Responsible Disclosure

- Allow maintainers reasonable time to investigate and remediate before public disclosure.
- Make a good-faith effort to avoid privacy violations, data destruction, service disruption, or fraud.
- Test only against systems and accounts you own or are explicitly authorized to test.
- Do not use a reported vulnerability for unauthorized access, persistence, or data exfiltration.

We aim to acknowledge reports within 5 business days and provide a status update after initial triage when possible. Timelines for fixes may vary because this is a best-effort educational project.

## Security Limitations

- This project is for educational and demonstration use and has not been represented as production-certified.
- No bug bounty is offered.
- The default local setup uses development-oriented settings (for example, local SQLite and optional demo payment mode) that are not appropriate for production.
- Secrets must be supplied through environment variables; never commit credentials or `.env` files.
- Real payment, email, and AI-provider integrations require secure configuration, key rotation, and independent compliance review.
- Third-party dependencies and services (Next.js, FastAPI, Stripe, Resend, OpenAI, hosting providers) have their own security responsibilities and terms.

## Security-Related Configuration Guidance

- Set a strong, unique `JWT_SECRET`.
- Keep `ALLOW_DEMO_PAYMENTS=false` in production.
- Use managed PostgreSQL with TLS in production.
- Configure Stripe webhook signing secrets and verify webhook signatures.
- Restrict and rotate API keys.
- Review authorization boundaries before exposing the app to untrusted users.
