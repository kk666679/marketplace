import os


def env(name: str, default: str = "") -> str:
    return os.environ.get(name, default)


def app_env() -> str:
    return (env("APP_ENV", "development") or "development").strip().lower()


def is_production() -> bool:
    return app_env() in {"production", "prod"}


def stripe_secret_key() -> str:
    return (env("STRIPE_SECRET_KEY", "") or "").strip()


def stripe_webhook_secret() -> str:
    return (env("STRIPE_WEBHOOK_SECRET", "") or "").strip()


def stripe_configured() -> bool:
    key = stripe_secret_key()
    return bool(key) and "REPLACE_ME" not in key


def stripe_webhook_configured() -> bool:
    secret = stripe_webhook_secret()
    return bool(secret) and "REPLACE_ME" not in secret


def demo_payments_allowed() -> bool:
    raw = env("ALLOW_DEMO_PAYMENTS")
    if raw.strip() != "":
        return raw.strip().lower() in {"1", "true", "yes", "on"}
    return not is_production()


def frontend_origin() -> str:
    configured_origin = (env("FRONTEND_ORIGIN", "") or "").strip()
    if configured_origin:
        return configured_origin.rstrip("/")

    vercel_url = (env("VERCEL_URL", "") or "").strip()
    if vercel_url:
        return f"https://{vercel_url}".rstrip("/")

    return "http://localhost:3000"


def platform_commission_rate() -> float:
    raw = (env("PLATFORM_COMMISSION_RATE", "0.10") or "0.10").strip()
    try:
        rate = float(raw)
    except ValueError:
        return 0.10
    # Clamp to sane bounds.
    if rate < 0:
        return 0.0
    if rate > 1:
        return 1.0
    return rate
