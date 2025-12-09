# routes/analyze.py
from flask import Blueprint, request, jsonify
import re

analyze_bp = Blueprint("analyze", __name__)

# Global baseline skills for a generic Software Developer role
BASELINE_SKILLS = [
    "java", "python", "c++", "javascript", "typescript",
    "react", "node", "spring", "spring boot", "rest api",
    "sql", "mysql", "mongodb", "database", "git",
    "linux", "docker", "kubernetes",
    "cloud", "aws", "azure", "gcp",
    "data structures", "algorithms", "oop"
]

def normalize(text: str) -> str:
    return text.lower()

def contains_phrase(text: str, phrase: str) -> bool:
    return phrase.lower() in text

def extract_skills_from_text(text: str, skills_list):
    text_low = text.lower()
    found = []
    for skill in skills_list:
        if contains_phrase(text_low, skill):
            found.append(skill)
    return list(sorted(set(found)))

@analyze_bp.route("/", methods=["POST"])
def analyze():
    data = request.get_json(force=True)
    resume_text = data.get("resumeText", "")
    job_description = data.get("jobDescription", "")

    resume_norm = normalize(resume_text)
    jd_norm = normalize(job_description)

    # 1) Try to extract skills mentioned in the JD
    jd_skills = extract_skills_from_text(jd_norm, BASELINE_SKILLS)

    # 2) If JD doesn't contain explicit skills, fall back to a generic SDE skill set
    if not jd_skills:
        jd_skills = BASELINE_SKILLS.copy()
        jd_has_explicit_skills = False
    else:
        jd_has_explicit_skills = True

    # 3) Skills the resume actually shows
    matched_skills = extract_skills_from_text(resume_norm, jd_skills)
    missing_skills = [s for s in jd_skills if s not in matched_skills]

    total_required = len(jd_skills)
    matched_count = len(matched_skills)
    missing_count = len(missing_skills)

    # 4) Compute numeric match score (0–10)
    if total_required > 0:
        ratio = matched_count / total_required
    else:
        ratio = 0.0

    match_score_10 = round(ratio * 10, 1)

    if ratio >= 0.75:
        label = "Strong Match"
    elif ratio >= 0.5:
        label = "Good Match"
    elif ratio > 0:
        label = "Partial Match"
    else:
        label = "Weak Match"

    # If JD had no explicit skills, adjust label to reflect that
    if not jd_has_explicit_skills and matched_count == 0:
        label = "Generic JD – Skills Not Explicit"

    # 5) Base explanation for AI and UI
    explanation = (
        f"You match {matched_count} out of {total_required} skills "
        f"({round(ratio * 100)}%). "
    )
    if matched_count > 0:
        explanation += f"Matched skills include: {', '.join(matched_skills)}. "
    if missing_count > 0:
        explanation += (
            f"You still need to highlight or build: {', '.join(missing_skills)}."
        )

    return jsonify({
        "matchScore": match_score_10,
        "matchLabel": label,
        "matchedSkills": matched_skills,
        "missingSkills": missing_skills,
        "matchedCount": matched_count,
        "missingCount": missing_count,
        "totalRequiredSkills": total_required,
        "explanation": explanation,
    })
