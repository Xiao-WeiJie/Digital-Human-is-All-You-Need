"""Service settings. Read only named values, never populate the process environment."""
import os
import re
import stat
from pathlib import Path
from typing import Dict


class ConfigurationError(RuntimeError):
    """A local configuration error. Messages must never include setting values."""


def settings_file() -> Path:
    override = os.environ.get("YIHEYUAN_ENV_FILE")
    return Path(override).expanduser() if override else Path.home() / ".config/yiheyuan/service.env"


def _read_settings(path: Path) -> Dict[str, str]:
    try:
        mode = path.lstat().st_mode
    except FileNotFoundError:
        if os.environ.get("YIHEYUAN_ENV_FILE"):
            raise ConfigurationError("YIHEYUAN_ENV_FILE does not exist") from None
        return {}
    if not stat.S_ISREG(mode) or (os.name == "posix" and mode & 0o077):
        raise ConfigurationError("Use a private regular settings file (chmod 600)")
    values = {}
    for number, line in enumerate(path.read_text(encoding="utf-8-sig").splitlines(), 1):
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        name, sep, value = line.partition("=")
        name = name.strip()
        if not sep or not re.fullmatch("[A-Z][A-Z0-9_]*", name) or name in values:
            raise ConfigurationError(f"Invalid or duplicate setting on line {number}")
        value = value.strip()
        if value.startswith(("'", '"')):
            if len(value) < 2 or value[-1] != value[0]:
                raise ConfigurationError(f"Unclosed quote on line {number}")
            value = value[1:-1]
        values[name] = value
    return values


def get_setting(name: str, default: str = "") -> str:
    """An explicit environment variable, including an empty one, wins over the file."""
    if name in os.environ:
        return os.environ[name].strip()
    return _read_settings(settings_file()).get(name, default)


def require_setting(name: str) -> str:
    value = get_setting(name)
    if not value or not value.strip():
        raise ConfigurationError(f"Missing required setting: {name}")
    return value
