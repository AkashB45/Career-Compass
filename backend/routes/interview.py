# backend/routes/interview.py
from flask import Blueprint, request, jsonify
from services.gemini_service import generate_text
import json

interview_bp = Blueprint("interview", __name__)


def _clean_json_block(text: str) -> str:
    """
    Remove ```json ... ``` wrappers and return raw JSON string.
    """
    cleaned = text.strip()
    cleaned = cleaned.replace("```json", "").replace("```", "").strip()
    return cleaned


@interview_bp.route("/generate-questions", methods=["POST"])
def generate_questions():
    data = request.json or {}
    role = data.get("role", "")
    difficulty = data.get("difficulty", "basic")

    prompt = f"""
    You are an expert interviewer.

    Generate interview questions for the role: "{role}"
    Difficulty level: "{difficulty}" (basic, intermediate, senior). 
    Adjust depth and complexity accordingly.

    Return STRICT JSON ONLY (no commentary, no markdown):

    {{
      "technical": ["question 1", "question 2", ...],
      "hr": ["question 1", "question 2", ...],
      "behavioral": ["question 1", "question 2", ...],
      "scenario": ["question 1", "question 2", ...]
    }}

    Keep 5–7 questions per category.
    """

    try:
        raw = generate_text(prompt)
        cleaned = _clean_json_block(raw)

        payload = json.loads(cleaned)
    except Exception as e:
        print("AI question generation error:", e)
        payload = {
            "technical": [],
            "hr": [],
            "behavioral": [],
            "scenario": [],
        }

    return jsonify(payload)


@interview_bp.route("/evaluate-answer", methods=["POST"])
def evaluate_answer():
    data = request.json or {}
    question = data.get("question", "")
    answer = data.get("answer", "")

    prompt = f"""
    You are a senior interviewer and mentor.

    Evaluate the following interview answer using STAR and role-fit quality.

    QUESTION:
    {question}

    ANSWER:
    {answer}

    Return STRICT JSON ONLY (no markdown, no commentary):

    {{
      "score": 0-100 integer,
      "analysis": "short paragraph explaining strengths & weaknesses",
      "improvements": [
        "bullet improvement 1",
        "bullet improvement 2",
        "bullet improvement 3"
      ],
      "idealAnswer": "a strong sample answer in 6-10 lines, clear and concise"
    }}
    """

    try:
        raw = generate_text(prompt)
        cleaned = _clean_json_block(raw)
        payload = json.loads(cleaned)

        # Basic safety defaults
        if "score" not in payload:
            payload["score"] = 0
        if "analysis" not in payload:
            payload["analysis"] = "No analysis generated."
        if "improvements" not in payload or not isinstance(
            payload["improvements"], list
        ):
            payload["improvements"] = ["No specific improvements generated."]
        if "idealAnswer" not in payload:
            payload["idealAnswer"] = "No model answer generated."
    except Exception as e:
        print("AI answer evaluation error:", e)
        payload = {
            "score": 0,
            "analysis": "AI evaluation failed.",
            "improvements": ["Please try again later."],
            "idealAnswer": "",
        }

    return jsonify(payload)
