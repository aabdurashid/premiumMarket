"""Buyurtmalarim: ro'yxat, tafsilot, bekor qilish."""
from aiogram import F, Router
from aiogram.filters import Command
from aiogram.fsm.context import FSMContext
from aiogram.types import CallbackQuery, Message

from keyboards.inline import Orders, Shop, back, pager, rows
from middlewares.user import BotUser
from services.api_client import UserApi
from utils.format import money, order_card, pack, unpack
from utils.messages import show
from utils.texts import t, variants

router = Router(name="orders")


async def show_list(event: Message | CallbackQuery, page: int, user: BotUser, shop: UserApi) -> None:
    orders, meta = await shop.orders(page)
    if not orders:
        await show(event, t(user.lang, "no_orders"), rows([(t(user.lang, "m_shop"), Shop(view="cats"))]))
        return
    buttons: list = [
        (f"{o['orderNumber']} · {money(o['totalAmount'], o['currency'], user.lang)} · {t(user.lang, 's_' + o['status'])}",
         Orders(action="view", id=pack(o["id"]), page=page))
        for o in orders
    ]
    nav = pager(page, meta["pages"], lambda p: Orders(action="list", page=p))
    if nav:
        buttons.append(nav)
    await show(event, t(user.lang, "my_orders", total=meta["total"]), rows(buttons))


@router.message(Command("orders"))
@router.message(F.text.in_(variants("m_orders")))
async def my_orders(message: Message, state: FSMContext, user: BotUser, shop: UserApi) -> None:
    await state.clear()
    await show_list(message, 1, user, shop)


@router.callback_query(Orders.filter(F.action == "list"))
async def change_page(callback: CallbackQuery, callback_data: Orders, user: BotUser, shop: UserApi) -> None:
    await show_list(callback, callback_data.page, user, shop)
    await callback.answer()


async def show_order(callback: CallbackQuery, order: dict, page: int, user: BotUser) -> None:
    buttons: list = [back(user.lang, Orders(action="list", page=page))]
    if order["status"] in ("NEW", "AWAITING_PAYMENT") and order["paymentStatus"] != "PAID":
        buttons.insert(0, (t(user.lang, "cancel_order"), Orders(action="ask", id=pack(order["id"]), page=page)))
    await show(callback, order_card(order, user.lang), rows(buttons))


@router.callback_query(Orders.filter(F.action == "view"))
async def view_order(callback: CallbackQuery, callback_data: Orders, user: BotUser, shop: UserApi) -> None:
    await show_order(callback, await shop.order(unpack(callback_data.id)), callback_data.page, user)
    await callback.answer()


@router.callback_query(Orders.filter(F.action == "ask"))
async def ask_cancel(callback: CallbackQuery, callback_data: Orders, user: BotUser, shop: UserApi) -> None:
    order = await shop.order(unpack(callback_data.id))
    await show(
        callback,
        t(user.lang, "cancel_sure", number=order["orderNumber"]),
        rows([
            (t(user.lang, "yes_cancel"), callback_data.model_copy(update={"action": "cancel"})),
            back(user.lang, callback_data.model_copy(update={"action": "view"})),
        ]),
    )
    await callback.answer()


@router.callback_query(Orders.filter(F.action == "cancel"))
async def cancel_order(callback: CallbackQuery, callback_data: Orders, user: BotUser, shop: UserApi) -> None:
    order = await shop.cancel_order(unpack(callback_data.id))
    await show_order(callback, order, callback_data.page, user)
    await callback.answer(t(user.lang, "s_CANCELLED"))
