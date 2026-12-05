import sqlite3
import json
from cv_model import CVProfile

DB_PATH = "cv_database.db"

def init_db():
    """Create tables if they do not exist."""
    with get_connection() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS cv_profile (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                data TEXT
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS user_preferences (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                preferred_country TEXT DEFAULT 'IN',
                preferred_cities TEXT DEFAULT '[]',
                preferred_job_titles TEXT DEFAULT '[]',
                employment_type TEXT DEFAULT 'ANY',
                workplace_preference TEXT DEFAULT 'ANY',
                experience_level TEXT DEFAULT 'ANY',
                preferred_salary TEXT DEFAULT '',
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.commit()

def get_connection():
    return sqlite3.connect(DB_PATH)

def save_cv(profile: CVProfile) -> int:
    """Save the CV profile to the database and returns its ID."""
    with get_connection() as conn:
        cursor = conn.execute("""
            INSERT INTO cv_profile (name, data) VALUES (?, ?)
        """, (profile.name, profile.model_dump_json()))
        return cursor.lastrowid

def get_latest_cv() -> CVProfile | None:
    """Retrieve the most recent CV profile from the database."""
    with get_connection() as conn:
        cursor = conn.execute("SELECT * FROM cv_profile ORDER BY id DESC LIMIT 1")
        row = cursor.fetchone()
        if row:
            return CVProfile.model_validate_json(row[3])
        return None

def save_user_preferences(prefs: dict) -> dict:
    """Save or update user search preferences."""
    country = prefs.get("preferred_country", "IN")
    cities = json.dumps(prefs.get("preferred_cities", []))
    titles = json.dumps(prefs.get("preferred_job_titles", []))
    emp_type = prefs.get("employment_type", "ANY")
    workplace = prefs.get("workplace_preference", "ANY")
    exp = prefs.get("experience_level", "ANY")
    salary = prefs.get("preferred_salary", "")

    with get_connection() as conn:
        conn.execute("""
            INSERT INTO user_preferences (
                preferred_country, preferred_cities, preferred_job_titles,
                employment_type, workplace_preference, experience_level, preferred_salary
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (country, cities, titles, emp_type, workplace, exp, salary))
        conn.commit()
    return get_user_preferences()

def get_user_preferences() -> dict:
    """Retrieve the latest user preferences or defaults."""
    with get_connection() as conn:
        cursor = conn.execute("SELECT * FROM user_preferences ORDER BY id DESC LIMIT 1")
        row = cursor.fetchone()
        if row:
            return {
                "preferred_country": row[1] or "IN",
                "preferred_cities": json.loads(row[2]) if row[2] else [],
                "preferred_job_titles": json.loads(row[3]) if row[3] else [],
                "employment_type": row[4] or "ANY",
                "workplace_preference": row[5] or "ANY",
                "experience_level": row[6] or "ANY",
                "preferred_salary": row[7] or "",
            }
        return {
            "preferred_country": "IN",
            "preferred_cities": [],
            "preferred_job_titles": [],
            "employment_type": "ANY",
            "workplace_preference": "ANY",
            "experience_level": "ANY",
            "preferred_salary": "",
        }
