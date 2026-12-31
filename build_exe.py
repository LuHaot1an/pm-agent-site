"""打包成单个 exe：在项目目录下用 .venv 的 python 运行本脚本。

    .\.venv\Scripts\python.exe build_exe.py

产物：dist/PM工作台.exe（首次需先 pip install pyinstaller）
"""

import os
import subprocess
import sys

import config

HERE = os.path.dirname(os.path.abspath(__file__))


def main():
    try:
        import PyInstaller  # noqa: F401
    except ImportError:
        print("未安装 PyInstaller，先执行：")
        print(f"  {sys.executable} -m pip install pyinstaller")
        return 1

    args = [
        sys.executable, "-m", "PyInstaller",
        "--noconfirm", "--clean",
        "--onefile", "--windowed",
        "--name", "PM工作台",
        "--add-data", f"{HERE}/templates;templates",
        "--add-data", f"{HERE}/static;static",
        # 让打包工具能发现 webview / pythonnet 的 DLL 与数据文件
        "--collect-all", "webview",
        "--collect-all", "pythonnet",
        "--collect-all", "clr_loader",
        "--collect-all", "proxy_tools",
        "--hidden-import", "features.polish",
        "--hidden-import", "features.projects",
        os.path.join(HERE, "app.py"),
    ]
    print("PyInstaller 参数:", " ".join(args))
    code = subprocess.call(args, cwd=HERE)
    if code == 0:
        print(f"\n完成：{os.path.join(HERE, 'dist', 'PM工作台.exe')}")
    return code


if __name__ == "__main__":
    raise SystemExit(main())
