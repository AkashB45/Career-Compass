# backend/services/tip_generator.py
def generate_tip(match_result, resume_text: str) -> str:
    missing = match_result.get("missing", [])
    matched = match_result.get("matched", [])
    text = resume_text.lower()

    total = len(matched) + len(missing)
    ratio = (len(matched) / total) if total else 0

    if missing:
        core_missing = ", ".join(missing[:3])
        if ratio < 0.4:
            return (
                f"Your current profile only covers a small portion of the required skills. "
                f"Start by learning and adding at least one project using: {core_missing}. "
                f"A short course plus a GitHub project will make a big difference."
            )
        elif ratio < 0.7:
            return (
                f"You are close to a strong match. Focus on improving or explicitly mentioning: {core_missing}. "
                f"Try to add bullet points in your resume that clearly show these skills in action."
            )
        else:
            return (
                f"You are already a strong match. Still, adding more depth in: {core_missing} "
                f"(for example, mentioning tools, frameworks, or scale) will make your application stand out."
            )

    if not missing and matched:
        if "project" in text:
            return (
                "You are a strong fit. For this role, move your most relevant project to the top of your resume and "
                "add 2–3 bullet points that describe impact (performance, scale, or users)."
            )
        return (
            "You are a strong match. Add a short summary section at the top of your resume that explicitly names the "
            "key technologies and responsibilities that overlap with this job description."
        )

    return (
        "Try to align your resume more closely with the job description: mirror important keywords, "
        "add relevant tools you know, and showcase even small projects that demonstrate those skills."
    )
