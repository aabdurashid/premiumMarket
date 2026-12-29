"""Inline tugmalar. ID'lar utils.format.pack bilan qisqartiriladi (callback_data chegarasi 64 bayt)."""
from collections.abc import Iterable

from aiogram.filters.callback_data import CallbackData
from aiogram.types import InlineKeyboardMarkup
from aiogram.utils.keyboard import InlineKeyboardBuilder

from utils.texts import t


class Lang(CallbackData, prefix="lang"):
    code: str


class Shop(CallbackData, prefix="sh"):
    """view: cats | cat | prod | amount"""

    view: str
    id: str = ""


class Variant(CallbackData, prefix="v"):
    product: str
    variant: str


class Draft(CallbackData, prefix="d"):
    """action: ok | no | me | other | back. nonce eski xabardagi tugma yangi buyurtmani tasdiqlamasligi uchun."""

    action: str
    nonce: str


class Orders(CallbackData, prefix="o"):
    """action: list | view | ask | cancel"""

    action: str
    id: str = ""
    page: int = 1


class Support(CallbackData, prefix="sp"):
    """action: write | done"""

    action: str


class AdminOrders(CallbackData, prefix="ao"):
    status: str  # "ALL" yoki holat
    page: int = 1


class AdminOrder(CallbackData, prefix="ad"):
    """action: view | take | ask | done | reject | reject0"""

    action: str
    id: str


class AdminSupport(CallbackData, prefix="as"):
    """action: list | view | reply | close"""

    action: str
    id: str = ""
    page: int = 1


class AdminMenu(CallbackData, prefix="am"):
    """view: menu | stats | cancel"""

    view: str


Button = tuple[str, CallbackData]


def rows(buttons: Iterable[Button | list[Button]]) -> InlineKeyboardMarkup:
    """Har bir element bitta qator: tugma yoki tugmalar ro'yxati."""
    kb = InlineKeyboardBuilder()
    for row in buttons:
        line = InlineKeyboardBuilder()
        for text, data in row if isinstance(row, list) else [row]:
            line.button(text=text, callback_data=data)
        kb.attach(line)
    return kb.as_markup()


def pager(page: int, pages: int, make) -> list[Button]:
    nav: list[Button] = []
    if page > 1:
        nav.append((f"« {page - 1}", make(page - 1)))
    if page < pages:
        nav.append((f"{page + 1} »", make(page + 1)))
    return nav


def back(lang: str, data: CallbackData) -> Button:
    return (t(lang, "back"), data)
