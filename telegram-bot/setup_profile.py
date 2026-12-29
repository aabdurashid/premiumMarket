"""
Bot profilini sozlaydi: rasm va tavsiflar (3 tilda). BIR MARTA, qo'lda ishga tushiriladi:

    .venv\\Scripts\\python.exe setup_profile.py

Diqqat: botning hozirgi rasmi va tavsifi almashadi. Bot nomi o'zgarmaydi.
"""
import asyncio

from aiogram import Bot
from aiogram.types import FSInputFile, InputProfilePhotoStatic

from config.settings import load_settings
from utils.covers import ASSETS
from utils.texts import LANGS, t


async def main() -> None:
    async with Bot(token=load_settings().bot_token) as bot:
        for lang in LANGS:
            # til kodisiz — qolgan barcha tillar uchun (o'zbekcha)
            for code in (lang, None) if lang == "uz" else (lang,):
                await bot.set_my_short_description(t(lang, "profile_short"), language_code=code)
                await bot.set_my_description(t(lang, "profile_long"), language_code=code)
        await bot.set_my_profile_photo(InputProfilePhotoStatic(photo=FSInputFile(ASSETS / "avatar.jpg")))
        me = await bot.me()
        print(f"Tayyor: @{me.username} profili yangilandi")


if __name__ == "__main__":
    asyncio.run(main())
