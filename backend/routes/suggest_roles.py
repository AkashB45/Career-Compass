# backend/routes/suggest_roles.py
import json
import re
from flask import Blueprint, request, jsonify, current_app
from services.gemini_service import generate_text

roles_bp = Blueprint("roles", __name__)

@roles_bp.route("/suggest-roles", methods=["POST", "OPTIONS"])
def suggest_roles():
    # Handle CORS preflight
    if request.method == "OPTIONS":
        return "", 200

    try:
        body = request.get_json() or {}
        resume = body.get("resumeText", "")
        matched = body.get("matchedSkills", [])

        prompt = f"""
        Based on this resume and skills, suggest 3 job roles the candidate
        may also fit, besides the main role.

        For each role, return:
        - role: role name
        - match: integer percentage 0-100
        - reason: short explanation (1 sentence)

        Resume:
        {resume}

        Matched skills:
        {matched}

        Return ONLY valid JSON in this exact format:
        [
          {{"role": "Backend Engineer", "match": 80, "reason": "Because ..."}},
          {{"role": "Cloud Engineer", "match": 70, "reason": "Because ..."}},
          {{"role": "API Developer", "match": 65, "reason": "Because ..."}}
        ]
        """

        raw = generate_text(prompt)

        # Try direct JSON first
        try:
            suggestions = json.loads(raw)
        except Exception:
            # Try to extract JSON array from text
            match = re.search(r"\[.*\]", raw, re.S)
            if not match:
                suggestions = []
            else:
                suggestions = json.loads(match.group(0))

        if not isinstance(suggestions, list):
            suggestions = []

        return jsonify({"suggestions": suggestions}), 200

    except Exception as e:
        current_app.logger.exception("Error in /suggest-roles: %s", e)
        # Fail gracefully: no suggestions, but still 200 so frontend doesn't break
        return jsonify({"suggestions": []}), 200
