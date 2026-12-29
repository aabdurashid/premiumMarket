"""Katalog va buyurtma berish. To'lov bosqichi hali yo'q: buyurtma NEW holatida yaratiladi."""
import re
import secrets
from decimal import Decimal
from html import escape
from typing import Any

from aiogram import F, Router
from aiogram.filters import Command
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import CallbackQuery, Message

from keyboards.inline import Draft, Orders, Shop, Variant, back, rows
from middlewares.user import BotUser
from services.api_client import BackendError, UserApi
from utils.format import details_text, money, number, pack, unpack
from utils.messages import show
from utils.texts import t, variants

router = Router(name="shop")
# Matn kutayotgan holatlar: barcha menyu tugmalaridan keyin tekshiriladi
input_router = Router(name="shop_input")


class Buy(StatesGroup):
    amount = State()
    field = State()
    confirm = State()


# ───────────── Katalog ─────────────


async def show_categories(event: Message | CallbackQuery, user: BotUser, shop: UserApi) -> None:
    cats = [c for c in await shop.categories() if c["productsCount"] > 0]
    if not cats:
        await show(event, t(user.lang, "empty_shop"))
        return
    await show(event, t(user.lang, "categories"), rows([(c["name"], Shop(view="cat", id=pack(c["id"]))) for c in cats]))


@router.message(Command("shop"))
@router.message(F.text.in_(variants("m_shop")))
async def open_shop(message: Message, state: FSMContext, user: BotUser, shop: UserApi) -> None:
    await state.clear()
    await show_categories(message, user, shop)


@router.callback_query(Shop.filter(F.view == "cats"))
async def back_to_categories(callback: CallbackQuery, state: FSMContext, user: BotUser, shop: UserApi) -> None:
    await state.clear()
    await show_categories(callback, user, shop)
    await callback.answer()


@router.callback_query(Shop.filter(F.view == "cat"))
async def open_category(callback: CallbackQuery, callback_data: Shop, user: BotUser, shop: UserApi) -> None:
    products = await shop.products(unpack(callback_data.id))
    if len(products) == 1:  # bitta mahsulot bo'lsa, ortiqcha bosqich shart emas
        await show_product(callback, products[0]["id"], user, shop)
    elif not products:
        await show(callback, t(user.lang, "empty_shop"), rows([back(user.lang, Shop(view="cats"))]))
    else:
        buttons = [
            (f"{p['name']} — {t(user.lang, 'from_price', price=money(p['fromPrice'], p['currency'], user.lang))}",
             Shop(view="prod", id=pack(p["id"])))
            for p in products
        ]
        await show(callback, t(user.lang, "choose_product"), rows([*buttons, back(user.lang, Shop(view="cats"))]))
    await callback.answer()


async def show_product(event: CallbackQuery, product_id: str, user: BotUser, shop: UserApi) -> None:
    p = await shop.product(product_id)
    pid = pack(p["id"])
    buttons: list = [
        (f"{v['name']} — {money(v['price'], v['currency'], user.lang)}", Variant(product=pid, variant=pack(v["id"])))
        for v in p["variants"]
    ]
    custom = p["customQuantity"]
    if custom and custom["unitPrice"]:
        lo, hi = limits(custom)
        buttons.append((t(user.lang, "custom", min=number(lo), max=number(hi)), Shop(view="amount", id=pid)))
    description = (p["description"] or p["shortDescription"] or "")[:1500]
    text = f"<b>{escape(p['name'])}</b>\n\n{escape(description)}\n\n{t(user.lang, 'choose_variant')}"
    await show(event, text, rows([*buttons, back(user.lang, Shop(view="cats"))]))


@router.callback_query(Shop.filter(F.view == "prod"))
async def open_product(callback: CallbackQuery, callback_data: Shop, user: BotUser, shop: UserApi) -> None:
    await show_product(callback, unpack(callback_data.id), user, shop)
    await callback.answer()


# ───────────── Buyurtma ─────────────


def limits(custom: dict[str, Any]) -> tuple[int, int]:
    return custom["min"] or 1, custom["max"] or 1_000_000


