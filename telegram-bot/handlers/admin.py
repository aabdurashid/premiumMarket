"""Administrator bo'limi. Tugmalar faqat adminlarga ko'rinadi, huquqni baribir backend tekshiradi."""
from html import escape
from typing import Any

from aiogram import F, Router
from aiogram.filters import Command, Filter
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import CallbackQuery, Message, TelegramObject

from handlers.support import history
from keyboards.inline import AdminMenu, AdminOrder, AdminOrders, AdminSupport, back, pager, rows
from middlewares.user import BotUser
from services.api_client import UserApi
from utils.format import money, order_card, pack, unpack
from utils.messages import show
from utils.texts import t, variants


class IsAdmin(Filter):
    async def __call__(self, event: TelegramObject, user: BotUser) -> bool:
        return user.is_admin


router = Router(name="admin")
router.message.filter(IsAdmin())
router.callback_query.filter(IsAdmin())
input_router = Router(name="admin_input")
input_router.message.filter(IsAdmin())


class AdminInput(StatesGroup):
    reject_reason = State()
    reply = State()


# ───────────── Menyu va statistika ─────────────


async def show_menu(event: Message | CallbackQuery, user: BotUser, shop: UserApi) -> None:
    s = await shop.admin_stats()
    by = s["byStatus"]
    lang = user.lang
    await show(
        event,
        t(lang, "admin_menu", new=by.get("NEW", 0), processing=by.get("PROCESSING", 0), support=s["openSupport"]),
        rows([
            [(t(lang, "s_NEW"), AdminOrders(status="NEW")), (t(lang, "s_PROCESSING"), AdminOrders(status="PROCESSING"))],
            (t(lang, "a_all"), AdminOrders(status="ALL")),
            [(t(lang, "a_support"), AdminSupport(action="list")), (t(lang, "a_stats"), AdminMenu(view="stats"))],
        ]),
    )


@router.message(Command("admin"))
@router.message(F.text.in_(variants("m_admin")))
async def open_admin(message: Message, state: FSMContext, user: BotUser, shop: UserApi) -> None:
    await state.clear()
    await show_menu(message, user, shop)


@router.callback_query(AdminMenu.filter(F.view.in_({"menu", "cancel"})))
async def back_to_menu(callback: CallbackQuery, state: FSMContext, user: BotUser, shop: UserApi) -> None:
    await state.clear()
    await show_menu(callback, user, shop)
    await callback.answer()


@router.callback_query(AdminMenu.filter(F.view == "stats"))
async def stats(callback: CallbackQuery, user: BotUser, shop: UserApi) -> None:
    s = await shop.admin_stats()
    order = ("NEW", "AWAITING_PAYMENT", "PAID", "PROCESSING", "COMPLETED", "REJECTED", "CANCELLED")
    lines = "\n".join(f"{t(user.lang, 's_' + k)}: {s['byStatus'][k]}" for k in order if k in s["byStatus"])
    text = t(user.lang, "a_stats_text", customers=s["customers"], orders=s["orders"], last24h=s["ordersLast24h"], statuses=lines)
    await show(callback, text, rows([back(user.lang, AdminMenu(view="menu"))]))
    await callback.answer()


# ───────────── Buyurtmalar ─────────────


@router.callback_query(AdminOrders.filter())
async def list_orders(callback: CallbackQuery, callback_data: AdminOrders, user: BotUser, shop: UserApi) -> None:
    status, page, lang = callback_data.status, callback_data.page, user.lang
    orders, meta = await shop.admin_orders(page, None if status == "ALL" else status)
    title = t(lang, "a_all") if status == "ALL" else t(lang, f"s_{status}")
    buttons: list = [
        (f"{o['orderNumber']} · {money(o['totalAmount'], o['currency'], lang)}"
         + (f" · {t(lang, 's_' + o['status'])}" if status == "ALL" else f" · {customer_name(o['customer'])}"),
         AdminOrder(action="view", id=pack(o["id"])))
        for o in orders
    ]
    nav = pager(page, meta["pages"], lambda p: AdminOrders(status=status, page=p))
    if nav:
        buttons.append(nav)
    text = t(lang, "a_orders", title=title, total=meta["total"])
    if not orders:
        text += "\n\n" + t(lang, "a_empty")
    await show(callback, text, rows([*buttons, back(lang, AdminMenu(view="menu"))]))
    await callback.answer()


