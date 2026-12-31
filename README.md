# 项目经理 AI 工作台（本地桌面版）

基于 Flask + 原生前端的模块化应用，用 pywebview 包成本地窗口，面向项目经理日常场景。数据存在本机 `data/` 目录，长期保留。

## 运行

```powershell
cd "C:\Users\整数智能\Desktop\项目信息汇总_LHT\code\pm_agent_site"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:PP_API_KEY = "<你的 key>"   # 若系统环境变量里已配置可跳过
python app.py
```

会直接弹出桌面窗口，关闭窗口即退出。日常启动只需（目录已激活虚拟环境时）：

```powershell
cd "C:\Users\整数智能\Desktop\项目信息汇总_LHT\code\pm_agent_site"
.\.venv\Scripts\Activate.ps1
python app.py
```

说明：桌面窗口依赖 Windows 自带的 WebView2 运行时（Win11 自带）；若系统缺少，`python app.py` 会自动退回浏览器模式，手动打开终端提示的端口即可。

## 打包成 exe

```powershell
.\.venv\Scripts\python.exe -m pip install pyinstaller
.\.venv\Scripts\python.exe build_exe.py
```

产物是 `dist\PM工作台.exe`，双击即可运行，不依赖 Python 环境。首次打包约 1–2 分钟。

- 打包后数据目录在 exe 同级的 `data\` 下（`build_exe.py` 产物），不会因程序退出丢失。
- API Key：双击 exe 时会读取系统环境变量 `PP_API_KEY` / `PM_AGENT_API_KEY`；也可以在 exe 同级放一个 `.env` 文件（内容形如 `PP_API_KEY=xxx`）。
- 窗口依赖 Windows 自带的 WebView2 运行时（Win11 自带）；若缺少，exe 会闪退，可重装 WebView2。
- 每个新增的功能模块除了在 `features/` 下建文件夹，还要在 `features/__init__.py` 里加一行对应的 `from . import 模块名`，否则打包后不会被带上。

## 目录结构

```
pm_agent_site/
├── app.py                  # 入口：创建 Flask 应用、注册模块、首页路由；启动时打开桌面窗口
├── desktop.py              # 桌面窗口外壳（pywebview + 本地 Flask 线程）
├── config.py               # 全局配置：API Key / Base URL / 模型列表 / 数据目录
├── core/
│   ├── llm.py              # 大模型调用封装（OpenAI 兼容接口）
│   └── registry.py         # 功能模块自动发现与注册
├── features/               # ★ 所有功能模块放这里
│   ├── projects/           # 区域【项目】：项目列表 / 新建项目
│   │   ├── __init__.py     # FEATURE 元信息（kind: "project" 归入【项目】区）
│   │   ├── store.py        # 项目数据读写（data/projects/index.json）
│   │   └── routes.py       # /api/projects/*
│   └── polish/             # 小工具：AI 消息润色
│       ├── __init__.py     # FEATURE 元信息 + Blueprint（kind: "tool"）
│       ├── prompts.py      # 同事 / 客户两套提示词
│       └── routes.py       # /api/polish/*
├── templates/index.html    # 外壳页面
├── static/
│   ├── css/style.css
│   └── js/
│       ├── app.js          # 前端微内核（路由 + 模型选择，支持 #feature/param）
│       ├── shared.js       # 共享 UI（弹窗 / 新建项目弹窗）
│       └── features/polish.js、features/projects.js
├── data/                   # 本地数据（git 忽略），首次运行自动创建
└── requirements.txt
```

## 侧栏两大区域

- 【项目】：目前有「项目」模块，可新建项目（只需填写名称）、查看项目列表、进入项目详情（占位，待扩展），也可删除项目。
- 【小工具】：AI 消息润色等即用型功能。

分区依据是 `FEATURE` 元信息里的 `kind`：`"project"` 归入【项目】，其余（或省略）归入【小工具】。

项目数据保存在 `data/projects/index.json`（已在 .gitignore 中忽略），每个项目对应一个同名目录，便于后续存项目文件。可用环境变量 `PM_DATA_DIR` 改变数据根目录。备份时把整个 `data/` 目录拷走即可。

项目接口：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/projects` | 项目列表（按更新时间倒序） |
| POST | `/api/projects` | 新建项目，body `{"name": "项目名"}` |
| GET | `/api/projects/<id>` | 项目详情 |
| DELETE | `/api/projects/<id>` | 删除项目 |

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
| `PM_DATA_DIR` | 数据根目录 | `pm_agent_site/data` |
| `DESKTOP_PORT` | 桌面窗口内部服务起始端口 | 5000（被占用自动换下一个） |

> 说明：`delete/Procfile` 和 `delete/render.yaml` 是之前 Render 网页部署用的，桌面版不再需要，放到了 `delete/` 文件夹里，确认没用后可直接删掉整个 `delete/`。
