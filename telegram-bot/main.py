"""PremiumMarket Telegram bot — kirish nuqtasi."""
import asyncio
import logging

from aiogram import Bot, Dispatcher

from config.settings import load_settings
from handlers import get_routers
from services.api_client import BackendClient


async def main() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )
    settings = load_settings()

    bot = Bot(token=settings.bot_token)
    api = BackendClient(settings.backend_api_url, settings.bot_api_secret)

    dp = Dispatcher()
    dp["api"] = api  # handlerlarga `api` argumenti sifatida uzatiladi
    dp.include_routers(*get_routers())

    try:
        logging.info("Bot ishga tushdi. Backend: %s", settings.backend_api_url)
        await dp.start_polling(bot)
    finally:
        await api.close()
        await bot.session.close()


if __name__ == "__main__":
    asyncio.run(main())
