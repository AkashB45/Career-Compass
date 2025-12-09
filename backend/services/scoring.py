# backend/services/scoring.py
from typing import Dict, Tuple

def calculate_score(match_result: Dict, resume_text: str) -> Tuple[float, str]:
    matched = match_result.get("matched", [])
    missing = match_result.get("missing", [])
    total = len(matched) + len(missing)

    if total == 0:
        return 5.0, "Insufficient JD Data"

    ratio = len(matched) / total
    score = round(ratio * 10, 1)

    if score >= 8:
        label = "Strong Match"
    elif score >= 5:
        label = "Decent Match"
    elif score >= 3:
        label = "Needs Improvement"
    else:
        label = "Weak Match"

    return score, label
