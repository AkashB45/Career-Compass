# backend/routes/history_roadmap.py
from flask import Blueprint, request
from flask_cors import cross_origin
from datetime import datetime

history_roadmap_bp = Blueprint("history_roadmap", __name__)

# Simple in-memory store (per run). Replace with DB later if needed.
ROADMAP_STORE = []


@history_roadmap_bp.route("/roadmap/save", methods=["POST", "OPTIONS"])
@cross_origin()
def save_roadmap():
    """
    POST /history/roadmap/save
    Body: { title, nodes, edges }
    """
    if request.method == "OPTIONS":
        return {}, 200

    data = request.get_json(silent=True) or {}
    item = {
        "title": data.get("title", "Untitled Roadmap"),
        "nodes": data.get("nodes", []),
        "edges": data.get("edges", []),
        "createdAt": datetime.utcnow().isoformat() + "Z",
    }
    ROADMAP_STORE.append(item)
    return {"message": "saved", "items": ROADMAP_STORE}, 200


@history_roadmap_bp.route("/roadmap/all", methods=["GET", "OPTIONS"])
@cross_origin()
def load_all():
    """
    GET /history/roadmap/all
    """
    if request.method == "OPTIONS":
        return {}, 200

    return {"items": ROADMAP_STORE}, 200
