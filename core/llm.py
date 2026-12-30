"""大模型调用封装：对接任何兼容 OpenAI 接口规范的服务。"""

from openai import OpenAI

import config


class LLMError(Exception):
    """带用户可读信息的调用错误。"""


def _build_client():
    if not config.API_KEY:
        raise LLMError("未检测到 API Key：请先设置环境变量 PP_API_KEY 再重启服务。")
    return OpenAI(
        api_key=config.API_KEY,
        base_url=config.BASE_URL,
        timeout=config.REQUEST_TIMEOUT,
    )


def chat_completion(model: str, system_prompt: str, user_prompt: str,
                    temperature: float = 0.6, max_tokens: int = 2000) -> dict:
    """发一轮对话，返回 {"content": 文本, "usage": {...}}。"""
    allowed = {m["id"] for m in config.get_models()}
    if model not in allowed:
        raise LLMError(f"不支持的模型：{model}")

    try:
        response = _build_client().chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=temperature,
            max_tokens=max_tokens,
        )
    except LLMError:
        raise
    except Exception as exc:  # 网络错误、鉴权失败、超时等
        raise LLMError(f"调用模型失败：{exc}") from exc

    try:
        content = (response.choices[0].message.content or "").strip()
    except (IndexError, AttributeError) as exc:
        raise LLMError("模型返回格式异常，未拿到内容。") from exc

    if not content:
        raise LLMError("模型返回了空内容，请重试或换一个模型。")

    usage = {}
    if getattr(response, "usage", None) is not None:
        usage = {
            "prompt_tokens": getattr(response.usage, "prompt_tokens", None),
            "completion_tokens": getattr(response.usage, "completion_tokens", None),
            "total_tokens": getattr(response.usage, "total_tokens", None),
        }
    return {"content": content, "usage": usage}
