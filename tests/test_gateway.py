"""Exercise the gateway against temporary files and a loopback aiohttp server."""
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch, AsyncMock, MagicMock

from aiohttp import web
from aiohttp.test_utils import AioHTTPTestCase

from live_talking_server import booking_process as booking
from live_talking_server import miniapp_gateway as gateway
from live_talking_server.gateway_state import GatewayStateStore
from live_talking_server.public_assets import register_public_assets
from project_config import ConfigurationError, get_setting, require_setting


class ConfigurationTests(unittest.TestCase):
    def test_settings_precedence_and_errors(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "settings"
            path.write_text("# No shell interpolation\nSAMPLE_VALUE=a=b#c\n")
            path.chmod(0o600)
            with patch.dict(os.environ, {"YIHEYUAN_ENV_FILE": str(path)}, clear=True):
                self.assertEqual(require_setting("SAMPLE_VALUE"), "a=b#c")
                self.assertNotIn("SAMPLE_VALUE", os.environ)
                os.environ["SAMPLE_VALUE"] = ""
                with self.assertRaises(ConfigurationError):
                    require_setting("SAMPLE_VALUE")
                self.assertEqual(get_setting("MISSING", "fallback"), "fallback")
                path.write_text("BAD VALUE=hidden\n")
                with self.assertRaises(ConfigurationError) as caught:
                    get_setting("MISSING")
                self.assertNotIn("hidden", str(caught.exception))
                path.write_text("A=1\nA=2\n")
                with self.assertRaises(ConfigurationError):
                    get_setting("A")
                if os.name == "posix":
                    path.write_text("A=1\n")
                    path.chmod(0o644)
                    with self.assertRaises(ConfigurationError):
                        get_setting("A")

    def test_service_key_is_private(self):
        from digital_human.config import DashScopeConfig
        with patch.dict(os.environ, DASHSCOPE_API_KEY="sample-value"):
            config = DashScopeConfig()
            self.assertEqual(config.api_key, "sample-value")
            self.assertNotIn(config.api_key, repr(config))

    def test_non_destructive_state(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "state.json"
            store = GatewayStateStore(path)
            state = store.load()
            state["users"].append({"id": "example"})
            store.save(state)
            self.assertEqual(store.load(), state)
            if os.name == "posix":
                self.assertEqual(path.stat().st_mode & 0o777, 0o600)
            with self.assertRaises(TypeError):
                store.save({"users": object()})
            self.assertEqual(store.load(), state)
            self.assertEqual(list(path.parent.iterdir()), [path])
            for data in ("{", '{"users":false}', "[]"):
                path.write_text(data)
                with self.assertRaises(RuntimeError):
                    store.load()
                self.assertEqual(path.read_text(), data)

    def test_station_search(self):
        from live_talking_server import stations
        dataset = {"北京": {"name": "北京", "code": "BJP", "pinyin": "beijing", "py_short": "bj"}}
        with patch.object(stations, "_station_cache", dataset), patch.object(stations, "_station_loaded", True):
            self.assertEqual(gateway._get_station_code("北京站"), "BJP")
            self.assertEqual(gateway._search_stations("BJP")[0]["name"], "北京")
            self.assertEqual(gateway._search_stations("beij")[0]["name"], "北京")


class GatewayTests(AioHTTPTestCase):
    async def get_application(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name)
        store = GatewayStateStore(self.base / "state.json")
        for name, method in (("_load_state", store.load), ("_save_state", store.save)):
            change = patch.object(gateway, name, method)
            change.start()
            self.addCleanup(change.stop)
        app = web.Application()
        gateway.register_miniapp_gateway_routes(app)
        for resource in ("js/app.js", "backend/src/app.js", ".env", "backend/backend.out.log", "图.png"):
            p = self.base / resource
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text("asset")
        register_public_assets(app, self.base)
        return app

    async def test_assets(self):
        for route in ("/js/app.js", "/图.png"):
            res = await self.client.get(route)
            self.assertEqual(res.status, 200)
            self.assertEqual(await res.text(), "asset")
        for route in ("/backend/src/app.js", "/backend/backend.out.log", "/.env", "/state.json"):
            res = await self.client.get(route)
            self.assertEqual(res.status, 404)

    async def test_demo_reset_does_not_log_code(self):
        user = {"username": "example", "phone": "13000000000", "password": "example-only"}
        res = await self.client.post("/api/auth/register", json=user)
        self.assertEqual(res.status, 200)
        with patch.object(gateway, "LOGGER") as log:
            res = await self.client.post("/api/auth/password/reset/request", json={"account": user["username"]})
            data = (await res.json())["data"]
        self.assertEqual(len(data["resetCode"]), 6)
        self.assertNotIn(data["resetCode"], str(log.mock_calls))
        self.assertNotIn(user["password"], (self.base / "state.json").read_text())

    async def test_booking_lifetime(self):
        process = MagicMock(returncode=None)
        process.wait = AsyncMock(return_value=0)
        folder = self.base / "backend"
        (folder / "dist").mkdir()
        (folder / "dist/server.js").touch()
        with patch.object(booking, "BACKEND", folder), patch.object(booking, "LOGS", self.base), \
             patch.dict(os.environ, START_BOOKING_BACKEND="1", NODE_BIN="node", DASHSCOPE_API_KEY="sample-value"), \
             patch.object(booking.asyncio, "create_subprocess_exec", return_value=process) as spawn:
            ctx = booking.booking_process(self.app)
            await ctx.__anext__()
            self.assertNotIn("DASHSCOPE_API_KEY", spawn.call_args.kwargs["env"])
            self.assertEqual(spawn.call_args.kwargs["env"]["PORT"], "3101")
            await ctx.aclose()
            process.terminate.assert_called_once()
            process.wait.assert_awaited_once()
