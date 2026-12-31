"""项目数据存储：一个 JSON 文件，按项目名（slug）分目录，便于后续给每个项目挂文件。"""

import json
import re
import threading
import uuid
from datetime import datetime
from pathlib import Path

import config

_LOCK = threading.Lock()


def _root() -> Path:
    return Path(config.DATA_DIR) / "projects"


def _index_file() -> Path:
    return _root() / "index.json"


def _load() -> list:
    path = _index_file()
    if not path.exists():
        return []
    try:
        with path.open("r", encoding="utf-8") as f:
            data = json.load(f)
    except (OSError, json.JSONDecodeError):
        return []
    return data if isinstance(data, list) else []


def _save(projects: list) -> None:
    root = _root()
    root.mkdir(parents=True, exist_ok=True)
    tmp = _index_file().with_suffix(".json.tmp")
    with tmp.open("w", encoding="utf-8") as f:
        json.dump(projects, f, ensure_ascii=False, indent=2)
    tmp.replace(_index_file())


def _slugify(name: str) -> str:
    """把项目名转成安全的目录名；中文保留，其他非常规字符替换为下划线。"""
    base = re.sub(r'[\\/:*?"<>|\s]+', "_", name).strip("._")
    base = base[:40] or "project"
    return f"{base}-{uuid.uuid4().hex[:6]}"


def _now() -> str:
    return datetime.now().isoformat(timespec="seconds")


def list_projects() -> list:
    with _LOCK:
        projects = _load()
    projects.sort(key=lambda p: p.get("updated_at", ""), reverse=True)
    return projects


def get_project(project_id: str):
    with _LOCK:
        for p in _load():
            if p["id"] == project_id:
                return p
    return None


def create_project(name: str):
    """返回 (project, error)。error 为中文字符串时表示参数不合法。"""
    name = name.strip()
    if not name:
        return None, "请填写项目名称"
    if len(name) > 60:
        return None, "项目名称最多 60 个字"
    with _LOCK:
        projects = _load()
        if any(p["name"] == name for p in projects):
            return None, "已存在同名项目"
        now = _now()
        project = {
            "id": uuid.uuid4().hex[:10],
            "name": name,
            "slug": _slugify(name),
            "created_at": now,
            "updated_at": now,
        }
        projects.append(project)
        _save(projects)
        (_root() / project["slug"]).mkdir(parents=True, exist_ok=True)
    return project, None


def delete_project(project_id: str):
    with _LOCK:
        projects = _load()
        target = next((p for p in projects if p["id"] == project_id), None)
        if not target:
            return False, "项目不存在"
        projects = [p for p in projects if p["id"] != project_id]
        _save(projects)
    folder = _root() / target.get("slug", "")
    if folder.is_dir():
        for child in folder.iterdir():
            if child.is_file():
                child.unlink()
        folder.rmdir()
    return True, None
