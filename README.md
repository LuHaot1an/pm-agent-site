# 项目经理 AI 工作台（模块化 Agent 网站）

基于 Flask + 原生前端的模块化网站，面向项目经理日常场景。**本地运行，随时可扩展到 Render。**

## 本地运行

```powershell
cd "C:\Users\整数智能\Desktop\项目信息汇总_LHT\code\pm_agent_site"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:PP_API_KEY = "<你的 key>"   # 若系统环境变量里已配置可跳过
python app.py
```

打开 http://127.0.0.1:5000 即可。

在 Cursor 终端里（每次启动只需两条命令，目录已激活时不必再激活虚拟环境）：

```powershell
cd "C:\Users\整数智能\Desktop\项目信息汇总_LHT\code\pm_agent_site"
.\.venv\Scripts\Activate.ps1
python app.py
```

按 Ctrl+C 停止服务。

## 目录结构

```
pm_agent_site/
├── app.py                  # 入口：创建 Flask 应用、注册模块、首页路由
├── config.py               # 全局配置：API Key / Base URL / 模型列表
├── core/
│   ├── llm.py              # 大模型调用封装（OpenAI 兼容接口）
│   └── registry.py         # 功能模块自动发现与注册
├── features/               # ★ 所有功能模块放这里
│   └── polish/             # 功能 1：AI 消息润色
│       ├── __init__.py     # FEATURE 元信息 + Blueprint
│       ├── prompts.py      # 同事 / 客户两套提示词
│       └── routes.py       # /api/polish/*
├── templates/index.html    # 外壳页面
├── static/
│   ├── css/style.css
│   └── js/
│       ├── app.js          # 前端微内核（路由 + 模型选择）
│       └── features/polish.js
├── requirements.txt
├── Procfile                # Render 启动命令
└── render.yaml             # Render 蓝图（可选）
```

## 如何新增一个功能模块（3 步）

1. 在 `features/` 下新建文件夹，例如 `features/meeting_summary/`。
2. 在 `__init__.py` 中暴露两个变量：

```python
from .routes import bp

FEATURE = {
    "id": "meeting_summary",
    "name": "会议纪要生成",
    "description": "把会议记录整理成结构化纪要。",
    "order": 20,
    "script": "js/features/meeting_summary.js",
}
```

3. 在 `static/js/features/meeting_summary.js` 中注册前端模块：

```js
window.PMApp.registerFeature('meeting_summary', {
  mount(container, { el, getModel }) { /* 渲染 UI，fetch 自己的 API */ }
});
```

重启 `python app.py` 即可，侧栏菜单、路由、脚本都会自动加载。

## 环境变量

| 变量 | 说明 | 默认 |
| --- | --- | --- |
| `PP_API_KEY` | 大模型 API Key（也可用 `PM_AGENT_API_KEY`） | 无 |
| `LLM_BASE_URL` | OpenAI 兼容接口地址 | `http://115.29.172.185:23411/v1` |
| `LLM_MODELS` | 额外可用模型，逗号分隔 | 仅 `gpt-6.3-astra` |
| `LLM_MODEL` | 默认模型 | `gpt-6.3-astra` |
| `PORT` | 服务端口（Render 自动提供） | 5000 |

## 部署到 Render（免费 plan）

仓库根目录就是项目根目录，无需设置 Root Directory。`.python-version` 固定为 3.13.17，与本地一致。

**方式一（推荐）：Blueprint**

1. Render Dashboard → New → Blueprint → 选择仓库 `LuHaot1an/pm-agent-site`
2. Render 读取根目录的 `render.yaml`，提示填写 `PP_API_KEY`（`sync: false` 的变量不会存进 Git）
3. 点 Apply，等待构建日志出现 `Your service is live`

**方式二：手动 Web Service**

- New → Web Service，关联仓库 `LuHaot1an/pm-agent-site`
- Region：Singapore；Instance Type：Free
- Build Command：`pip install -r requirements.txt`
- Start Command：`gunicorn app:app --bind 0.0.0.0:$PORT --timeout 120`
- Environment 里添加 `PP_API_KEY`（不要写进代码）
- Health Check Path：`/api/health`

**免费 plan 注意**

- 15 分钟无访问会自动休眠，下次打开约需 1 分钟冷启动
- 每月 750 实例小时；磁盘为临时文件系统，重启/重新部署会清空（本项目不存文件，不受影响）
- `LLM_BASE_URL` 指向的公网 IP 会随仓库公开，如有顾虑可改为在 Render 后台配置
- 模型接口单次响应可能超过 30 秒，因此 gunicorn 超时已设为 120 秒
