# backend/routes/roadmap_ai.py
from flask import Blueprint, request, jsonify
from services.gemini_service import generate_text
import json

roadmap_bp = Blueprint("roadmap", __name__)

@roadmap_bp.route("/", methods=["POST"])   # <--- CORRECT
def generate_roadmap():
    data = request.json or {}
    query = data.get("query", "").strip()

    if not query:
        return jsonify({"roadmap": "[]"}), 200

    prompt = f"""
    You are a career roadmap planner.

    For the user request: "{query}"

    Produce a JSON array ONLY (no extra text, no markdown) with objects like:
    [
      {{
        "id": "step-1",
        "label": "Learn HTML & CSS basics",
        "category": "Foundations",
        "dependsOn": [],
        "resourceUrl": "https://developer.mozilla.org/en-US/docs/Learn"
      }},
      {{
        "id": "step-2",
        "label": "JavaScript fundamentals",
        "category": "Foundations",
        "dependsOn": ["step-1"],
        "resourceUrl": "https://javascript.info"
      }}
    ]

    Rules:
    - 8–12 steps.
    - Each step MUST have:
      - id (unique string)
      - label (short human-readable title)
      - category (one of 3–5 buckets like "Foundations", "Core", "Advanced", "Projects")
      - dependsOn (array of ids, may be empty)
      - resourceUrl (good learning resource link for that step)
    - Use simple ASCII only (no fancy quotes).
    - Output ONLY valid JSON.
    """

    try:
        response = generate_text(prompt)
        roadmap_str = response.strip()

        try:
            json.loads(roadmap_str)
        except:
            roadmap_str = "[]"

        return jsonify({"roadmap": roadmap_str}), 200

    except Exception as e:
        print("Roadmap AI error:", e)
        return jsonify({"roadmap": "[]"}), 200
