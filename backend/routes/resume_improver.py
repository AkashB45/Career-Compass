# backend/routes/resume_improver.py

from flask import Blueprint, request, jsonify
from services.gemini_service import generate_text
import json
import re

resume_bp = Blueprint("resume_improver", __name__)


def compute_ats_score(resume: str, jd: str, mode: str) -> int:
    """
    Very simple heuristic ATS score:
    - Checks presence of key sections
    - Checks overlap with JD keywords (if given)
    - Slight tweak based on mode
    """
    resume_lower = (resume or "").lower()
    jd_lower = (jd or "").lower()

    score = 40

    # Section coverage
    sections = ["summary", "objective", "skills", "experience", "projects", "education"]
    for sec in sections:
        if sec in resume_lower:
            score += 5

    # Keyword overlap with JD
    if jd_lower:
        words = re.findall(r"[a-z0-9+#\.]{4,}", jd_lower)
        uniq = list(set(words))
        if uniq:
            match_count = sum(1 for w in uniq if w in resume_lower)
            score += int(25 * match_count / len(uniq))

    # Tiny tweak based on mode
    mode = (mode or "").lower()
    if mode == "ats":
        score += 5
    elif mode == "senior":
        score += 3

    score = max(0, min(100, score))
    return score


@resume_bp.route("/", methods=["POST"])
def improve_resume():
    """
    Request JSON:
    {
      "resumeText": "...",       # required
      "jobDescription": "...",   # optional
      "mode": "standard|professional|ats|beginner|senior"
    }

    Response JSON:
    {
      "atsScore": number,
      "updatedResume": string | null,
      "weakAreas": [string],
      "suggestions": [string]
    }
    """
    data = request.get_json(silent=True) or {}
    resume = data.get("resumeText", "") or ""
    jd = data.get("jobDescription", "") or ""
    mode = (data.get("mode") or "standard").lower()

    if not resume.strip():
        return jsonify({"error": "resumeText is required"}), 400

    # Calculate ATS score on backend
    ats_score = compute_ats_score(resume, jd, mode)

    # Gemini prompt – returns STRICT JSON
    prompt = f"""
You are an expert technical recruiter and resume writer.

Rewrite the following resume to improve clarity, strength, and ATS performance.

Return output STRICTLY as valid JSON, no commentary, no markdown, in this format:

{{
  "rewritten_resume": "plain rewritten resume text with clear sections (SUMMARY, SKILLS, EXPERIENCE, PROJECTS, EDUCATION, CERTIFICATIONS). No markdown, no **, no bullets using symbols, just clean lines",
  "weak_areas": ["short bullet-like sentences explaining the weaknesses of the ORIGINAL resume"],
  "suggestions": ["short bullet-like sentences describing practical improvements to the resume"]
}}

Rules:
- Use only plain text. No *, **, _, #, backticks, or markdown.
- Use strong action verbs (Built, Led, Designed, Optimized, Automated, etc.).
- Where it makes sense, add estimated metrics (e.g., "improved load time by ~20%").
- Preserve factual correctness (do not invent companies or degrees).
- Tone mode: "{mode}"  (standard, professional, ats, beginner-friendly, or senior-developer style).

Original resume:
{resume}
"""

    updated_resume = None
    weak_areas = []
    suggestions = []

    try:
        raw = generate_text(prompt)
        cleaned = raw.strip()

        # Strip ```json or ``` fences if the model added them
        if cleaned.startswith("```"):
            cleaned = re.sub(r"^```[a-zA-Z]*", "", cleaned).strip()
            cleaned = cleaned.rstrip("`").strip()

        parsed = json.loads(cleaned)

        updated_resume = (parsed.get("rewritten_resume") or "").strip()
        weak_areas = parsed.get("weak_areas") or []
        suggestions = parsed.get("suggestions") or []

        # Ensure lists of strings
        weak_areas = [str(x).strip() for x in weak_areas if str(x).strip()]
        suggestions = [str(x).strip() for x in suggestions if str(x).strip()]

    except Exception as e:
        # If Gemini fails, we still return ATS score with empty AI fields
        print("Gemini resume_improver error:", e)
        updated_resume = None
        weak_areas = []
        suggestions = []

    return jsonify(
        {
          "atsScore": ats_score,
          "updatedResume": updated_resume,
          "weakAreas": weak_areas,
          "suggestions": suggestions,
        }
    )
