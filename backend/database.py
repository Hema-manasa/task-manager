"""Everything that touches the SQLite database file lives here."""

import sqlite3
from pathlib import Path

# The database is a single file that sits next to this script.
DB_PATH = Path(__file__).parent / "tasks.db"


def get_connection():
    """Open a new connection to the database file."""
    # >>> CONNECTION 3: Python opens the SQLite file (BACKEND -> DATABASE)
    # check_same_thread=False: FastAPI may use several threads for one request
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    # Lets us read columns by name: row["title"] instead of row[1]
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Create the tasks table the first time the server starts."""
    conn = get_connection()
    with conn:  # "with" commits the change automatically
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS tasks (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                title       TEXT    NOT NULL,
                description TEXT    NOT NULL DEFAULT '',
                done        INTEGER NOT NULL DEFAULT 0
            )
            """
        )
    conn.close()
