"""Saytga Telegram orqali kirish: /start login_<token> deep-link."""
import re

from aiogram import F, Router
from aiogram.filters import CommandObject, CommandStart
from aiogram.types import CallbackQuery, Message, User

from keyboards.login import LoginCallback, login_confirm_keyboard
from keyboards.main_menu import main_menu
from middlewares.user import BotUser
from services.api_client import BackendClient, BackendError
from utils.messages import show
from utils.texts import t

router = Router(name="login")

TOKEN_RE = re.compile(r"^login_([A-Za-z0-9_-]{16,64})$")

# Javob berilgan so'rovlar (bir martalik tokenlar)
_answered: set[str] = set()

# Backend javobi -> matn kaliti (utils/texts.py)
RESULT_TEXT = {
    "CONFIRMED": "login_confirmed",
    "REJECTED": "login_rejected",
    "EXPIRED": "login_expired",
    "NOT_FOUND": "login_not_found",
    "BLOCKED": "e_denied",
}


def telegram_user_payload(user: User) -> dict:
    return {
        "id": user.id,
        "username": user.username,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "language_code": user.language_code,
    }


@router.message(CommandStart(deep_link=True, magic=F.args.regexp(TOKEN_RE)))
async def start_login(message: Message, command: CommandObject, user: BotUser) -> None:
    token = TOKEN_RE.match(command.args or "").group(1)
    await message.answer(t(user.lang, "login_ask"), reply_markup=login_confirm_keyboard(token, user.lang))


@router.callback_query(LoginCallback.filter())
async def confirm_login(callback: CallbackQuery, callback_data: LoginCallback, api: BackendClient, user: BotUser) -> None:
    # Tugma ikki marta bosilsa, "kirdingiz" xabari "muddati tugagan" ga almashib qolmasin
    if callback_data.token in _answered:
        await callback.answer()
        return
    if len(_answered) > 1000:
        _answered.clear()
    _answered.add(callback_data.token)
    try:
        result = await api.confirm_login(
            callback_data.token, telegram_user_payload(callback.from_user), callback_data.action == "ok"
        )
    except BackendError:
        _answered.discard(callback_data.token)  # qayta urinish mumkin
        raise  # xatoni UserMiddleware foydalanuvchi tilida ko'rsatadi
    await callback.answer()
    await show(callback, t(user.lang, RESULT_TEXT.get(result, "login_not_found")))
    if result != "BLOCKED":
        # Botga birinchi marta kelgan mijoz /start yozmasdan ham foydalana olsin
        text = "login_menu" if result == "CONFIRMED" else "menu"
        await callback.bot.send_message(
            user.telegram_id, t(user.lang, text), reply_markup=main_menu(user.lang, user.is_admin)
        )
