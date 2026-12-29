"""/start, asosiy menyu va til."""
from aiogram import F, Router
from aiogram.filters import Command, CommandStart
from aiogram.fsm.context import FSMContext
from aiogram.types import CallbackQuery, Message

from keyboards.inline import Lang, rows
from keyboards.main_menu import main_menu
from middlewares.user import BotUser, UserMiddleware
from services.api_client import UserApi
from utils.messages import show
from utils.texts import LANG_NAMES, t, variants

router = Router(name="start")


@router.message(CommandStart())
async def cmd_start(message: Message, state: FSMContext, user: BotUser) -> None:
    await state.clear()
    await message.answer(t(user.lang, "welcome", name=user.name), reply_markup=main_menu(user.lang, user.is_admin))


@router.message(Command("cancel"))
async def cmd_cancel(message: Message, state: FSMContext, user: BotUser) -> None:
    await state.clear()
    await message.answer(t(user.lang, "cancelled"), reply_markup=main_menu(user.lang, user.is_admin))


@router.message(Command("lang"))
@router.message(F.text.in_(variants("m_lang")))
async def choose_language(message: Message, state: FSMContext, user: BotUser) -> None:
    await state.clear()
    await message.answer(t(user.lang, "choose_lang"), reply_markup=rows([(n, Lang(code=c)) for c, n in LANG_NAMES.items()]))


@router.callback_query(Lang.filter(F.code.in_(set(LANG_NAMES))))
async def set_language(
    callback: CallbackQuery, callback_data: Lang, user: BotUser, shop: UserApi, users: UserMiddleware
) -> None:
    lang = callback_data.code
    await shop.set_language(lang)
    users.forget(user.telegram_id)
    await callback.answer()
    await show(callback, t(lang, "lang_saved"))
    await callback.bot.send_message(user.telegram_id, t(lang, "menu"), reply_markup=main_menu(lang, user.is_admin))
