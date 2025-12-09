# backend/app.py
from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv

# Existing blueprints
from routes.analyze import analyze_bp
from routes.career_query import query_bp
from routes.extract_text import extract_bp
from routes.ai_enhance import ai_bp
from routes.history import history_bp
from routes.suggest_roles import roles_bp


# NEW
from routes.roadmap_ai import roadmap_bp
from routes.history_roadmap import history_roadmap_bp
from routes.cover_letter import cover_bp
from routes.resume_improver import resume_bp
from routes.interview import interview_bp
from routes.history_chat import chat_history_bp

load_dotenv()

app = Flask(__name__)

# Global CORS
CORS(
    app,
    resources={r"/*": {"origins": "*"}},
)


@app.after_request
def apply_cors(resp):
    resp.headers["Access-Control-Allow-Origin"] = "*"
    resp.headers["Access-Control-Allow-Headers"] = "*"
    resp.headers["Access-Control-Allow-Methods"] = "*"
    return resp


# Register blueprints
app.register_blueprint(analyze_bp, url_prefix="/analyze")
app.register_blueprint(query_bp, url_prefix="/career-query")
app.register_blueprint(extract_bp)
app.register_blueprint(ai_bp)
app.register_blueprint(history_bp)
app.register_blueprint(roles_bp)

# NEW
app.register_blueprint(roadmap_bp, url_prefix="/roadmap")
app.register_blueprint(history_roadmap_bp, url_prefix="/history")
app.register_blueprint(cover_bp, url_prefix="/api")
app.register_blueprint(resume_bp, url_prefix="/resume-improver")
app.register_blueprint(interview_bp, url_prefix="/interview")
app.register_blueprint(chat_history_bp)

@app.route("/health")
def health():
    return {"status": "CareerCompass backend running"}


if __name__ == "__main__":
    app.run(port=5000, debug=True)
