"""Xabar yuborish yordamchilari."""
from aiogram.exceptions import TelegramBadRequest
from aiogram.types import CallbackQuery, InlineKeyboardMarkup, Message


async def show(event: Message | CallbackQuery, text: str, markup: InlineKeyboardMarkup | None = None) -> None:
    """Tugma bosilganda o'sha xabarni yangilaydi, aks holda yangi xabar yuboradi."""
    if isinstance(event, Message):
        await event.answer(text, reply_markup=markup)
        return
    if isinstance(event.message, Message):
        try:
            await event.message.edit_text(text, reply_markup=markup)
            return
        except TelegramBadRequest as err:
            if "not modified" in str(err):
                return
    # Xabar juda eski yoki tahrirlab bo'lmaydi
    await event.bot.send_message(event.from_user.id, text, reply_markup=markup)
