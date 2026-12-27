// Every request the frontend sends to the backend goes through this file.

// >>> CONNECTION 1: the address of the FastAPI server (FRONTEND -> BACKEND)
// On Vercel, set NEXT_PUBLIC_API_URL to the Render backend link.
// Without it (on your computer) the local backend is used.
export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/+$/, ""); // drop a trailing "/"

export type Task = {
  id: number;
  title: string;
  description: string;
  done: boolean;
};

export type TaskInput = Omit<Task, "id">;

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  // This fetch() is the moment the request leaves the browser
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  // 204 (used by DELETE) has no body to read
  const data = response.status === 204 ? undefined : await response.json();

  if (!response.ok) {
    throw new Error(`${method} ${path} failed with status ${response.status}`);
  }
  return data as T;
}

// One function per endpoint in backend/main.py
export const getTasks = () => request<Task[]>("GET", "/tasks");
export const getTask = (id: number) => request<Task>("GET", `/tasks/${id}`);
export const createTask = (task: TaskInput) => request<Task>("POST", "/tasks", task);
export const replaceTask = (id: number, task: TaskInput) =>
  request<Task>("PUT", `/tasks/${id}`, task);
export const updateTask = (id: number, changes: Partial<TaskInput>) =>
  request<Task>("PATCH", `/tasks/${id}`, changes);
export const deleteTask = (id: number) => request<void>("DELETE", `/tasks/${id}`);
