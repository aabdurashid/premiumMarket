"""Har bir xabar oldidan foydalanuvchini backend bilan moslaydi va backend xatolarini tushunarli qiladi."""
import logging
import time
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, replace
from typing import Any

from aiogram import BaseMiddleware
from aiogram.types import CallbackQuery, Message, TelegramObject, User

from services.api_client import BackendClient, BackendError, UserApi
from utils.texts import LANGS, t

log = logging.getLogger(__name__)
CACHE_SECONDS = 60


@dataclass(frozen=True)
class BotUser:
    telegram_id: int
    name: str
    username: str | None
    lang: str
    is_admin: bool
    is_blocked: bool


class UserMiddleware(BaseMiddleware):
    def __init__(self) -> None:
        self._cache: dict[int, tuple[float, BotUser]] = {}

    async def _load(self, api: BackendClient, u: User) -> BotUser:
        hit = self._cache.get(u.id)
        if hit and hit[0] > time.monotonic():
            return replace(hit[1], username=u.username)
        data = await api.sync_user(
            {
                "id": u.id,
                "username": u.username,
                "first_name": u.first_name,
                "last_name": u.last_name,
                "language_code": u.language_code,
            }
        )
        user = BotUser(
            telegram_id=u.id,
            name=u.first_name or u.username or str(u.id),
            username=u.username,
            lang=data["lang"],
            is_admin=data["role"] == "ADMIN",
            is_blocked=data["isBlocked"],
        )
        if user.is_blocked:
            # Saqlanmaydi: admin blokdan chiqarishi bilan bot darhol ishlashi kerak
            self.forget(u.id)
            return user
        if len(self._cache) > 10_000:
            self._cache.clear()
        self._cache[u.id] = (time.monotonic() + CACHE_SECONDS, user)
        return user

    def forget(self, telegram_id: int) -> None:
        self._cache.pop(telegram_id, None)

    async def __call__(
        self,
        handler: Callable[[TelegramObject, dict[str, Any]], Awaitable[Any]],
        event: TelegramObject,
        data: dict[str, Any],
    ) -> Any:
        tg_user: User | None = data.get("event_from_user")
        if tg_user is None or tg_user.is_bot:
            return None
        if isinstance(event, Message) and event.chat.type != "private":
            return None  # guruhdagi xabarlar uchun foydalanuvchi yaratilmaydi
        api: BackendClient = data["api"]
        code = (tg_user.language_code or "").split("-")[0]
        lang = code if code in LANGS else "uz"
        if isinstance(event, Message) and (event.text or "").startswith("/start"):
            self.forget(tg_user.id)  # /start har doim eng yangi holatni oladi (masalan, yangi admin menyusi)
        try:
            user = await self._load(api, tg_user)
            lang = user.lang
            if user.is_blocked:
                await self._tell(event, t(lang, "e_denied"))
                return None
            data["user"] = user
            data["shop"] = UserApi(api, tg_user.id)
            data["users"] = self
            return await handler(event, data)
        except BackendError as err:
            if err.status in (401, 403):
                self.forget(tg_user.id)  # rol yoki blok o'zgargan bo'lishi mumkin
            if err.status == 0 or err.status >= 500:
                log.error("Backend xatosi (%s): %s", err.status, err)
            key = {401: "e_denied", 403: "e_denied", 404: "e_notfound", 409: "e_conflict", 429: "e_many"}.get(
                err.status, "e_server"
            )
            await self._tell(event, t(lang, key))
            return None

    @staticmethod
    async def _tell(event: TelegramObject, text: str) -> None:
        if isinstance(event, CallbackQuery):
            await event.answer(text, show_alert=True)
        elif isinstance(event, Message):
            await event.answer(text)
