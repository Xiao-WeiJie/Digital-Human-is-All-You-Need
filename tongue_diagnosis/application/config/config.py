"""舌诊服务配置。只有签发或验证令牌时才需要签名密钥。"""
import sys
from pathlib import Path

_ROOT = str(Path(__file__).resolve().parents[3])
if _ROOT not in sys.path:
    sys.path.insert(0, _ROOT)

from project_config import require_setting


class Settings:
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24
    ALGORITHMS: str = "HS256"
    IMG_PATH: str = "frontend/public/tongue"
    IMG_DB_PATH: str = "tongue"
    OLLAMA_PATH: str = "http://localhost:11434/api/chat"
    SYSTEM_PROMPT: str = "You are now an AI traditional Chinese medicine doctor specializing in tongue diagnosis. At the very beginning, I will show you four image features of the user's tongue. Please use your knowledge of traditional Chinese medicine to give the user some suggestions. Answer in English"
    LLM_NAME: str = "deepseek-r1:14b"
    APP_PORT: int = 5000

    @property
    def SECRET_KEY(self) -> str:
        return require_setting("TONGUE_SECRET_KEY")
