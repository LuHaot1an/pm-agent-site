"""全局配置。所有可变项优先从环境变量读取。"""

import os
import sys


def is_frozen() -> bool:
    """是否已打包成 exe（PyInstaller）。"""
    return bool(getattr(sys, "frozen", False))


def app_root() -> str:
    """数据、.env 所在目录：开发时为项目目录，打包后为 exe 所在目录。"""
    if is_frozen():
        return os.path.dirname(os.path.abspath(sys.executable))
    return os.path.dirname(os.path.abspath(__file__))


# 模板 / 静态文件所在目录：打包后资源被解压到 sys._MEIPASS
RESOURCE_DIR = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))


def _load_dotenv():
    """可选：如果装了 python-dotenv 且目录下有 .env，就自动加载。"""
    try:
        from dotenv import load_dotenv
    except ImportError:
        return
    load_dotenv(os.path.join(app_root(), ".env"))
    load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))


_load_dotenv()

# ---------- 大模型服务（沿用 chat.py 的 PP_API_KEY）----------
API_KEY = os.environ.get("PM_AGENT_API_KEY") or os.environ.get("PP_API_KEY") or ""
BASE_URL = os.environ.get("LLM_BASE_URL", "http://115.29.172.185:23411/v1")

# ---------- 可用模型 ----------
# 默认自带 gpt-6.3-astra；想加模型可以设置环境变量 LLM_MODELS=模型1,模型2
DEFAULT_MODELS = [
    {"id": "gpt-6.3-astra", "label": "GPT-6.3 Astra", "note": "默认模型"},
]


def get_models():
    extra = [m.strip() for m in os.environ.get("LLM_MODELS", "").split(",") if m.strip()]
    seen = set()
    models = []
    for m in DEFAULT_MODELS + [{"id": x, "label": x, "note": "自定义"} for x in extra]:
        if m["id"] in seen:
            continue
        seen.add(m["id"])
        models.append(m)
    return models


DEFAULT_MODEL = os.environ.get("LLM_MODEL", "gpt-6.3-astra")

# ---------- 数据存储 ----------
# 本地桌面版：项目数据存放在 data/ 下，长期保留。
# 打包成 exe 后 data/ 与 exe 同目录，不会随程序退出丢失。
DATA_DIR = os.environ.get("PM_DATA_DIR") or os.path.join(app_root(), "data")

# 桌面窗口默认使用 5000 起的空闲端口
DESKTOP_PORT = os.environ.get("DESKTOP_PORT", "5000")

# 单次请求超时（秒）
REQUEST_TIMEOUT = float(os.environ.get("LLM_TIMEOUT", "90"))