def new_draft(product: dict[str, Any]) -> dict[str, Any]:
    return {
        "nonce": secrets.token_urlsafe(6),
        "product_id": product["id"],
        "product_name": product["name"],
        "fields": product["requiredFields"],
        "details": {},
    }


@router.callback_query(Variant.filter())
async def choose_variant(
    callback: CallbackQuery, callback_data: Variant, state: FSMContext, user: BotUser, shop: UserApi
) -> None:
    p = await shop.product(unpack(callback_data.product))
    variant = next((v for v in p["variants"] if v["id"] == unpack(callback_data.variant)), None)
    if variant is None:
        await callback.answer(t(user.lang, "e_notfound"), show_alert=True)
        return
    draft = new_draft(p) | {
        "variant_id": variant["id"],
        "option": variant["name"],
        "total": variant["price"],
        "currency": variant["currency"],
    }
    await state.set_data(draft)
    await callback.answer()
    await next_step(callback, state, user)


@router.callback_query(Shop.filter(F.view == "amount"))
async def ask_amount(callback: CallbackQuery, callback_data: Shop, state: FSMContext, user: BotUser, shop: UserApi) -> None:
    p = await shop.product(unpack(callback_data.id))
    custom = p["customQuantity"]
    if not custom or not custom["unitPrice"]:
        await callback.answer(t(user.lang, "e_notfound"), show_alert=True)
        return
    lo, hi = limits(custom)
    draft = new_draft(p) | {"unit_price": custom["unitPrice"], "currency": "UZS", "min": lo, "max": hi}
    await state.set_state(Buy.amount)
    await state.set_data(draft)
    text = t(user.lang, "ask_amount", product=p["name"], min=number(lo), max=number(hi), price=money(custom["unitPrice"], "UZS", user.lang))
    await show(callback, text, rows([(t(user.lang, "cancel"), Draft(action="no", nonce=draft["nonce"]))]))
    await callback.answer()


@input_router.message(Buy.amount)
async def got_amount(message: Message, state: FSMContext, user: BotUser) -> None:
    d = await state.get_data()
    raw = re.sub(r"\s", "", message.text or "")
    amount = int(raw) if re.fullmatch(r"[0-9]{1,9}", raw) else 0
    if not d["min"] <= amount <= d["max"]:
        await message.answer(t(user.lang, "bad_amount", min=number(d["min"]), max=number(d["max"])))
        return
    await state.update_data(
        amount=amount,
        option=t(user.lang, "pcs", n=number(amount)),
        total=str(Decimal(d["unit_price"]) * amount),
    )
    await next_step(message, state, user)


async def next_step(event: Message | CallbackQuery, state: FSMContext, user: BotUser) -> None:
    """Keyingi so'ralmagan maydonni so'raydi; hammasi bo'lsa xulosani ko'rsatadi."""
    d = await state.get_data()
    no = (t(user.lang, "cancel"), Draft(action="no", nonce=d["nonce"]))
    field = next((f for f in d["fields"] if f["key"] not in d["details"]), None)
    if field:
        await state.set_state(Buy.field)
        buttons: list = [no]
        if field["key"] == "recipient_username" and user.username:
            buttons = [
                (t(user.lang, "myself", username=f"@{user.username}"), Draft(action="me", nonce=d["nonce"])),
                (t(user.lang, "other_user"), Draft(action="other", nonce=d["nonce"])),
                no,
            ]
        text = f"<b>{escape(field['label'])}</b>\n{escape(field['hint'])}\n\n✏️ {escape(field['placeholder'])}"
        await show(event, text, rows(buttons))
        return

    await state.set_state(Buy.confirm)
    details = details_text(d["details"], user.lang)
    text = t(
        user.lang,
        "summary",
        product=d["product_name"],
        option=d["option"],
        details_html=f"{details}\n" if details else "",
        total=money(d["total"], d["currency"], user.lang),
    )
    await show(event, text, rows([(t(user.lang, "confirm"), Draft(action="ok", nonce=d["nonce"])), no]))


