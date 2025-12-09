import json
import os
from models.embeddings import embed_text, embed_list
from sklearn.metrics.pairwise import cosine_similarity

def _get_kb_path():
    current_dir = os.path.dirname(os.path.abspath(__file__))
    return os.path.join(current_dir, "..", "data", "knowledge_base.json")

with open(_get_kb_path(), "r", encoding="utf-8") as f:
    KB = json.load(f)

kb_texts = [item["text"] for item in KB]
kb_embeddings = embed_list(kb_texts)

def career_rag(question: str) -> str:
    q_emb = embed_text(question)
    scores = cosine_similarity([q_emb], kb_embeddings)[0]

    best_idx = scores.argmax()
    best_score = scores[best_idx]

    if best_score < 0.4:
        return "I don't have a very specific answer for that. Try asking about skills or preparation for roles like frontend developer, backend developer, data scientist, or DevOps engineer."

    return kb_texts[best_idx]
