"""Boshqa hech bir bo'limga tushmagan xabar va tugmalar. Eng oxirida ulanadi."""
from aiogram import F, Router
from aiogram.types import CallbackQuery, Message

from keyboards.main_menu import main_menu
from middlewares.user import BotUser
from utils.texts import t

router = Router(name="fallback")


@router.message(F.text)
async def unknown_text(message: Message, user: BotUser) -> None:
    await message.answer(t(user.lang, "unknown"), reply_markup=main_menu(user.lang, user.is_admin))


@router.message()
async def not_text(message: Message, user: BotUser) -> None:
    await message.answer(t(user.lang, "text_only"), reply_markup=main_menu(user.lang, user.is_admin))


@router.callback_query()
async def old_button(callback: CallbackQuery, user: BotUser) -> None:
    await callback.answer(t(user.lang, "outdated"), show_alert=True)
