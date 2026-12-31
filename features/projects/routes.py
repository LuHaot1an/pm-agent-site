from flask import Blueprint, jsonify, request

from . import store

bp = Blueprint("projects", __name__, url_prefix="/api/projects")


@bp.route("", methods=["GET"])
def list_projects():
    return jsonify({"projects": store.list_projects()})


@bp.route("", methods=["POST"])
def create_project():
    data = request.get_json(silent=True) or {}
    name = data.get("name") or ""
    if not isinstance(name, str):
        return jsonify({"error": "项目名称格式不正确"}), 400
    project, error = store.create_project(name)
    if error:
        return jsonify({"error": error}), 400
    return jsonify({"project": project}), 201


@bp.route("/<project_id>", methods=["GET"])
def get_project(project_id):
    project = store.get_project(project_id)
    if not project:
        return jsonify({"error": "项目不存在"}), 404
    return jsonify({"project": project})


@bp.route("/<project_id>", methods=["DELETE"])
def delete_project(project_id):
    ok, error = store.delete_project(project_id)
    if not ok:
        return jsonify({"error": error}), 404
    return jsonify({"ok": True})
