"""Lookup of 12306 station names, codes and pinyin in the local dataset."""
import logging
import re
from pathlib import Path
from typing import Dict, List

LOGGER = logging.getLogger(__name__)
# ---- 12306 Station Service ----
STATION_DB_PATH = Path(__file__).parent / "station_name.js"
_station_cache: Dict[str, Dict[str, str]] = {}
_station_loaded = False


def _load_stations() -> None:
    global _station_cache, _station_loaded
    if _station_loaded:
        return
    try:
        if STATION_DB_PATH.exists():
            text = STATION_DB_PATH.read_text(encoding="utf-8")
            m = re.search(r"var station_names ?= ?'(.*?)';", text)
            if not m:
                m = re.search(r"'(@[^']+)';", text)
            if m:
                data = m.group(1)
                for st in data.split('@'):
                    if not st:
                        continue
                    parts = st.split('|')
                    if len(parts) >= 6:
                        _station_cache[parts[1].strip()] = {
                            "name": parts[1].strip(),
                            "code": parts[2].strip(),
                            "pinyin": parts[3].strip(),
                            "py_short": parts[4].strip(),
                        }
        _station_loaded = True
        LOGGER.info("Loaded %d railway stations", len(_station_cache))
    except Exception:
        LOGGER.exception("Failed to load station database")


def _search_stations(query: str, limit: int = 10) -> List[Dict[str, str]]:
    _load_stations()
    q = query.strip().lower()
    if q.endswith("站") and len(q) > 2:
        q = q[:-1]
    results: List[Dict[str, str]] = []
    seen: set = set()
    # exact match
    for name, info in _station_cache.items():
        key = name.lower()
        if q == key or q == info["code"].lower() or q == info["pinyin"].lower() or q == info["py_short"].lower():
            results.append(info)
            seen.add(name)
            if len(results) >= limit:
                return results
    # fuzzy match
    for name, info in _station_cache.items():
        if name in seen:
            continue
        key = name.lower()
        if q in key or q in info["pinyin"].lower() or q in info["py_short"].lower() or q in info["code"].lower():
            results.append(info)
            if len(results) >= limit:
                return results
    return results


def _get_station_code(name: str) -> str:
    _load_stations()
    q = name.strip()
    if q.endswith("站") and len(q) > 2:
        q = q[:-1]
    info = _station_cache.get(q)
    if info:
        return info["code"]
    # try code match
    for s_name, s_info in _station_cache.items():
        if s_info["code"] == q.upper():
            return s_info["code"]
    return ""
