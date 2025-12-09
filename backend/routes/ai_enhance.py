# routes/ai_enhance.py
from flask import Blueprint, request, jsonify
from services.gemini_service import generate_text  # your existing wrapper

ai_bp = Blueprint("ai_enhance", __name__)

@ai_bp.route("/ai-enhance", methods=["POST"])
def ai_enhance():
    data = request.get_json(force=True)
    explanation = data.get("explanation", "")
    matched = data.get("matched", [])
    missing = data.get("missing", [])

    prompt = f"""
You are a concise, friendly career coach.

Write a SINGLE short paragraph (4–6 sentences) that explains:
- how well the candidate fits the role,
- what they are already strong at (based on these matched skills: {matched}),
- what they still need to improve or highlight (based on these missing skills: {missing}),
- and one or two clear next steps they can take.

Important rules:
- DO NOT mention "Option 1" or give multiple options.
- DO NOT use bullet points or headings.
- DO NOT use markdown like **text**.
- Just return one plain paragraph in natural language.
    """

    try:
        ai_text = generate_text(prompt)
        cleaned = (ai_text or explanation or "").strip()
    except Exception as e:
        print("Gemini error:", e)
        cleaned = explanation or "AI service unavailable at the moment."

    return jsonify({"enhancedExplanation": cleaned})
