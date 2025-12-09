# backend/services/skill_matcher.py
import re
from typing import List, Dict

# simple synonym map: resume phrase -> canonical skill
SYNONYMS = {
    "amazon web services": "aws",
    "k8s": "kubernetes",
    "docker containers": "docker",
    "gitlab ci": "ci/cd",
}

def normalize(text: str) -> str:
    text = text.lower()
    text = re.sub(r"\s+", " ", text)
    return text.strip()

def contains_skill(resume_text: str, skill: str) -> bool:
    """
    Check if a skill exists in resume text using word boundaries.
    Example: 'java' matches 'java' but not 'javascript'.
    """
    skill = skill.lower().strip()
    # handle synonyms
    for phrase, canonical in SYNONYMS.items():
        if canonical == skill and phrase in resume_text:
            return True

    # direct word match
    # allow letters, numbers, +, # in skill tokens
    pattern = r"\b" + re.escape(skill) + r"\b"
    return re.search(pattern, resume_text) is not None

def match_skills(resume_text: str, required_skills: List[str]) -> Dict[str, List[str]]:
    resume_norm = normalize(resume_text)
    required_norm = [s.lower().strip() for s in required_skills]

    matched = []
    missing = []

    for s in required_norm:
        if contains_skill(resume_norm, s):
            matched.append(s)
        else:
            missing.append(s)

    # extra skills: simple heuristic (not critical)
    extra = []

    return {
        "matched": matched,
        "missing": missing,
        "extra": extra,
    }
