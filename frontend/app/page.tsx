"use client"; // runs in the browser, so it can react to clicks and call the API

import { useEffect, useRef, useState } from "react";
import Celebration from "./celebration";
import {
  Task,
  createTask,
  deleteTask,
  getTask,
  getTasks,
  replaceTask,
  updateTask,
} from "./lib/api";

type Filter = "all" | "todo" | "done";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "todo", label: "To do" },
  { id: "done", label: "Completed" },
];

const field =
  "w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-base outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200";
const primary =
  "rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white hover:bg-indigo-700 disabled:opacity-50";
const secondary =
  "rounded-lg border border-slate-300 bg-white px-5 py-3 font-medium text-slate-700 hover:bg-slate-100";
const rowButton = "rounded-md px-3 py-2 text-sm font-medium hover:bg-slate-100";
const dialog =
  "m-auto w-[min(28rem,calc(100%-2rem))] rounded-2xl bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-900/50";

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  // Goes up by one for every task added; 0 means no celebration on screen
  const [celebration, setCelebration] = useState(0);
  const [showCelebration, setShowCelebration] = useState(false);
  const editDialog = useRef<HTMLDialogElement>(null);
  const deleteDialog = useRef<HTMLDialogElement>(null);

  // Loads the list from the backend
  async function refresh() {
    try {
      setTasks(await getTasks());
      setError("");
    } catch {
      setError("We couldn't load your tasks. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  // When the page first opens, load the tasks
  useEffect(() => {
    getTasks()
      .then(setTasks)
      .catch(() =>
        setError("We couldn't load your tasks. Please check your connection and try again."),
      )
      .finally(() => setLoading(false));
  }, []);

  // Hide the confirmation message after a few seconds
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  // Take the celebration off the screen when its animation is over
  useEffect(() => {
    if (!showCelebration) return;
    const timer = setTimeout(() => setShowCelebration(false), 1800);
    return () => clearTimeout(timer);
  }, [showCelebration, celebration]);

  // Runs a change, reloads the list, then tells the user what happened
  async function run(action: () => Promise<unknown>, success = "") {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
      await refresh();
      setMessage(success);
    } catch {
      setError("Sorry, that didn't work. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    run(async () => {
      await createTask({ title, description: note, done: false });
      setTitle("");
      setNote("");
      setFilter("all");
      setSearch("");
      setCelebration((n) => n + 1);
      setShowCelebration(true);
    });
  }

  // Get the latest copy of the task before showing the edit window
  function openEdit(id: number) {
    run(async () => {
      setEditing(await getTask(id));
      editDialog.current?.showModal();
    });
  }

  function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    const { id, ...changes } = editing;
    editDialog.current?.close();
    run(() => replaceTask(id, changes), "Changes saved");
  }

  function askDelete(task: Task) {
    setDeleting(task);
    deleteDialog.current?.showModal();
  }

  function confirmDelete() {
    if (!deleting) return;
    deleteDialog.current?.close();
    run(() => deleteTask(deleting.id), "Task deleted");
  }

  const completed = tasks.filter((t) => t.done).length;
  const percent = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  const query = search.trim().toLowerCase();
  const visible = tasks.filter(
    (t) =>
      (filter === "all" || t.done === (filter === "done")) &&
      `${t.title} ${t.description}`.toLowerCase().includes(query),
  );

  const emptyText = query
    ? "No tasks match your search."
    : tasks.length === 0
      ? "You have no tasks yet. Add your first one above."
      : filter === "done"
        ? "Nothing completed yet. Tick a task when you finish it."
        : "All done. Great work!";

  return (
    <main className="min-h-screen flex-1 bg-slate-100 px-4 py-8 text-slate-900 sm:py-12">
      <div className="mx-auto max-w-2xl space-y-6">
        <header>
          <h1 className="text-3xl font-bold">My Tasks</h1>
          <p className="mt-1 text-slate-600">
            Write down what you need to do, and tick it off when it&apos;s done.
          </p>
        </header>

        {tasks.length > 0 && (
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="mb-2 font-medium">
              {completed} of {tasks.length} {tasks.length === 1 ? "task" : "tasks"} completed
            </p>
            <progress
              className="h-2 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-indigo-600 [&::-webkit-progress-bar]:bg-slate-200 [&::-webkit-progress-value]:bg-indigo-600"
              value={percent}
              max={100}
              aria-label="Progress"
            />
          </div>
        )}

        <form onSubmit={addTask} className="space-y-3 rounded-2xl bg-white p-5 shadow-sm">
          <label className="block">
            <span className="mb-1 block font-medium">What do you need to do?</span>
            <input
              className={field}
              placeholder="For example: Buy groceries"
              maxLength={100}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-slate-600">Extra details (optional)</span>
            <input
              className={field}
              placeholder="For example: Milk, bread and eggs"
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <button className={`${primary} w-full`} disabled={busy}>
            Add task
          </button>
        </form>

        {error && (
          <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">
            {error}{" "}
            <button className="font-semibold underline" onClick={refresh}>
              Try again
            </button>
          </div>
        )}

        {tasks.length > 0 && (
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex rounded-lg bg-slate-200 p-1">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  aria-pressed={filter === f.id}
                  onClick={() => setFilter(f.id)}
                  className={`flex-1 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium ${
                    filter === f.id ? "bg-white shadow-sm" : "text-slate-600"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <input
              className={`${field} sm:flex-1`}
              type="search"
              placeholder="Search your tasks"
              aria-label="Search your tasks"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}

        {loading ? (
          <p className="text-center text-slate-600">Loading your tasks…</p>
        ) : visible.length === 0 ? (
          !error && (
            <p className="rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center text-slate-600">
              {emptyText}
            </p>
          )
        ) : (
          <ul className="space-y-3">
            {visible.map((task) => (
              <li key={task.id} className="rounded-2xl bg-white p-4 shadow-sm">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-6 shrink-0 accent-indigo-600"
                    checked={task.done}
                    disabled={busy}
                    onChange={() =>
                      run(
                        () => updateTask(task.id, { done: !task.done }),
                        task.done ? "Moved back to To do" : "Nice, task completed",
                      )
                    }
                  />
                  <span className="min-w-0 break-words">
                    <span
                      className={`block text-lg font-medium ${task.done ? "text-slate-400 line-through" : ""}`}
                    >
                      {task.title}
                    </span>
                    {task.description && (
                      <span className="block text-slate-600">{task.description}</span>
                    )}
                  </span>
                </label>
                <div className="mt-2 flex justify-end gap-1">
                  <button
                    className={`${rowButton} text-indigo-700`}
                    disabled={busy}
                    onClick={() => openEdit(task.id)}
                  >
                    Edit
                  </button>
                  <button
                    className={`${rowButton} text-red-700`}
                    disabled={busy}
                    onClick={() => askDelete(task)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <dialog ref={editDialog} className={dialog} aria-label="Edit task">
        {editing && (
          <form onSubmit={saveEdit} className="space-y-4">
            <h2 className="text-xl font-semibold">Edit task</h2>
            <label className="block">
              <span className="mb-1 block font-medium">Task</span>
              <input
                className={field}
                maxLength={100}
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-medium">Extra details</span>
              <textarea
                className={field}
                rows={3}
                maxLength={500}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" className={secondary} onClick={() => editDialog.current?.close()}>
                Cancel
              </button>
              <button className={primary}>Save changes</button>
            </div>
          </form>
        )}
      </dialog>

      <dialog ref={deleteDialog} className={dialog} aria-label="Delete task">
        <h2 className="text-xl font-semibold">Delete this task?</h2>
        <p className="mt-2 break-words text-slate-600">
          &ldquo;{deleting?.title}&rdquo; will be removed for good.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button className={secondary} onClick={() => deleteDialog.current?.close()}>
            Keep it
          </button>
          <button
            className="rounded-lg bg-red-600 px-5 py-3 font-medium text-white hover:bg-red-700"
            onClick={confirmDelete}
          >
            Delete
          </button>
        </div>
      </dialog>

      {showCelebration && <Celebration key={celebration} />}

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-6 flex justify-center">
        {message && (
          <span className="rounded-full bg-slate-900 px-5 py-3 text-sm text-white shadow-lg">
            {message}
          </span>
        )}
      </div>
    </main>
  );
}
