import sqlite3
import json
from cv_model import CVProfile

DB_PATH = "cv_database.db"


def _ensure_column(conn: sqlite3.Connection, table: str, column_def: str) -> None:
    try:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {column_def}")
    except sqlite3.OperationalError:
        pass


def init_db():
    """Create tables if they do not exist and apply non-destructive migrations."""
    with get_connection() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS cv_profile (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                data TEXT,
                user_id TEXT NOT NULL DEFAULT 'default'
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
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                user_id TEXT NOT NULL DEFAULT 'default'
            )
        """)
        _ensure_column(conn, "cv_profile", "user_id TEXT NOT NULL DEFAULT 'default'")
        _ensure_column(conn, "user_preferences", "user_id TEXT NOT NULL DEFAULT 'default'")
        conn.commit()


def get_connection():
    return sqlite3.connect(DB_PATH)


def save_cv(profile: CVProfile, user_id: str = "default") -> int:
    """Save the CV profile for a user/session to the database and return its ID."""
    with get_connection() as conn:
        cursor = conn.execute(
            "INSERT INTO cv_profile (name, data, user_id) VALUES (?, ?, ?)",
            (profile.name, profile.model_dump_json(), user_id or "default"),
        )
        return cursor.lastrowid


def get_latest_cv(user_id: str = "default") -> CVProfile | None:
    """Retrieve the most recent CV profile for a user/session."""
    with get_connection() as conn:
        cursor = conn.execute(
            "SELECT data FROM cv_profile WHERE user_id = ? ORDER BY id DESC LIMIT 1",
            (user_id or "default",),
        )
        row = cursor.fetchone()
        if row and row[0]:
            return CVProfile.model_validate_json(row[0])
        return None


def save_user_preferences(prefs: dict, user_id: str = "default") -> dict:
    """Save or update user search preferences for a user/session."""
    uid = user_id or "default"
    country = prefs.get("preferred_country", "IN")
    cities = json.dumps(prefs.get("preferred_cities", []))
    titles = json.dumps(prefs.get("preferred_job_titles", []))
    emp_type = prefs.get("employment_type", "ANY")
    workplace = prefs.get("workplace_preference", "ANY")
    exp = prefs.get("experience_level", "ANY")
    salary = prefs.get("preferred_salary", "")

    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO user_preferences (
                preferred_country, preferred_cities, preferred_job_titles,
                employment_type, workplace_preference, experience_level, preferred_salary, user_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (country, cities, titles, emp_type, workplace, exp, salary, uid),
        )
        conn.commit()
    return get_user_preferences(user_id=uid)


def get_user_preferences(user_id: str = "default") -> dict:
    """Retrieve the latest user preferences for a user/session or defaults."""
    with get_connection() as conn:
        cursor = conn.execute(
            """
            SELECT preferred_country, preferred_cities, preferred_job_titles,
                   employment_type, workplace_preference, experience_level, preferred_salary
            FROM user_preferences
            WHERE user_id = ?
            ORDER BY id DESC LIMIT 1
            """,
            (user_id or "default",),
        )
        row = cursor.fetchone()
        if row:
            return {
                "preferred_country": row[0] or "IN",
                "preferred_cities": json.loads(row[1]) if row[1] else [],
                "preferred_job_titles": json.loads(row[2]) if row[2] else [],
                "employment_type": row[3] or "ANY",
                "workplace_preference": row[4] or "ANY",
                "experience_level": row[5] or "ANY",
                "preferred_salary": row[6] or "",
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
