from aiogram import F, Router

from middlewares.user import UserMiddleware

# AI yordamchi (ai.py) vaqtincha ulanmagan
from . import admin, fallback, login, orders, shop, start, support


def get_routers() -> list[Router]:
    # Do'kon qismi faqat shaxsiy chatda ishlaydi
    app = Router(name="app")
    app.message.filter(F.chat.type == "private")
    users = UserMiddleware()
    app.message.outer_middleware(users)
    app.callback_query.outer_middleware(users)

    # Tartib muhim: menyu tugmalari va buyruqlar matn kutayotgan holatlardan oldin tekshiriladi
    menus = [start.router, shop.router, orders.router, support.router, admin.router]
    inputs = [shop.input_router, support.input_router, admin.input_router]
    app.include_routers(*menus, *inputs, fallback.router)

    # login birinchi: /start login_... deep-link oddiy /start dan oldin tekshiriladi
    return [login.router, app]
