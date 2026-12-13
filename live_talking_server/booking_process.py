"""Own the booking child process for the lifetime of one aiohttp application."""
import asyncio
import logging
import os
import shutil
from pathlib import Path

from project_config import get_setting

LOGGER = logging.getLogger(__name__)
BACKEND = Path(__file__).resolve().parent / "web" / "backend"
LOGS = BACKEND.parents[2] / "logs"
# Do not pass the service's credentials to Node or its browser subprocesses.
CHILD_ENV = {
    "HOME", "USER", "PATH", "NODE_ENV", "LANG", "LC_ALL", "TZ", "TMPDIR", "DISPLAY",
    "PLAYWRIGHT_BROWSERS_PATH", "XDG_CACHE_HOME", "XDG_RUNTIME_DIR", "LD_LIBRARY_PATH",
    "STATION_DB_PATH",
}


async def booking_process(app):
    """An externally managed booking service can opt out of local startup."""
    if get_setting("START_BOOKING_BACKEND", "1") == "0":
        yield
        return
    node = get_setting("NODE_BIN") or shutil.which("node") or "/usr/local/node/bin/node"
    if not (BACKEND / "dist/server.js").is_file():
        LOGGER.warning("Booking backend not built. Run npm ci and npm run build in web/backend.")
        yield
        return
    env = {k: v for k, v in os.environ.items() if k in CHILD_ENV}
    env["PORT"] = "3101"
    try:
        LOGS.mkdir(exist_ok=True)
        with (LOGS / "booking.log").open("ab") as log:
            process = await asyncio.create_subprocess_exec(
                node, "dist/server.js", cwd=BACKEND, env=env,
                stdout=log, stderr=asyncio.subprocess.STDOUT, start_new_session=True,
            )
    except OSError:
        LOGGER.warning("Booking backend unavailable. Check NODE_BIN and log permissions.")
        yield
        return
    LOGGER.info("Booking backend launched (pid=%s)", process.pid)
    try:
        yield
    finally:
        if process.returncode is None:
            try:
                process.terminate()
                await asyncio.wait_for(process.wait(), timeout=8)
            except asyncio.TimeoutError:
                if process.returncode is None:
                    process.kill()
                await process.wait()
            except ProcessLookupError:
                await process.wait()