def customer_name(c: dict[str, Any]) -> str:
    return " ".join(x for x in (c["firstName"], c["lastName"]) if x) or c["username"] or c["telegramId"]


def customer_link(c: dict[str, Any]) -> str:
    link = f'<a href="tg://user?id={c["telegramId"]}">{escape(customer_name(c))}</a>'
    username = f" @{escape(c['username'])}" if c["username"] else ""
    return f"{link}{username} (<code>{c['telegramId']}</code>)"


async def show_order(event: Message | CallbackQuery, o: dict[str, Any], user: BotUser) -> None:
    lang, oid = user.lang, pack(o["id"])
    actions = {"PROCESSING": ("a_take", "take"), "COMPLETED": ("a_complete", "ask"), "REJECTED": ("a_reject", "reject")}
    buttons: list = [
        (t(lang, actions[s][0]), AdminOrder(action=actions[s][1], id=oid)) for s in o["allowedStatuses"] if s in actions
    ]
    text = f"{order_card(o, lang)}\n\n{t(lang, 'a_customer', customer_html=customer_link(o['customer']))}"
    await show(event, text, rows([*buttons, back(lang, AdminMenu(view="menu"))]))


@router.callback_query(AdminOrder.filter(F.action == "view"))
async def view_order(callback: CallbackQuery, callback_data: AdminOrder, state: FSMContext, user: BotUser, shop: UserApi) -> None:
    await state.clear()
    await show_order(callback, await shop.admin_order(unpack(callback_data.id)), user)
    await callback.answer()


STATUS = {"take": "PROCESSING", "done": "COMPLETED", "reject0": "REJECTED"}


@router.callback_query(AdminOrder.filter(F.action.in_(set(STATUS))))
async def set_status(callback: CallbackQuery, callback_data: AdminOrder, state: FSMContext, user: BotUser, shop: UserApi) -> None:
    order = await shop.admin_set_status(unpack(callback_data.id), STATUS[callback_data.action])
    await state.clear()
    await show_order(callback, order, user)
    await callback.answer(t(user.lang, "a_status_saved"))


@router.callback_query(AdminOrder.filter(F.action == "ask"))
async def ask_complete(callback: CallbackQuery, callback_data: AdminOrder, user: BotUser, shop: UserApi) -> None:
    o = await shop.admin_order(unpack(callback_data.id))
    text = t(user.lang, "a_complete_sure", number=o["orderNumber"], payment=t(user.lang, f"p_{o['paymentStatus']}"))
    await show(callback, text, rows([
        (t(user.lang, "a_complete"), AdminOrder(action="done", id=callback_data.id)),
        back(user.lang, AdminOrder(action="view", id=callback_data.id)),
    ]))
    await callback.answer()


@router.callback_query(AdminOrder.filter(F.action == "reject"))
async def ask_reason(callback: CallbackQuery, callback_data: AdminOrder, state: FSMContext, user: BotUser, shop: UserApi) -> None:
    o = await shop.admin_order(unpack(callback_data.id))
    await state.set_state(AdminInput.reject_reason)
    await state.set_data({"order_id": o["id"]})
    await show(callback, t(user.lang, "a_reject_ask", number=o["orderNumber"]), rows([
        (t(user.lang, "a_no_reason"), AdminOrder(action="reject0", id=callback_data.id)),
        back(user.lang, AdminOrder(action="view", id=callback_data.id)),
    ]))
    await callback.answer()


@input_router.message(AdminInput.reject_reason)
async def got_reason(message: Message, state: FSMContext, user: BotUser, shop: UserApi) -> None:
    reason = (message.text or "").strip()
    if not reason or len(reason) > 500:
        await message.answer(t(user.lang, "too_long", max=500) if reason else t(user.lang, "text_only"))
        return
    order_id = (await state.get_data())["order_id"]
    await state.clear()
    order = await shop.admin_set_status(order_id, "REJECTED", reason)
    await message.answer(t(user.lang, "a_status_saved"))
    await show_order(message, order, user)


