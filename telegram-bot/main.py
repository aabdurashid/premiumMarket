"""PremiumMarket Telegram bot — kirish nuqtasi."""
import asyncio
import logging
from contextlib import suppress

from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.types import BotCommand

from config.settings import load_settings
from handlers import get_routers
from services.api_client import BackendClient
from services.notifier import Notifier
from utils.texts import LANGS, t


def build_dispatcher(api: BackendClient) -> Dispatcher:
    dp = Dispatcher()
    dp["api"] = api  # handlerlarga `api` argumenti sifatida uzatiladi
    dp.include_routers(*get_routers())
    return dp


async def set_commands(bot: Bot) -> None:
    for lang in LANGS:
        commands = [BotCommand(command=c, description=t(lang, f"c_{c}")) for c in ("start", "shop", "orders", "support", "lang")]
        await bot.set_my_commands(commands, language_code=lang)
        if lang == "uz":  # boshqa tillar uchun standart
            await bot.set_my_commands(commands)


async def main() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )
    settings = load_settings()

    bot = Bot(token=settings.bot_token, default=DefaultBotProperties(parse_mode="HTML"))
    api = BackendClient(settings.backend_api_url, settings.bot_api_secret)
    dp = build_dispatcher(api)

    if not await api.health():
        logging.warning("Backend javob bermayapti: %s. Avval backendni ishga tushiring.", settings.backend_api_url)
    await set_commands(bot)
    notifier = asyncio.create_task(Notifier(bot, api).run())
    try:
        logging.info("Bot ishga tushdi. Backend: %s", settings.backend_api_url)
        await dp.start_polling(bot)
    finally:
        notifier.cancel()
        with suppress(asyncio.CancelledError):
            await notifier
        await api.close()
        await bot.session.close()


if __name__ == "__main__":
    asyncio.run(main())
