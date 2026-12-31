"""功能模块自动发现与注册。

约定：在 features/ 下新建一个包（例如 features/xxx/），在包的 __init__.py 里暴露：
  - FEATURE: dict，功能元信息（id / name / description / order / script 等）
  - bp: Flask Blueprint，提供该功能的 API
启动时会自动 import 每个子包、注册 Blueprint、收集元信息给前端。
单个模块加载失败不会拖垮整个站点，只会在页面上标出错误。
"""

import importlib
import traceback

import features


def discover_features(app) -> list:
    """逐个 import features 下的模块包。

    不用 pkgutil.iter_modules：打包成 exe 后 features 在临时解压目录里没有真实文件，
    iter_modules 会找不到任何模块。
    """
    metas = []
    for name in sorted(dir(features)):
        if name.startswith("_"):
            continue
        info = getattr(features, name)
        if not getattr(info, "__file__", None) or not hasattr(info, "__path__"):
            continue  # 只处理子包

        try:
            module = importlib.import_module(f"features.{name}")
            meta = getattr(module, "FEATURE", None)
            bp = getattr(module, "bp", None)
            if not meta or bp is None:
                continue
            app.register_blueprint(bp)
            meta = dict(meta)
            meta.setdefault("status", "ok")
            metas.append(meta)
        except Exception as exc:  # 单个模块出错不阻塞启动
            traceback.print_exc()
            metas.append({
                "id": name,
                "name": name,
                "description": f"模块加载失败：{exc}",
                "order": 999,
                "script": "",
                "status": "error",
            })

    metas.sort(key=lambda m: m.get("order", 100))
    return metas
