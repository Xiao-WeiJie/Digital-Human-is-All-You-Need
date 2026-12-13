"""Offline worktree check. Use --staged to check only changed files in the index.

Exit codes: 0 clean, 1 potential credentials, 2 incomplete scan.
"""

import argparse
import os
from pathlib import Path
import re
import subprocess
import sys


SKIP = set("""
    .git .venv venv .tox node_modules vendor third_party third-party external
    dist build __pycache__ .cache data datasets weights checkpoints logs
""".split())
SOURCE = set("""
    .py .js .mjs .cjs .ts .jsx .tsx .vue .html .htm .json .jsonc .xml .md
    .sh .ps1 .bat .cmd .toml .conf .cfg .ini .yaml .yml .properties .txt
""".split())
CONFIG = {".toml", ".conf", ".cfg", ".ini", ".yaml", ".yml", ".properties"}
TEMPLATES = {".env.example", ".env.sample", ".env.template"}
LIMIT = 2 * 1024 * 1024
RAW = (
    ("Private key", re.compile(r"-----BEGIN (?:(?:RSA|DSA|EC|OPENSSH|ENCRYPTED) )?PRIVATE KEY-----")),
    ("JWT", re.compile(r"\beyJ[\w-]{6,}\.[\w-]{4,}\.[\w-]{8,}")),
    ("Provider key", re.compile(r"(?<![\w-])(?:sk-|AKID|AKLT|AKTP|LTAI)([A-Za-z0-9_-]{20,})")),
    ("Bearer token", re.compile(r"(?i)\bBearer\s+([a-z0-9._~+/=-]{16,})")),
    ("URL credential", re.compile(r"(?i)[?&](?:ak|api_?key|access_token|token|client_secret)=([\w.+/=-]{12,})")),
)
# Restrict unquoted literals to config files. In source code they are often identifiers.
FIELD = r"""(?<![\w?&-])["']?([A-Za-z_][\w.-]{0,119})["']?\s*(?::\s*str\s*)?[:=]\s*"""
LITERAL = r"""(?:[rubf]{0,2})(["'`])([^"'`\r\n]+)\2"""
ASSIGN = re.compile(FIELD + LITERAL, re.I)
DEFAULT = re.compile(r"""(?:getenv|environ\.get)\(\s*["']([\w.-]+)["']\s*,\s*""" + LITERAL, re.I)
BARE = re.compile(FIELD + r"""()([^\s#;,"'`]+)""")
SECRET = re.compile(
    r"(?:apikey|accesskey(?:id|secret)?|secret(?:key|id|accesskey)?|"
    r"token|password|passwd|baidu(?:map|browser)?ak|appkey|jwtkey|^ak|^sk)$"
)
TEMPLATE = re.compile(
    r"(?i)^(?:your[ _-]|example|sample|dummy|placeholder|replace[ _-]?(?:me|with)|"
    r"change[ _-]?me|insert[ _-]|fill[ _-]|put[ _-]|x+$|\*+$|none$|null$|undefined$|default$)"
)


def placeholder(value):
    if value.startswith("sk-"):
        value = value[3:]
    return (not value or TEMPLATE.match(value) or any(c in value for c in "$<>{}")
            or re.fullmatch(r"[A-Z][A-Z0-9]*_[A-Z0-9_]+", value)
            or value.startswith(("请填写", "你的", "替换为")))


def classify(line, config):
    for label, pattern in RAW:
        for match in pattern.finditer(line):
            if not placeholder(match.group(match.lastindex or 0)):
                return label
    for pattern in (ASSIGN, DEFAULT, BARE) if config else (ASSIGN, DEFAULT):
        for name, _, value in pattern.findall(line):
            key = re.sub(r"[._-]", "", name.lower())
            value = value.strip()
            if SECRET.search(key) and len(value) >= 6 and not placeholder(value):
                return "Hardcoded credential"
    return None


def findings(path, text):
    config = path.suffix.lower() in CONFIG or path.name in TEMPLATES
    for number, line in enumerate(text.splitlines(), 1):
        label = classify(line, config)
        if label:
            yield number, label


def git(*args, cwd=None):
    env = dict(os.environ, GIT_ALLOW_PROTOCOL="", GIT_NO_LAZY_FETCH="1",
               GIT_TERMINAL_PROMPT="0", GIT_OPTIONAL_LOCKS="0")
    return subprocess.check_output(["git", *args], cwd=cwd, env=env, stderr=subprocess.DEVNULL)


def candidates(root, staged):
    if not staged:
        paths = git("ls-files", "-co", "--exclude-standard", "-z", cwd=root)
        for name in paths.split(b"\0"):
            if name:
                yield Path(os.fsdecode(name)), None
        return
    # Raw diff pairs each NUL-terminated header with its path. Use the new blob
    # ID so a subsequent worktree edit cannot hide a staged credential.
    raw = git("diff", "--cached", "--raw", "--no-abbrev", "--no-renames",
              "--no-ext-diff", "--diff-filter=ACMT", "-z", cwd=root).split(b"\0")
    for header, name in zip(raw[::2], raw[1::2]):
        _, mode, _, blob, _ = header.split()
        if mode in (b"100644", b"100755"):
            yield Path(os.fsdecode(name)), blob.decode("ascii")


def scan(root, staged):
    for path, blob in candidates(root, staged):
        name = path.name.lower()
        if (SKIP.intersection(s.lower() for s in path.parts[:-1])
                or name.endswith((".min.js", ".bundle.js"))
                or name in {"package-lock.json", "pnpm-lock.yaml", "credentials.json", "secrets.json"}
                or (name.startswith(".env") and name not in TEMPLATES)
                or (path.suffix.lower() not in SOURCE and name not in TEMPLATES | {"dockerfile", "makefile"})):
            continue
        if blob:
            if int(git("cat-file", "-s", blob, cwd=root)) > LIMIT:
                continue
            data = git("cat-file", "blob", blob, cwd=root)
        else:
            file = root / path
            if not file.is_file() or file.resolve() != file or file.stat().st_size > LIMIT:
                continue
            data = file.read_bytes()
        if b"\0" not in data:
            for number, label in findings(path, data.decode("utf-8", errors="replace")):
                yield path.as_posix(), number, label


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--staged", action="store_true", help="check changed index blobs only")
    args = parser.parse_args()
    status = 0
    try:
        root = Path(os.fsdecode(git("rev-parse", "--show-toplevel").rstrip(b"\r\n"))).resolve()
        for path, number, label in scan(root, args.staged):
            print(f"{path!r}:{number}: {label}")
            status = 1
    except (OSError, ValueError, subprocess.CalledProcessError):
        print("Credential check incomplete. Check Git access and file permissions.", file=sys.stderr)
        return 2
    return status


if __name__ == "__main__":
    sys.exit(main())
