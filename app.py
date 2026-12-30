"""项目经理 AI 工作台 - 应用入口。

本地运行：python app.py
部署（Render）：Start Command 用 gunicorn app:app
"""

import os
import sys

from flask import Flask, jsonify, render_template

import config
from core.registry import discover_features

app = Flask(__name__)
app.config["JSON_AS_ASCII"] = False
app.json.ensure_ascii = False


def create_app():
    features_meta = discover_features(app)
    app.config["FEATURES_META"] = features_meta
    return app


create_app()


@app.route("/")
def index():
    return render_template(
        "index.html",
        features=app.config["FEATURES_META"],
        models=config.get_models(),
        default_model=config.DEFAULT_MODEL,
        api_key_ready=bool(config.API_KEY),
    )


@app.route("/api/health")
def health():
    return jsonify({
        "status": "ok",
        "features": [f["id"] for f in app.config["FEATURES_META"]],
        "api_key_ready": bool(config.API_KEY),
    })


@app.errorhandler(404)
def not_found(_):
    return jsonify({"error": "not found"}), 404


if __name__ == "__main__":
    import socket

    def _port_free(p: int) -> bool:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            return s.connect_ex(("127.0.0.1", p)) != 0

    port = int(os.environ.get("PORT", "5000"))
    if not _port_free(port):
        start = port
        while port < start + 20 and not _port_free(port):
            port += 1
        print(f"端口 {start} 已被占用，自动改用 {port}")

    debug = os.environ.get("FLASK_DEBUG", "0") == "1"

    print("=" * 50)
    print("PM 工作台启动中 ...")
    print(f"API Key: {'已配置' if config.API_KEY else '未配置（浏览器里能打开，但润色会报错）'}")
    print(f"模型: {config.DEFAULT_MODEL}")
    print(f"功能模块: {', '.join(f['id'] for f in app.config['FEATURES_META']) or '无'}")
    print(f"请在浏览器打开: http://127.0.0.1:{port}")
    print("按 Ctrl+C 停止服务")
    print("=" * 50)
    sys.stdout.flush()

    # Windows 下 debug reloader 在中文路径里容易起不来，默认关闭；需要热重载时设 FLASK_DEBUG=1
    app.run(host="127.0.0.1", port=port, debug=debug, use_reloader=False)
