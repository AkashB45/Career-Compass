# backend/routes/extract_text.py
from flask import Blueprint, request, jsonify
from services.resume_parser import extract_pdf_text

extract_bp = Blueprint("extract", __name__)

@extract_bp.route("/extract-text", methods=["POST"])
def extract_text_route():
    file = request.files.get("file")
    if not file:
        return jsonify({"error": "No file uploaded"}), 400

    text = extract_pdf_text(file)
    if not text:
        return jsonify({"error": "Could not extract text from PDF"}), 500

    return jsonify({"text": text})
