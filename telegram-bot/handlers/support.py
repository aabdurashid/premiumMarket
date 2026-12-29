"""Mijozlarni qo'llab-quvvatlash."""
from contextlib import suppress
from html import escape
from typing import Any

from aiogram import F, Router
from aiogram.exceptions import TelegramBadRequest
from aiogram.filters import Command
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import CallbackQuery, Message

from keyboards.inline import Support, rows
from keyboards.main_menu import main_menu
from middlewares.user import BotUser
from services.api_client import UserApi
from utils.texts import t, variants

router = Router(name="support")
input_router = Router(name="support_input")
MAX_LENGTH = 2000


class Ask(StatesGroup):
    writing = State()


def history(messages: list[dict[str, Any]], customer: str, operator: str, last: int = 5) -> str:
    return "\n".join(
        f"{'👤' if m['fromCustomer'] else '🎧'} <b>{escape(customer if m['fromCustomer'] else operator)}:</b> {escape(m['text'][:500])}"
        for m in messages[-last:]
    )


def finish_button(user: BotUser):
    return rows([(t(user.lang, "support_done"), Support(action="done"))])


@router.message(Command("support"))
@router.message(F.text.in_(variants("m_support")))
async def open_support(message: Message, state: FSMContext, user: BotUser, shop: UserApi) -> None:
    await state.clear()
    conversation = await shop.support()
    text = t(user.lang, "support_open")
    if conversation:
        lines = history(conversation["messages"], t(user.lang, "you"), t(user.lang, "operator"))
        text += f"\n\n<i>{t(user.lang, 'support_history')}</i>\n{lines}"
    await state.set_state(Ask.writing)
    await message.answer(text, reply_markup=finish_button(user))


@router.callback_query(Support.filter(F.action == "write"))
async def write_again(callback: CallbackQuery, state: FSMContext, user: BotUser) -> None:
    await state.clear()
    await state.set_state(Ask.writing)
    await callback.bot.send_message(user.telegram_id, t(user.lang, "support_open"), reply_markup=finish_button(user))
    await callback.answer()


@router.callback_query(Support.filter(F.action == "done"))
async def finish(callback: CallbackQuery, state: FSMContext, user: BotUser) -> None:
    if await state.get_state() == Ask.writing.state:
        await state.clear()
    if isinstance(callback.message, Message):
        with suppress(TelegramBadRequest):  # tugma ikki marta bosilgan
            await callback.message.edit_reply_markup(reply_markup=None)
    await callback.bot.send_message(user.telegram_id, t(user.lang, "menu"), reply_markup=main_menu(user.lang, user.is_admin))
    await callback.answer()


@input_router.message(Ask.writing)
async def send_question(message: Message, user: BotUser, shop: UserApi) -> None:
    text = (message.text or "").strip()
    if not text:
        await message.answer(t(user.lang, "text_only"))
    elif len(text) > MAX_LENGTH:
        await message.answer(t(user.lang, "too_long", max=MAX_LENGTH))
    else:
        await shop.send_support(text)
        await message.answer(t(user.lang, "support_sent"), reply_markup=finish_button(user))
