from .routes import bp  # noqa: F401

FEATURE = {
    "id": "projects",
    "name": "项目",
    "description": "管理项目：创建项目后，后续的项目功能都会挂在这里。",
    "order": 5,
    "script": "js/features/projects.js",
    "kind": "project",
}
