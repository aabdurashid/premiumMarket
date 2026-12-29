"""Bot konfiguratsiyasi. Barcha qiymatlar .env faylidan olinadi."""
import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Settings:
    bot_token: str
    backend_api_url: str
    bot_api_secret: str


def load_settings() -> Settings:
    token = os.getenv("BOT_TOKEN", "").strip()
    if not token or token == "your_bot_token":
        raise RuntimeError("BOT_TOKEN sozlanmagan. telegram-bot/.env faylini tekshiring.")

    secret = os.getenv("BOT_API_SECRET", "").strip()
    if len(secret) < 32:
        raise RuntimeError(
            "BOT_API_SECRET sozlanmagan. U backend/.env dagi BOT_API_SECRET bilan bir xil bo'lishi kerak."
        )

    return Settings(
        bot_token=token,
        backend_api_url=os.getenv("BACKEND_API_URL", "http://localhost:5000").rstrip("/"),
        bot_api_secret=secret,
    )
