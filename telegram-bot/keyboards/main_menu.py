"""Asosiy menyu klaviaturasi."""
from aiogram.types import ReplyKeyboardMarkup
from aiogram.utils.keyboard import ReplyKeyboardBuilder

from utils.texts import t


def main_menu(lang: str, is_admin: bool) -> ReplyKeyboardMarkup:
    kb = ReplyKeyboardBuilder()
    for key in ("m_shop", "m_orders", "m_support", "m_lang"):
        kb.button(text=t(lang, key))
    if is_admin:
        kb.button(text=t(lang, "m_admin"))
    kb.adjust(1, 2, 2)
    return kb.as_markup(resize_keyboard=True, is_persistent=True)
