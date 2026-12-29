"""Pul, sana va qisqa ID formatlari."""
import base64
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from html import escape
from typing import Any
from uuid import UUID

from utils.texts import has, t

TASHKENT = timezone(timedelta(hours=5))
_UZS = {"uz": "so'm", "ru": "сум", "en": "UZS"}


def number(value: int | str | Decimal) -> str:
    d = Decimal(value)
    return (f"{d:,.0f}" if d == d.to_integral_value() else f"{d:,.2f}").replace(",", " ")


def money(value: str | Decimal, currency: str, lang: str) -> str:
    return f"{number(value)} {_UZS.get(lang, 'UZS') if currency == 'UZS' else currency}"


def date(iso: str) -> str:
    return datetime.fromisoformat(iso).astimezone(TASHKENT).strftime("%d.%m.%Y %H:%M")


def pack(uuid: str) -> str:
    """UUID -> 22 belgi: Telegram callback_data 64 baytdan oshmasligi kerak."""
    return base64.urlsafe_b64encode(UUID(uuid).bytes).decode().rstrip("=")


def unpack(short: str) -> str:
    return str(UUID(bytes=base64.urlsafe_b64decode(short + "==")))


def details_text(details: dict[str, str], lang: str) -> str:
    return "\n".join(
        f"{t(lang, f'f_{k}') if has(f'f_{k}') else escape(k)}: <code>{escape(str(v))}</code>" for k, v in details.items()
    )


def order_card(o: dict[str, Any], lang: str) -> str:
    blocks = []
    for i in o["items"]:
        option = escape(i["variantName"] or "")
        if i["variantId"] and i["quantity"] > 1:
            option += f" × {i['quantity']}"
        lines = [f"🔹 <b>{escape(i['productName'])}</b> — {option}", details_text(i["details"], lang)]
        lines.append(f"💵 {money(i['totalPrice'], o['currency'], lang)}")
        blocks.append("\n".join(x for x in lines if x))
    return t(
        lang,
        "order_card",
        number=o["orderNumber"],
        date=date(o["createdAt"]),
        status=t(lang, f"s_{o['status']}"),
        payment=t(lang, f"p_{o['paymentStatus']}"),
        items_html="\n\n".join(blocks),
        total=money(o["totalAmount"], o["currency"], lang),
    )
