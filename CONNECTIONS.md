# How the frontend, backend and database connect

```
Browser (Next.js, port 3000)  --HTTP + JSON-->  FastAPI (port 8000)  --SQL-->  backend/tasks.db
   frontend/app/page.tsx                          backend/main.py                 (SQLite file)
   frontend/app/lib/api.ts                        backend/database.py
```

## The three connection lines

| # | Connection | File and line | Code |
|---|---|---|---|
| 1 | Frontend → backend | [api.ts line 6](frontend/app/lib/api.ts#L6) and [line 21](frontend/app/lib/api.ts#L21) | `API_URL` (local address unless `NEXT_PUBLIC_API_URL` is set), then `fetch(...)` |
| 2 | Backend accepts the frontend | [main.py line 29](backend/main.py#L29) | `app.add_middleware(CORSMiddleware, ...)` |
| 3 | Backend → database | [database.py line 14](backend/database.py#L14) | `sqlite3.connect(DB_PATH, ...)` |

Search the code for `>>> CONNECTION` to jump to them.

## Every endpoint, from click to SQL

| What you do | page.tsx | api.ts | main.py | SQL |
|---|---|---|---|---|
| Open the page | line 65 `getTasks()` | line 37 | line 86 `@app.get("/tasks")` | `SELECT` all |
| Click Edit | line 120 `getTask()` | line 38 | line 93 `@app.get("/tasks/{task_id}")` | `SELECT` one |
| Click Add task | line 107 `createTask()` | line 39 | line 99 `@app.post` | `INSERT` |
| Click Save changes | line 130 `replaceTask()` | line 40 | line 110 `@app.put` | `UPDATE` |
| Tick the checkbox | line 268 `updateTask()` | line 42 | line 122 `@app.patch` | `UPDATE` |
| Click Delete, then confirm | line 141 `deleteTask()` | line 44 | line 135 `@app.delete` | `DELETE` |

## Follow one request: adding a task

1. `page.tsx` calls `createTask({...})`.
2. `api.ts` sends `POST http://localhost:8000/tasks` with the task as JSON.
3. FastAPI matches `@app.post("/tasks")` and checks the JSON against `TaskIn`.
4. `get_db()` opens a connection to `tasks.db`.
5. `INSERT INTO tasks ...` saves the row.
6. FastAPI sends the new task back as JSON with status `201`.
7. The page calls `GET /tasks` again and redraws the list.

## PUT and PATCH

- `PUT` replaces the whole task, so you send every field.
- `PATCH` changes part of a task, so you send only what changed, such as `{"done": true}`.

The app itself hides these technical details. To watch the requests, press F12 in your browser and open the **Network** tab.

## Status codes you will see

`200` OK, `201` created, `204` deleted (no body), `404` no such task, `422` invalid data.

## Run it

Use two PowerShell terminals, both starting in the `Example folder`.

Backend:

```powershell
backend\venv\Scripts\python.exe -m uvicorn main:app --app-dir backend --reload --port 8000
```

Frontend:

```powershell
npm --prefix frontend run dev
```

- App: http://localhost:3000
- Interactive API page, where you can try each endpoint by hand: http://localhost:8000/docs

The database file `backend/tasks.db` is created automatically when the backend starts.

## Deployed (Vercel + Render)

| Where | Environment variable | Value |
|---|---|---|
| Vercel (frontend) | `NEXT_PUBLIC_API_URL` | the Render backend link |
| Render (backend) | `FRONTEND_URL` | the Vercel frontend link |

Redeploy Vercel after adding its variable, because the value is built into the page.
