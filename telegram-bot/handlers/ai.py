"""AI yordamchi. OpenAI kaliti faqat backendda: bot savolni backendga uzatadi."""
from aiogram import F, Router
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import CallbackQuery, Message
from aiogram.utils.chat_action import ChatActionSender

from keyboards.main_menu import main_menu
from middlewares.user import BotUser
from services.api_client import BackendError, UserApi
from utils.texts import t, variants

router = Router(name="ai")
fallback_router = Router(name="fallback")
MAX_LENGTH = 1000
HISTORY = 6


class Ai(StatesGroup):
    chat = State()


@router.message(F.text.in_(variants("m_ai")))
async def open_ai(message: Message, state: FSMContext, user: BotUser) -> None:
    await state.clear()
    await state.set_state(Ai.chat)
    await message.answer(t(user.lang, "ai_open"))


# Menyudan tashqari yozilgan har qanday matnga ham AI javob beradi (eski botdagidek).
# Shu sabab bu router eng oxirida ulanadi.
@fallback_router.message(F.text)
async def ask(message: Message, state: FSMContext, user: BotUser, shop: UserApi) -> None:
    text = message.text.strip()
    if text.startswith("/"):
        await message.answer(t(user.lang, "menu"), reply_markup=main_menu(user.lang, user.is_admin))
        return
    if len(text) > MAX_LENGTH:
        await message.answer(t(user.lang, "too_long", max=MAX_LENGTH))
        return
    history = (await state.get_data()).get("ai", [])
    try:
        async with ChatActionSender.typing(bot=message.bot, chat_id=message.chat.id):
            answer = await shop.ask_ai(text, history)
    except BackendError as err:
        if err.status not in (0, 503):
            raise
        await message.answer(t(user.lang, "ai_off"), reply_markup=main_menu(user.lang, user.is_admin))
        return
    # AI matni HTML emas: < va & belgilari xato bermasligi uchun parse_mode o'chiriladi
    await message.answer(answer[:4000], parse_mode=None)
    # Javob kutilayotganda foydalanuvchi boshqa bo'limga o'tgan bo'lsa, uning holati buzilmaydi
    if await state.get_state() in (None, Ai.chat.state):
        turns = [*history, {"role": "user", "content": text}, {"role": "assistant", "content": answer[:4000]}]
        await state.set_state(Ai.chat)
        await state.set_data({"ai": turns[-HISTORY:]})


@fallback_router.message()
async def not_text(message: Message, user: BotUser) -> None:
    await message.answer(t(user.lang, "text_only"), reply_markup=main_menu(user.lang, user.is_admin))


@fallback_router.callback_query()
async def old_button(callback: CallbackQuery, user: BotUser) -> None:
    await callback.answer(t(user.lang, "outdated"), show_alert=True)
