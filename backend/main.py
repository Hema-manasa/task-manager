"""FastAPI backend: receives HTTP requests and runs SQL for each one."""

import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field

from database import get_connection, init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()  # runs once, when the server starts
    yield


app = FastAPI(title="Task Manager API", lifespan=lifespan)

# On Render, set FRONTEND_URL to the Vercel link of the frontend.
ALLOWED_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000"]
if os.getenv("FRONTEND_URL"):
    # Browsers send the address without a trailing "/"
    ALLOWED_ORIGINS.append(os.environ["FRONTEND_URL"].strip().rstrip("/"))

# >>> CONNECTION 2: allow the browser page on port 3000 to call this server
# on port 8000. Without this the browser blocks the response (CORS).
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- Shapes of the data the API accepts ----------

class TaskIn(BaseModel):
    """Body for POST and PUT: a whole task."""

    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=100)
    description: str = Field(default="", max_length=500)
    done: bool = False


class TaskPatch(BaseModel):
    """Body for PATCH: only the fields you want to change."""

    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(default=None, min_length=1, max_length=100)
    description: str = Field(default=None, max_length=500)
    done: bool = None


# ---------- Helpers ----------

def get_db():
    """Give each request its own connection and close it afterwards."""
    conn = get_connection()
    try:
        yield conn
    finally:
        conn.close()


# scope="function" closes the connection before the response is sent
DB = Depends(get_db, scope="function")


def find_task(conn, task_id: int) -> dict:
    # The ? is a placeholder. It keeps user input from being run as SQL.
    row = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return {**dict(row), "done": bool(row["done"])}


# ---------- Endpoints ----------
# Each @app.<method>("path") line links a URL to the function below it.

# GET: read all tasks
@app.get("/tasks")
def list_tasks(conn=DB):
    rows = conn.execute("SELECT * FROM tasks ORDER BY id DESC").fetchall()
    return [{**dict(row), "done": bool(row["done"])} for row in rows]


# GET: read one task
@app.get("/tasks/{task_id}")
def get_task(task_id: int, conn=DB):
    return find_task(conn, task_id)


# POST: create a task
@app.post("/tasks", status_code=201)
def create_task(task: TaskIn, conn=DB):
    with conn:
        cursor = conn.execute(
            "INSERT INTO tasks (title, description, done) VALUES (?, ?, ?)",
            (task.title, task.description, task.done),
        )
    return find_task(conn, cursor.lastrowid)


# PUT: replace the whole task
@app.put("/tasks/{task_id}")
def replace_task(task_id: int, task: TaskIn, conn=DB):
    find_task(conn, task_id)  # 404 if it does not exist
    with conn:
        conn.execute(
            "UPDATE tasks SET title = ?, description = ?, done = ? WHERE id = ?",
            (task.title, task.description, task.done, task_id),
        )
    return find_task(conn, task_id)


# PATCH: change only the fields that were sent
@app.patch("/tasks/{task_id}")
def update_task(task_id: int, changes: TaskPatch, conn=DB):
    current = find_task(conn, task_id)
    updated = {**current, **changes.model_dump(exclude_unset=True)}
    with conn:
        conn.execute(
            "UPDATE tasks SET title = ?, description = ?, done = ? WHERE id = ?",
            (updated["title"], updated["description"], updated["done"], task_id),
        )
    return find_task(conn, task_id)


# DELETE: remove a task
@app.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: int, conn=DB):
    find_task(conn, task_id)
    with conn:
        conn.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
    return Response(status_code=204)  # 204 = success, nothing to send back
