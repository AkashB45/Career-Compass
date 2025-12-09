# backend/routes/career_query.py

from flask import Blueprint, request, jsonify
from services.gemini_service import generate_text

query_bp = Blueprint("career_query", __name__)

@query_bp.route("/", methods=["POST", "OPTIONS"])
def career_query():
    if request.method == "OPTIONS":
        return "", 200

    body = request.get_json() or {}
    question = body.get("question", "").strip()

    if not question:
        return jsonify({"answer": "Please enter a valid question."})

    # AI prompt for dynamic answers
    prompt = f"""
You are a career guidance assistant. Answer the user's question in a 
SHORT, clear, helpful, conversational way (maximum 3–4 sentences).

User question:
{question}

Provide only the answer, no disclaimers.
    """

    ai_response = generate_text(prompt)

    if not ai_response.strip():
        ai_response = "AI service unavailable. Try again later."

    return jsonify({"answer": ai_response})
