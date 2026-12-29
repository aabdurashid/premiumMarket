"""Saytga kirishni tasdiqlash tugmalari."""
from aiogram.filters.callback_data import CallbackData
from aiogram.types import InlineKeyboardMarkup
from aiogram.utils.keyboard import InlineKeyboardBuilder


class LoginCallback(CallbackData, prefix="lg"):
    action: str  # "ok" yoki "no"
    token: str


def login_confirm_keyboard(token: str) -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    kb.button(text="✅ Tasdiqlash", callback_data=LoginCallback(action="ok", token=token))
    kb.button(text="❌ Bekor qilish", callback_data=LoginCallback(action="no", token=token))
    kb.adjust(2)
    return kb.as_markup()
