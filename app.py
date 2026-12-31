"""项目经理 AI 工作台 - 应用入口。

本地运行：python app.py（打开桌面窗口，内部起 Flask 服务并调用大模型）
"""

import os
import sys

from flask import Flask, jsonify, render_template

import config
from core.registry import discover_features

app = Flask(
    __name__,
    template_folder=os.path.join(config.RESOURCE_DIR, "templates"),
    static_folder=os.path.join(config.RESOURCE_DIR, "static"),
)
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
    # 打包成无控制台 exe 时 sys.stdout / sys.stderr 为 None，打印要跳过
    if sys.stdout is not None:
        print("PM 工作台启动中 ...")
        print(f"API Key: {'已配置' if config.API_KEY else '未配置（界面能打开，但 AI 功能会报错）'}")
        print(f"模型: {config.DEFAULT_MODEL}")
        print(f"数据目录: {config.DATA_DIR}")
        print(f"功能模块: {', '.join(f['id'] for f in app.config['FEATURES_META']) or '无'}")
        sys.stdout.flush()

    try:
        from desktop import run
    except ImportError:
        if sys.stdout is not None:
            print("未安装桌面窗口组件（pip install -r requirements.txt），改用浏览器打开。")
        app.run(host="127.0.0.1", port=int(os.environ.get("PORT", "5000")), debug=False, use_reloader=False)
    else:
        run()
