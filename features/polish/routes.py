from flask import Blueprint, jsonify, request

import config
from core.llm import LLMError, chat_completion

from .prompts import PROMPTS

bp = Blueprint("polish", __name__, url_prefix="/api/polish")


@bp.route("/targets", methods=["GET"])
def targets():
    return jsonify({
        "targets": [
            {"id": k, "label": v["label"], "prompt": v["system_prompt"]}
            for k, v in PROMPTS.items()
        ]
    })


@bp.route("/run", methods=["POST"])
def run():
    data = request.get_json(silent=True) or {}

    target = (data.get("target") or "").strip()
    raw_text = (data.get("text") or "").strip()
    extra = (data.get("extra") or "").strip()
    model = (data.get("model") or config.DEFAULT_MODEL).strip()
    temperature = data.get("temperature", 0.6)

    if target not in PROMPTS:
        return jsonify({"error": "请选择消息对象（同事或客户）"}), 400
    if not raw_text:
        return jsonify({"error": "请输入需要润色的消息内容"}), 400
    if len(raw_text) > 5000:
        return jsonify({"error": "消息内容过长（最多 5000 字）"}), 400
    try:
        temperature = max(0.0, min(1.5, float(temperature)))
    except (TypeError, ValueError):
        temperature = 0.6

    system_prompt = PROMPTS[target]["system_prompt"]
    user_prompt = f"原始消息：\n{raw_text}"
    if extra:
        user_prompt += f"\n\n补充要求：\n{extra}"

    try:
        result = chat_completion(
            model=model,
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            temperature=temperature,
        )
    except LLMError as exc:
        return jsonify({"error": str(exc)}), 502

    return jsonify({
        "result": result["content"],
        "target": target,
        "model": model,
        "usage": result["usage"],
    })
