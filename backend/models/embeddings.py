from sentence_transformers import SentenceTransformer
import numpy as np

# Load once at startup
model = SentenceTransformer("all-MiniLM-L6-v2")

def embed_text(text: str):
    return model.encode(text, convert_to_numpy=True)

def embed_list(texts):
    return model.encode(texts, convert_to_numpy=True)
