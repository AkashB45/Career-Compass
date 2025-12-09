# backend/services/resume_parser.py
import re
import pdfplumber
from werkzeug.datastructures import FileStorage

def extract_resume_text(text: str) -> str:
    """For pasted resume text."""
    return clean_text(text)

def extract_pdf_text(file: FileStorage) -> str:
    """Extract text from uploaded PDF file."""
    if file is None:
        return ""
    try:
        with pdfplumber.open(file) as pdf:
            pages_text = []
            for page in pdf.pages:
                page_text = page.extract_text() or ""
                pages_text.append(page_text)
        full_text = "\n".join(pages_text)
        return clean_text(full_text)
    except Exception as e:
        print("PDF extraction error:", e)
        return ""

def clean_text(text: str) -> str:
    text = text.lower()
    text = re.sub(r"\s+", " ", text)
    return text.strip()
