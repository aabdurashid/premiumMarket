"""Saytga Telegram orqali kirish: /start login_<token> deep-link."""
import logging
import re

from aiogram import F, Router
from aiogram.filters import CommandObject, CommandStart
from aiogram.types import CallbackQuery, Message, User

from keyboards.login import LoginCallback, login_confirm_keyboard
from services.api_client import BackendClient, BackendError

router = Router(name="login")
log = logging.getLogger(__name__)

TOKEN_RE = re.compile(r"^login_([A-Za-z0-9_-]{16,64})$")

RESULT_TEXT = {
    "CONFIRMED": "✅ Saytga muvaffaqiyatli kirdingiz!\n\nBrauzerga qayting — sahifa o‘zi yangilanadi.",
    "REJECTED": "❌ Kirish bekor qilindi.",
    "EXPIRED": "⌛ Bu havolaning muddati tugagan yoki u allaqachon ishlatilgan.\nSaytda qaytadan «Telegram orqali kirish» tugmasini bosing.",
    "NOT_FOUND": "⚠️ Kirish so‘rovi topilmadi. Saytda qaytadan urinib ko‘ring.",
    "BLOCKED": "🚫 Hisobingiz bloklangan. Administrator bilan bog‘laning.",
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
async def start_login(message: Message, command: CommandObject) -> None:
    token = TOKEN_RE.match(command.args or "").group(1)
    await message.answer(
        "🔐 <b>PremiumMarket saytiga kirish</b>\n\n"
        "Saytga shu Telegram hisobingiz bilan kirmoqchimisiz?\n\n"
        "⚠️ Agar siz hozir saytda «Telegram orqali kirish» tugmasini bosmagan bo‘lsangiz, "
        "<b>tasdiqlamang</b> — havolani sizga boshqa odam yuborgan bo‘lishi mumkin.",
        reply_markup=login_confirm_keyboard(token),
        parse_mode="HTML",
    )


@router.callback_query(LoginCallback.filter())
async def confirm_login(callback: CallbackQuery, callback_data: LoginCallback, api: BackendClient) -> None:
    approve = callback_data.action == "ok"
    try:
        result = await api.confirm_login(
            callback_data.token, telegram_user_payload(callback.from_user), approve
        )
    except BackendError as err:
        log.error("Login tasdiqlashda xato: %s", err)
        await callback.answer("Server bilan bog‘lanib bo‘lmadi. Birozdan keyin urinib ko‘ring.", show_alert=True)
        return

    text = RESULT_TEXT.get(result, RESULT_TEXT["NOT_FOUND"])
    if isinstance(callback.message, Message):
        await callback.message.edit_text(text)
    await callback.answer()
