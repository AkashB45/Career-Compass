import sqlite3, json

def init_db():
    conn = sqlite3.connect("history.db")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS analyses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            score INTEGER,
            matched TEXT,
            missing TEXT,
            explanation TEXT,
            tip TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.close()

def save_analysis(score, matched, missing, explanation, tip):
    conn = sqlite3.connect("history.db")
    conn.execute("""
        INSERT INTO analyses(score, matched, missing, explanation, tip)
        VALUES(?, ?, ?, ?, ?)
    """, (score, json.dumps(matched), json.dumps(missing), explanation, tip))
    conn.commit()
    conn.close()

def get_analyses():
    conn = sqlite3.connect("history.db")
    cur = conn.execute("SELECT * FROM analyses ORDER BY created_at DESC")
    rows = cur.fetchall()
    conn.close()
    return rows
