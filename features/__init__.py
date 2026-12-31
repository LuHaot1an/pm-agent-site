"""显式导入所有功能模块。

打包成 exe 时 PyInstaller 不会自动发现动态 import 的模块，
在这里写死导入，让打包工具把每个模块都带上。
新增功能模块时记得在这里加一行（导入失败不影响其他模块和启动）。
"""

try:
    from . import polish  # noqa: F401
except Exception:
    pass

try:
    from . import projects  # noqa: F401
except Exception:
    pass