async def save_field(event: Message | CallbackQuery, value: str, state: FSMContext, user: BotUser) -> bool:
    d = await state.get_data()
    field = next(f for f in d["fields"] if f["key"] not in d["details"])
    if not re.fullmatch(field["pattern"], value):
        await event.bot.send_message(user.telegram_id, f"❗️ {escape(field['error'])}")
        return False
    await state.update_data(details=d["details"] | {field["key"]: value})
    await next_step(event, state, user)
    return True


@input_router.message(Buy.field)
async def got_field(message: Message, state: FSMContext, user: BotUser) -> None:
    await save_field(message, (message.text or "").strip()[:256], state, user)


async def current_draft(callback: CallbackQuery, data: Draft, state: FSMContext, user: BotUser) -> dict[str, Any] | None:
    d = await state.get_data()
    if d.get("nonce") == data.nonce:
        return d
    await callback.answer(t(user.lang, "outdated"), show_alert=True)
    return None


@router.callback_query(Draft.filter(F.action == "me"), Buy.field)
async def for_myself(callback: CallbackQuery, callback_data: Draft, state: FSMContext, user: BotUser) -> None:
    if await current_draft(callback, callback_data, state, user) and user.username:
        await save_field(callback, f"@{user.username}", state, user)
        await callback.answer()


@router.callback_query(Draft.filter(F.action == "other"), Buy.field)
async def for_other(callback: CallbackQuery, callback_data: Draft, state: FSMContext, user: BotUser) -> None:
    """Holat o'zgarmaydi: keyingi yozilgan matnni got_field username sifatida qabul qiladi."""
    if await current_draft(callback, callback_data, state, user):
        nonce = callback_data.nonce
        buttons = [back(user.lang, Draft(action="back", nonce=nonce)), (t(user.lang, "cancel"), Draft(action="no", nonce=nonce))]
        await show(callback, t(user.lang, "ask_other"), rows(buttons))
        await callback.answer()


@router.callback_query(Draft.filter(F.action == "back"), Buy.field)
async def back_to_field(callback: CallbackQuery, callback_data: Draft, state: FSMContext, user: BotUser) -> None:
    if await current_draft(callback, callback_data, state, user):
        await next_step(callback, state, user)
        await callback.answer()


@router.callback_query(Draft.filter(F.action == "no"))
async def cancel_draft(callback: CallbackQuery, callback_data: Draft, state: FSMContext, user: BotUser) -> None:
    if await current_draft(callback, callback_data, state, user):
        await state.clear()
        await show(callback, t(user.lang, "cancelled"), rows([(t(user.lang, "m_shop"), Shop(view="cats"))]))
        await callback.answer()


@router.callback_query(Draft.filter(F.action == "ok"), Buy.confirm)
async def confirm(callback: CallbackQuery, callback_data: Draft, state: FSMContext, user: BotUser, shop: UserApi) -> None:
    d = await current_draft(callback, callback_data, state, user)
    if d is None:
        return
    # So'rovdan OLDIN tozalanadi: tugma ikki marta bosilsa ham buyurtma bitta bo'ladi
    await state.clear()
    item: dict[str, Any] = {"productId": d["product_id"], "details": d["details"]}
    if "variant_id" in d:
        item["variantId"] = d["variant_id"]
    else:
        item["customAmount"] = d["amount"]

    again = rows([(t(user.lang, "m_shop"), Shop(view="cats"))])
    try:
        order = await shop.create_order(item)
    except BackendError as err:
        if err.status != 400:
            raise
        details = err.details if isinstance(err.details, list) else []
        errors = "\n".join(f"• {e['message']}" for e in details if e.get("message")) or str(err)
        await show(callback, t(user.lang, "order_failed", errors=errors), again)
        await callback.answer()
        return
    text = t(user.lang, "ordered", number=order["orderNumber"], total=money(order["totalAmount"], order["currency"], user.lang))
    await show(callback, text, rows([(t(user.lang, "view_order"), Orders(action="view", id=pack(order["id"])))]))
    await callback.answer()
