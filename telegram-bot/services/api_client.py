"""Backend API bilan aloqa uchun HTTP klient (aiohttp)."""
from typing import Any

import aiohttp


class BackendError(Exception):
    """Backend xato qaytardi yoki unga ulanib bo'lmadi."""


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

    async def post_internal(self, path: str, payload: dict[str, Any]) -> Any:
        """Ichki (/api/v1/internal/bot/...) endpointlarga maxfiy kalit bilan so'rov."""
        session = await self._get_session()
        try:
            async with session.post(
                f"/api/v1/internal/bot{path}",
                json=payload,
                headers={"X-Bot-Secret": self._bot_secret},
            ) as resp:
                data = await resp.json(content_type=None)
                if resp.status >= 400:
                    message = (data or {}).get("error", {}).get("message", resp.reason)
                    raise BackendError(f"{resp.status}: {message}")
                return data.get("data")
        except (aiohttp.ClientError, TimeoutError) as err:
            raise BackendError(str(err)) from err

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
