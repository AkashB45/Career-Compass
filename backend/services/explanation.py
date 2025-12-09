# backend/services/explanation.py
from typing import List

def generate_explanation(matched: List[str], missing: List[str]) -> str:
    total = len(matched) + len(missing)
    parts = []

    if total > 0:
        percentage = round((len(matched) / total) * 100)
        parts.append(
            f"You currently match {len(matched)} out of {total} key skills from the job description ({percentage}%)."
        )

    if matched:
        parts.append(
            f"Good alignment in: {', '.join(matched[:6])}."
        )

    if missing:
        parts.append(
            f"However, you're missing or have not highlighted: {', '.join(missing[:6])}."
        )
    else:
        parts.append("You appear to cover all the primary required skills mentioned.")

    return " ".join(parts)
