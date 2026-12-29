"""/start buyrug'i — muhit ishlayotganini tekshirish uchun."""
from aiogram import Router
from aiogram.filters import CommandStart
from aiogram.types import Message

from keyboards.main_menu import empty_keyboard
from services.api_client import BackendClient

router = Router(name="start")


@router.message(CommandStart())
async def cmd_start(message: Message, api: BackendClient) -> None:
    backend_ok = await api.health()
    status = "✅ ulangan" if backend_ok else "⚠️ ulanmagan"
    await message.answer(
        "PremiumMarket botiga xush kelibsiz!\n\n"
        f"Backend holati: {status}",
        reply_markup=empty_keyboard,
    )
