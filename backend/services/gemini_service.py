# backend/services/gemini_service.py
import os
from dotenv import load_dotenv
from google import genai  # pip install google-genai

load_dotenv()

API_KEY = os.getenv("GOOGLE_API_KEY")

if not API_KEY:
    # You can choose to raise, but for dev we just log and return fallback text
    print("⚠ GOOGLE_API_KEY is not set. Gemini features will return fallback text.")

client = genai.Client(api_key=API_KEY) if API_KEY else None


def generate_text(prompt: str, model: str = "gemini-2.5-flash") -> str:
    """
    Small helper around Gemini text generation.
    Returns plain text. If API key is missing or call fails, returns a fallback string.
    """
    if not client:
        return "AI service unavailable (missing API key)."

    try:
        response = client.models.generate_content(
            model=model,
            contents=prompt,
        )
        return getattr(response, "text", "") or "AI service returned no text."
    except Exception as e:
        print("Gemini error:", e)
        return "AI service unavailable at the moment."
