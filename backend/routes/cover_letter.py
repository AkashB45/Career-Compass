from flask import Blueprint, request
from services.gemini_service import generate_text

cover_bp = Blueprint("cover_letter", __name__)

@cover_bp.route("/cover-letter", methods=["POST"])
def generate_cover_letter():
    data = request.json

    resume = data.get("resumeText", "")
    jd = data.get("jobDescription", "")
    mode = data.get("mode", "formal")

    prompt = f"""
    You are a professional cover letter generator.

    Style to use: {mode}

    Resume:
    {resume}

    Job Description:
    {jd}

    Requirements:
    - Write a clean, polished cover letter.
    - Tone must match the selected style.
    - Do NOT include placeholders.
    - Do NOT add fake details.
    - Make it highly relevant to the job.
    - Output ONLY the cover letter text.
    """

    try:
        res = generate_text(prompt)
        return {"coverLetter": res.strip()}
    except Exception as e:
        print("Cover letter error:", e)
        return {"coverLetter": "Error generating cover letter"}, 500
