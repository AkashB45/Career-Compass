from flask import Blueprint, jsonify
from database.history_repo import get_analyses

history_bp = Blueprint("history", __name__)

@history_bp.route("/history", methods=["GET"])
def history_route():
    rows = get_analyses()
    result = []
    for row in rows:
        result.append({
            "id": row[0],
            "score": row[1],
            "matched": row[2],
            "missing": row[3],
            "explanation": row[4],
            "tip": row[5],
            "created_at": row[6],
        })
    return jsonify(result)

