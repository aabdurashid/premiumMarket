from aiogram import Router

from . import login, start


def get_routers() -> list[Router]:
    # login birinchi: /start login_... deep-link oddiy /start dan oldin tekshiriladi
    return [login.router, start.router]
