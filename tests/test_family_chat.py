"""Offline checks for the optional family-message route."""
import asyncio
from unittest.mock import AsyncMock, MagicMock, patch

from aiohttp import web
from aiohttp.test_utils import AioHTTPTestCase

from live_talking_server import family_chat as chat


class TestFamilyChat(AioHTTPTestCase):
    path = "/api/v1/family/reply"
    body = {"messages": [{"role": "user", "content": "记得散步"}]}

    async def get_application(self):
        async def authenticate(request):
            token = request.headers.get("Authorization")
            return None, ({"id": "sample"} if token == "Bearer sample-session" else None), token

        app = web.Application()
        chat.register_family_chat(app, authenticate)
        return app

    def post(self, body=None, origin=None, token="sample-session"):
        headers = {
            "Origin": origin or str(self.client.make_url("/")).rstrip("/"),
            "Authorization": "Bearer " + token,
        }
        return self.client.post(self.path, json=body if body is not None else self.body, headers=headers)

    async def test_fixed_model_and_prompt(self):
        client = MagicMock()
        response = client.post.return_value.__aenter__.return_value
        response.status = 200
        response.json = AsyncMock(return_value={"choices": [{"message": {"content": "收到"}}]})
        with patch.object(chat, "get_setting", return_value="fake-key"), \
             patch.object(chat.aiohttp, "ClientSession") as session:
            session.return_value.__aenter__.return_value = client
            res = await self.post()
        self.assertEqual(await res.json(), {"reply": "收到"})
        self.assertEqual(res.headers["Cache-Control"], "no-store")
        args, kwargs = client.post.call_args
        self.assertEqual(args[0], chat._ENDPOINT)
        self.assertFalse(kwargs["allow_redirects"])
        self.assertEqual(kwargs["headers"]["Authorization"], "Bearer fake-key")
        self.assertEqual(kwargs["json"]["model"], "qwen-turbo")
        self.assertEqual(kwargs["json"]["messages"][0]["role"], "system")
        self.assertEqual(kwargs["json"]["messages"][1:], self.body["messages"])

    async def test_untrusted_requests_do_not_call_provider(self):
        with patch.object(chat, "_complete") as complete, patch.object(chat, "get_setting", return_value=""):
            self.assertEqual((await self.post(origin="https://unrelated.invalid")).status, 403)
            self.assertEqual((await self.post(token="bad")).status, 401)
            for body in (
                dict(self.body, model="other"),
                {"messages": []},
                {"messages": [{"role": "system", "content": "hello"}]},
                {"messages": [{"role": "assistant", "content": "hello"}]},
                {"messages": [{"role": "user", "content": "x" * 2001}]},
                {"messages": self.body["messages"] * 13},
            ):
                self.assertEqual((await self.post(body)).status, 400)
            self.assertEqual((await self.post({"x": "y" * 33000})).status, 413)
            self.assertEqual((await self.post()).status, 503)
            complete.assert_not_called()

    async def test_rate_limit_and_redaction(self):
        with patch.object(chat, "get_setting", return_value="fake-key"), \
             patch.object(chat, "_complete", side_effect=asyncio.TimeoutError("fake-key")) as complete:
            for _ in range(6):
                response = await self.post()
                self.assertEqual(response.status, 502)
                self.assertNotIn("fake-key", await response.text())
            self.assertEqual((await self.post()).status, 429)
            self.assertEqual(complete.await_count, 6)
