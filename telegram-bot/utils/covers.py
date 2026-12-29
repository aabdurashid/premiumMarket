"""Bo'limlar muqovasi (assets/*.jpg). Rasmni almashtirish uchun shu nomdagi faylni almashtirib, botni qayta ishga tushiring."""
from pathlib import Path

from aiogram.types import FSInputFile, Message

ASSETS = Path(__file__).resolve().parent.parent / "assets"
WELCOME = "welcome"

# Kategoriya slug'i -> (muqova, emoji)
CATEGORIES = {
    "telegram-premium": ("premium", "⭐"),
    "telegram-stars": ("stars", "🌟"),
    "telegram-boost": ("boost", "🚀"),
    "telegram-nft": ("nft", "🎁"),
    "telegram-gif": ("gif", "🎞️"),
}

# Bir marta yuklangan rasm Telegram'da qoladi, keyin file_id orqali darhol yuboriladi
_file_ids: dict[str, str] = {}


def category_cover(slug: str) -> str:
    return CATEGORIES.get(slug, (WELCOME, ""))[0]


def category_emoji(slug: str) -> str:
    return CATEGORIES.get(slug, ("", "🛍"))[1]


def photo(name: str) -> str | FSInputFile | None:
    """Fayl yo'q bo'lsa None: bot rasmsiz ham ishlayveradi."""
    if name in _file_ids:
        return _file_ids[name]
    path = ASSETS / f"{name}.jpg"
    return FSInputFile(path) if path.is_file() else None


def remember(name: str, message: object) -> None:
    if isinstance(message, Message) and message.photo:
        _file_ids[name] = message.photo[-1].file_id


def forget(name: str) -> None:
    _file_ids.pop(name, None)
