"""桌面应用外壳：本地起 Flask 服务，用 pywebview 打开原生窗口。

运行：python app.py（或 python desktop.py）
窗口关闭后服务自动退出。数据存在本机 data/ 目录，长期保留。
"""

import os
import socket
import threading

from werkzeug.serving import make_server

import config


def _pick_port(start: int = 5000, span: int = 20) -> int:
    for p in range(start, start + span):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex(("127.0.0.1", p)) != 0:
                return p
    return 0  # 交给系统分配


def run(window_title: str = "PM 工作台 · 本地版"):
    import webview
    import app as app_module

    port = _pick_port(int(config.DESKTOP_PORT) if config.DESKTOP_PORT else 5000)
    server = make_server("127.0.0.1", port, app_module.app, threaded=True)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    url = f"http://127.0.0.1:{port}/"
    webview.create_window(
        window_title,
        url,
        width=1280,
        height=860,
        min_size=(960, 640),
    )
    try:
        # 打包成 exe 后没有控制台，关掉 DEBUG 日志避免往标准输出写
        webview.start(debug=bool(not config.is_frozen() and os.environ.get("PM_DEBUG") == "1"))
    finally:
        server.shutdown()
