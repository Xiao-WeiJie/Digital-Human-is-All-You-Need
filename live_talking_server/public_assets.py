"""The Node project shares the web directory. Expose only static site assets."""
from pathlib import Path

from aiohttp import web

PUBLIC_DIRS = {"js", "css", "asr"}
PUBLIC_SUFFIXES = {".js", ".css", ".html", ".jpg", ".jpeg", ".png", ".mp4", ".webp", ".svg", ".ico", ".woff2"}


def register_public_assets(app: web.Application, directory: Path) -> None:
    base = directory.resolve()

    async def serve(request: web.Request) -> web.FileResponse:
        path = Path(request.match_info["asset"])
        parts = path.parts
        if (
            not parts or path.is_absolute() or any(part.startswith(".") for part in parts)
            or (len(parts) > 1 and parts[0] not in PUBLIC_DIRS)
            or (len(parts) == 1 and path.suffix.lower() == ".html")
            or path.suffix.lower() not in PUBLIC_SUFFIXES
        ):
            raise web.HTTPNotFound()
        asset = base / path
        if asset.resolve() != asset or not asset.is_file():
            raise web.HTTPNotFound()
        return web.FileResponse(asset, headers={"X-Content-Type-Options": "nosniff"})

    app.router.add_get("/{asset:.*}", serve)
