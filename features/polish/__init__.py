from .routes import bp  # noqa: F401

FEATURE = {
    "id": "polish",
    "name": "AI 消息润色",
    "description": "区分同事 / 客户对象，用不同提示词润色待发消息，并支持切换模型。",
    "order": 10,
    "script": "js/features/polish.js",
    "kind": "tool",
}