# ───────────── Murojaatlar ─────────────


async def show_conversations(callback: CallbackQuery, page: int, user: BotUser, shop: UserApi) -> None:
    items, meta = await shop.admin_support_list(page)
    lang = user.lang
    buttons: list = []
    for c in items:
        last = c["messages"][-1] if c["messages"] else None
        mark = "🔴 " if last and last["fromCustomer"] else ""  # javob kutmoqda
        preview = " ".join(last["text"].split())[:30] if last else ""
        buttons.append((f"{mark}{c['customer']['name']}: {preview}", AdminSupport(action="view", id=pack(c["id"]))))
    nav = pager(page, meta["pages"], lambda p: AdminSupport(action="list", page=p))
    if nav:
        buttons.append(nav)
    text = t(lang, "a_orders", title=t(lang, "a_support"), total=meta["total"])
    if not items:
        text += "\n\n" + t(lang, "a_empty")
    await show(callback, text, rows([*buttons, back(lang, AdminMenu(view="menu"))]))


@router.callback_query(AdminSupport.filter(F.action == "list"))
async def list_conversations(callback: CallbackQuery, callback_data: AdminSupport, user: BotUser, shop: UserApi) -> None:
    await show_conversations(callback, callback_data.page, user, shop)
    await callback.answer()


@router.callback_query(AdminSupport.filter(F.action == "view"))
async def view_conversation(callback: CallbackQuery, callback_data: AdminSupport, state: FSMContext, user: BotUser, shop: UserApi) -> None:
    await state.clear()
    c = await shop.admin_support(unpack(callback_data.id))
    name = c["customer"]["name"]
    text = f"💬 <b>{escape(name)}</b> (<code>{c['customer']['telegramId']}</code>)\n\n" + history(
        c["messages"], name, t(user.lang, "operator"), last=7
    )
    buttons: list = [(t(user.lang, "write_reply"), AdminSupport(action="reply", id=callback_data.id))]
    if c["status"] == "OPEN":
        buttons.append((t(user.lang, "a_close"), AdminSupport(action="close", id=callback_data.id)))
    await show(callback, text, rows([*buttons, back(user.lang, AdminSupport(action="list"))]))
    await callback.answer()


@router.callback_query(AdminSupport.filter(F.action == "reply"))
async def ask_reply(callback: CallbackQuery, callback_data: AdminSupport, state: FSMContext, user: BotUser, shop: UserApi) -> None:
    c = await shop.admin_support(unpack(callback_data.id))
    await state.set_state(AdminInput.reply)
    await state.set_data({"conversation_id": c["id"]})
    await callback.bot.send_message(
        user.telegram_id,
        t(user.lang, "a_reply_ask", name=c["customer"]["name"]),
        reply_markup=rows([(t(user.lang, "cancel"), AdminMenu(view="cancel"))]),
    )
    await callback.answer()


@input_router.message(AdminInput.reply)
async def send_reply(message: Message, state: FSMContext, user: BotUser, shop: UserApi) -> None:
    text = (message.text or "").strip()
    if not text or len(text) > 2000:
        await message.answer(t(user.lang, "too_long", max=2000) if text else t(user.lang, "text_only"))
        return
    conversation_id = (await state.get_data())["conversation_id"]
    await shop.admin_reply(conversation_id, text)
    await state.clear()
    await message.answer(
        t(user.lang, "a_reply_sent"),
        reply_markup=rows([(t(user.lang, "a_open_chat"), AdminSupport(action="view", id=pack(conversation_id)))]),
    )


@router.callback_query(AdminSupport.filter(F.action == "close"))
async def close(callback: CallbackQuery, callback_data: AdminSupport, user: BotUser, shop: UserApi) -> None:
    await shop.admin_close(unpack(callback_data.id))
    await callback.answer(t(user.lang, "a_closed"))
    await show_conversations(callback, 1, user, shop)
