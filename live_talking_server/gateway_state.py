"""Single-process JSON storage for the demo gateway. Callers hold STATE_LOCK."""
import json
import os
import tempfile
from pathlib import Path
from typing import Any, Dict

State = Dict[str, Any]


class GatewayStateStore:
    def __init__(self, path: Path):
        self.path = path

    def load(self) -> State:
        try:
            state = json.loads(self.path.read_text(encoding="utf-8"))
        except FileNotFoundError:
            state = {"users": [], "sessions": {}, "reset_codes": {}}
            self.save(state)
            return state
        except (UnicodeError, json.JSONDecodeError):
            raise RuntimeError("Cannot decode gateway state. Original file preserved.") from None

        if not isinstance(state, dict):
            raise RuntimeError("Invalid gateway state. Original file preserved.")
        for key, expected in (("users", list), ("sessions", dict), ("reset_codes", dict)):
            if not isinstance(state.setdefault(key, expected()), expected):
                raise RuntimeError(f"Invalid gateway state field: {key}")
        return state

    def save(self, state: State) -> None:
        self.path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        temp = None
        try:
            with tempfile.NamedTemporaryFile(
                mode="w", dir=self.path.parent, prefix=".gateway-",
                encoding="utf-8", delete=False,
            ) as stream:
                temp = Path(stream.name)
                json.dump(state, stream, ensure_ascii=False, indent=2)
                stream.flush()
                os.fsync(stream.fileno())
            os.replace(temp, self.path)
        finally:
            if temp is not None:
                temp.unlink(missing_ok=True)
