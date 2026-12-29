"""Backenddagi navbatdan bildirishnomalarni olib, Telegram'ga yuboradi."""
import asyncio
import logging
from html import escape
from typing import Any

from aiogram import Bot
from aiogram.exceptions import TelegramAPIError, TelegramBadRequest, TelegramForbiddenError, TelegramRetryAfter
from aiogram.types import InlineKeyboardMarkup

from keyboards.inline import AdminOrder, AdminSupport, Orders, Support, rows
from services.api_client import BackendClient, BackendError
from utils.format import pack
from utils.texts import t

log = logging.getLogger(__name__)
INTERVAL = 3  # soniya


def buttons(n: dict[str, Any]) -> InlineKeyboardMarkup | None:
    lang, kind, data = n["lang"], n["type"], n["data"] or {}
    if kind == "SUPPORT_REPLY":
        return rows([(t(lang, "write_reply"), Support(action="write"))])
    if kind == "ADMIN_SUPPORT_MESSAGE":
        cid = pack(data["conversationId"])
        return rows([
            (t(lang, "write_reply"), AdminSupport(action="reply", id=cid)),
            (t(lang, "a_open_chat"), AdminSupport(action="view", id=cid)),
        ])
    if "orderId" in data:
        oid = pack(data["orderId"])
        if kind.startswith("ADMIN_"):
            return rows([(t(lang, "a_open"), AdminOrder(action="view", id=oid))])
        return rows([(t(lang, "view_order"), Orders(action="view", id=oid))])
    return None


class Notifier:
    def __init__(self, bot: Bot, api: BackendClient) -> None:
        self._bot = bot
        self._api = api
        # Yuborilgan, lekin natijasi backendga hali yozilmagan xabarlar (ikki marta yubormaslik uchun)
        self._unreported: dict[str, str] = {}

    async def _send(self, n: dict[str, Any]) -> str:
        text = f"🔔 <b>{escape(n['title'])}</b>\n\n{escape(n['message'])}"
        try:
            await self._bot.send_message(int(n["telegramId"]), text, reply_markup=buttons(n))
            return "SENT"
        except TelegramRetryAfter:
            raise
        except TelegramForbiddenError:
            return "UNREACHABLE"
        except TelegramBadRequest as err:
            if "chat not found" in str(err):
                return "UNREACHABLE"
            log.error("Bildirishnoma %s yuborilmadi: %s", n["id"], err)
            return "FAILED"
        except TelegramAPIError as err:
            log.warning("Bildirishnoma %s yuborilmadi: %s", n["id"], err)
            return "FAILED"

    async def run_once(self) -> None:
        for nid, status in list(self._unreported.items()):
            await self._api.report_notification(nid, status)
            del self._unreported[nid]
        for n in await self._api.pending_notifications():
            self._unreported[n["id"]] = await self._send(n)
            await self._api.report_notification(n["id"], self._unreported[n["id"]])
            del self._unreported[n["id"]]
            await asyncio.sleep(0.05)  # Telegram chegarasi: soniyasiga ~30 xabar

    async def run(self) -> None:
        backend_down = False
        while True:
            delay: float = INTERVAL
            try:
                await self.run_once()
                backend_down = False
            except TelegramRetryAfter as err:
                delay = err.retry_after
            except BackendError as err:
                if not backend_down:  # jurnal bir xil xato bilan to'lib ketmasin
                    log.warning("Bildirishnomalar navbati vaqtincha ishlamayapti: %s", err)
                backend_down = True
            except Exception:
                log.exception("Bildirishnomalarda kutilmagan xato")
            await asyncio.sleep(delay)
