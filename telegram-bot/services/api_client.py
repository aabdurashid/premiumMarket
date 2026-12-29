"""Backend API bilan aloqa uchun HTTP klient (aiohttp)."""
from typing import Any

import aiohttp


class BackendError(Exception):
    """Backend xato qaytardi yoki unga ulanib bo'lmadi (status=0)."""

    def __init__(self, message: str, status: int = 0, details: Any = None) -> None:
        super().__init__(message)
        self.status = status
        self.details = details


class BackendClient:
    def __init__(self, base_url: str, bot_secret: str = "") -> None:
        self._base_url = base_url
        self._bot_secret = bot_secret
        self._session: aiohttp.ClientSession | None = None

    async def _get_session(self) -> aiohttp.ClientSession:
        if self._session is None or self._session.closed:
            self._session = aiohttp.ClientSession(
                base_url=self._base_url,
                timeout=aiohttp.ClientTimeout(total=10),
            )
        return self._session

    async def get(self, path: str) -> Any:
        session = await self._get_session()
        async with session.get(path) as resp:
            resp.raise_for_status()
            return await resp.json()

    async def request(
        self,
        method: str,
        path: str,
        *,
        telegram_id: int | None = None,
        payload: dict[str, Any] | None = None,
        params: dict[str, Any] | None = None,
        timeout: float | None = None,
    ) -> dict[str, Any]:
        """Ichki (/api/v1/internal/bot/...) endpointlarga maxfiy kalit bilan so'rov. To'liq javobni qaytaradi."""
        headers = {"X-Bot-Secret": self._bot_secret}
        if telegram_id is not None:
            headers["X-Telegram-Id"] = str(telegram_id)
        extra: dict[str, Any] = {}
        if timeout is not None:
            extra["timeout"] = aiohttp.ClientTimeout(total=timeout)

        session = await self._get_session()
        try:
            async with session.request(
                method, f"/api/v1/internal/bot{path}", json=payload, params=params, headers=headers, **extra
            ) as resp:
                body = await resp.json(content_type=None)
                if resp.status >= 400:
                    error = (body or {}).get("error", {})
                    raise BackendError(error.get("message") or str(resp.reason), resp.status, error.get("details"))
                return body
        except (aiohttp.ClientError, TimeoutError, ValueError) as err:
            raise BackendError(str(err) or type(err).__name__) from err

    async def post_internal(self, path: str, payload: dict[str, Any]) -> Any:
        return (await self.request("POST", path, payload=payload))["data"]

    async def sync_user(self, user: dict[str, Any]) -> dict[str, Any]:
        return await self.post_internal("/users/sync", user)

    async def pending_notifications(self) -> list[dict[str, Any]]:
        return (await self.request("GET", "/notifications/pending"))["data"]

    async def report_notification(self, notification_id: str, status: str) -> None:
        await self.post_internal(f"/notifications/{notification_id}/result", {"status": status})

    async def confirm_login(self, token: str, user: dict[str, Any], approve: bool) -> str:
        data = await self.post_internal(
            "/login/confirm", {"token": token, "approve": approve, "user": user}
        )
        return data["result"]

    async def health(self) -> bool:
        try:
            data = await self.get("/")
            return bool(data.get("message"))
        except (aiohttp.ClientError, TimeoutError):
            return False

    async def close(self) -> None:
        if self._session and not self._session.closed:
            await self._session.close()


class UserApi:
    """Bitta foydalanuvchi nomidan so'rovlar. Huquqlarni har safar backend tekshiradi."""

    def __init__(self, client: BackendClient, telegram_id: int) -> None:
        self._client = client
        self._id = telegram_id

    async def _call(self, method: str, path: str, **kw: Any) -> Any:
        return (await self._client.request(method, path, telegram_id=self._id, **kw))["data"]

    async def _page(self, path: str, **params: Any) -> tuple[list[dict[str, Any]], dict[str, Any]]:
        params = {k: v for k, v in params.items() if v is not None}
        body = await self._client.request("GET", path, telegram_id=self._id, params=params)
        return body["data"], body["meta"]

    async def set_language(self, lang: str) -> None:
        await self._call("PATCH", "/users/language", payload={"languageCode": lang})

    async def categories(self) -> list[dict[str, Any]]:
        return await self._call("GET", "/categories")

    async def products(self, category_id: str) -> list[dict[str, Any]]:
        return await self._call("GET", "/products", params={"category": category_id})

    async def product(self, product_id: str) -> dict[str, Any]:
        return await self._call("GET", f"/products/{product_id}")

    async def create_order(self, item: dict[str, Any]) -> dict[str, Any]:
        return await self._call("POST", "/orders", payload=item)

    async def orders(self, page: int):
        return await self._page("/orders", page=page)

    async def order(self, order_id: str) -> dict[str, Any]:
        return await self._call("GET", f"/orders/{order_id}")

    async def cancel_order(self, order_id: str) -> dict[str, Any]:
        return await self._call("POST", f"/orders/{order_id}/cancel")

    async def support(self) -> dict[str, Any] | None:
        return await self._call("GET", "/support")

    async def send_support(self, text: str) -> dict[str, Any]:
        return await self._call("POST", "/support", payload={"message": text})

    async def ask_ai(self, text: str, history: list[dict[str, str]]) -> str:
        data = await self._call("POST", "/ai", payload={"message": text, "history": history}, timeout=35)
        return data["answer"]

    # ── Administrator ──
    async def admin_stats(self) -> dict[str, Any]:
        return await self._call("GET", "/admin/stats")

    async def admin_orders(self, page: int, status: str | None):
        return await self._page("/admin/orders", page=page, status=status)

    async def admin_order(self, order_id: str) -> dict[str, Any]:
        return await self._call("GET", f"/admin/orders/{order_id}")

    async def admin_set_status(self, order_id: str, status: str, comment: str | None = None) -> dict[str, Any]:
        payload = {"status": status, **({"comment": comment} if comment else {})}
        return await self._call("PATCH", f"/admin/orders/{order_id}/status", payload=payload)

    async def admin_support_list(self, page: int):
        return await self._page("/admin/support", page=page)

    async def admin_support(self, conversation_id: str) -> dict[str, Any]:
        return await self._call("GET", f"/admin/support/{conversation_id}")

    async def admin_reply(self, conversation_id: str, text: str) -> dict[str, Any]:
        return await self._call("POST", f"/admin/support/{conversation_id}/reply", payload={"message": text})

    async def admin_close(self, conversation_id: str) -> dict[str, Any]:
        return await self._call("POST", f"/admin/support/{conversation_id}/close")
