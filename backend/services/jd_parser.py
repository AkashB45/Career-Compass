# backend/services/jd_parser.py
import json
import os
import re

def _get_skill_taxonomy_path():
    current_dir = os.path.dirname(os.path.abspath(__file__))
    return os.path.join(current_dir, "..", "models", "skill_taxonomy.json")

def extract_jd_details(jd_text: str):
    jd_text_lower = jd_text.lower()

    with open(_get_skill_taxonomy_path(), "r", encoding="utf-8") as f:
        skill_data = json.load(f)

    all_skills = []
    category_hits = {cat: 0 for cat in skill_data.keys()}
    required_skills = []

    for category, skills in skill_data.items():
        for s in skills:
            s_lower = s.lower()
            all_skills.append(s_lower)
            if s_lower in jd_text_lower:
                required_skills.append(s_lower)
                category_hits[category] += 1

    # Remove dupes
    required_skills = sorted(list(set(required_skills)))

    # Determine dominant role/category
    dominant_role = None
    if required_skills:
        dominant_role = max(category_hits, key=category_hits.get)
        if category_hits[dominant_role] == 0:
            dominant_role = None

    lines = jd_text.splitlines()
    responsibilities = [
        line.strip()
        for line in lines
        if any(key in line.lower() for key in ["responsibilities", "you will", "your role", "what you'll do"])
    ]

    return {
        "required_skills": required_skills,
        "responsibilities": responsibilities,
        "all_skills": all_skills,
        "dominant_role": dominant_role,
    }
