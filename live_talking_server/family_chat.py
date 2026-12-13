"""Authenticated, same-origin family replies. No client-supplied provider settings."""
import asyncio
import json
import time
from collections import deque

import aiohttp
from aiohttp import web

from project_config import get_setting


_ENDPOINT = "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions"
_SYSTEM_PROMPT = (
    '你是“银龄通”智能情感陪护系统中的数字人，正在和老人的家属进行留言沟通。'
    '你的任务是接收家属留言，提炼需要关注的老人状态，并给出温和、具体、可执行的陪护提醒。'
    '回答要使用简体中文，语气真诚克制，长度控制在 80 字以内。'
    '不要编造已经完成的线下动作，不要做医学诊断；涉及健康风险时提醒家属持续观察或及时联系医生。'
)
_MAX_BODY = 32768
_MAX_MESSAGES = 12
_MAX_CHARS = 6000


def _messages(payload):
    if not isinstance(payload, dict) or set(payload) != {"messages"}:
        raise ValueError
    items = payload["messages"]
    if not isinstance(items, list) or not 1 <= len(items) <= _MAX_MESSAGES:
        raise ValueError
    history = []
    for item in items:
        if not isinstance(item, dict) or set(item) != {"role", "content"}:
            raise ValueError
        role, text = item["role"], item["content"]
        if role not in ("user", "assistant") or not isinstance(text, str):
            raise ValueError
        if not text.strip() or len(text) > 2000:
            raise ValueError
        history.append({"role": role, "content": text.strip()})
    if history[-1]["role"] != "user" or sum(len(m["content"]) for m in history) > _MAX_CHARS:
        raise ValueError
    return history


async def _complete(messages, key):
    payload = {
        "model": "qwen-turbo",
        "messages": [{"role": "system", "content": _SYSTEM_PROMPT}, *messages],
        "temperature": 0.6,
        "stream": False,
        "max_tokens": 256,
    }
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=20)) as session:
        async with session.post(
            _ENDPOINT,
            headers={"Authorization": f"Bearer {key}"},
            json=payload,
            allow_redirects=False,
        ) as response:
            if response.status != 200:
                raise ValueError("Upstream rejected the request")
            data = await response.json()
    reply = data["choices"][0]["message"]["content"]
    if not isinstance(reply, str) or not reply.strip() or key in reply:
        raise ValueError("Unexpected reply")
    return reply.strip()


def _error(status, message):
    return web.json_response({"error": message}, status=status, headers={"Cache-Control": "no-store"})


def register_family_chat(app, authenticate):
    """Bound paid calls per account and per worker over a rolling minute."""
    calls = deque()

    async def reply(request):
        # The HTTPS origin also covers TLS termination at a reverse proxy preserving Host.
        origins = {f"{request.scheme}://{request.host}", f"https://{request.host}"}
        if (
            request.headers.get("Origin") not in origins
            or request.headers.get("Sec-Fetch-Site", "same-origin") != "same-origin"
        ):
            return _error(403, "仅支持站内请求")
        if request.content_type != "application/json" or "Content-Encoding" in request.headers:
            return _error(415, "需要未压缩的 JSON")
        if request.content_length is None or request.content_length > _MAX_BODY:
            return _error(413, "留言过长")
        _, user, _ = await authenticate(request)
        if not user or not user.get("id"):
            return _error(401, "请先登录")
        try:
            messages = _messages(json.loads((await request.read()).decode("utf-8")))
        except (ValueError, RecursionError):
            return _error(400, "留言内容不符合要求")
        key = get_setting("DASHSCOPE_API_KEY")
        if not key:
            return _error(503, "留言服务尚未配置")
        now = time.monotonic()
        while calls and now - calls[0][0] >= 60:
            calls.popleft()
        if len(calls) >= 30 or sum(uid == user["id"] for _, uid in calls) >= 6:
            return _error(429, "留言频率过高，请稍后重试")
        calls.append((now, user["id"]))
        try:
            answer = await _complete(messages, key)
        except (aiohttp.ClientError, asyncio.TimeoutError, ValueError, TypeError, LookupError, RecursionError):
            return _error(502, "留言服务暂时不可用")
        return web.json_response({"reply": answer}, headers={"Cache-Control": "no-store"})

    app.router.add_post("/api/v1/family/reply", reply)
