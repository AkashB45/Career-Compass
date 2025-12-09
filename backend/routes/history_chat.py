# routes/history_chat.py
from flask import Blueprint, request, jsonify
import uuid
from datetime import datetime

chat_history_bp = Blueprint("chat_history", __name__)

# In-memory store for demo; replace with DB (Mongo, SQL, etc.)
CHAT_SESSIONS = []

@chat_history_bp.route("/history/chat/save", methods=["POST"])
def save_chat():
    data = request.json or {}
    session_id = str(uuid.uuid4())
    session = {
        "id": session_id,
        "title": data.get("title", "Career Chat"),
        "modelType": data.get("modelType", "normal"),
        "createdAt": datetime.utcnow().isoformat() + "Z",
        "messages": data.get("messages", []),
    }
    CHAT_SESSIONS.insert(0, session)
    return jsonify(session), 200

@chat_history_bp.route("/history/chat/all", methods=["GET"])
def list_chats():
    return jsonify({"items": CHAT_SESSIONS}), 200
