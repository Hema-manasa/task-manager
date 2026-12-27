// The pop-up and confetti shown after a task is added.
// The movement itself is defined in globals.css.

const COLORS = ["#4f46e5", "#f59e0b", "#10b981", "#ef4444", "#0ea5e9", "#ec4899"];

// 48 pieces, spread in a circle around the middle of the screen
const PIECES = Array.from({ length: 48 }, (_, i) => {
  const angle = (i / 48) * 2 * Math.PI;
  const distance = 120 + (i % 4) * 45;
  return {
    "--x": `${Math.round(Math.cos(angle) * distance)}px`,
    "--y": `${Math.round(Math.sin(angle) * distance)}px`,
    backgroundColor: COLORS[i % COLORS.length],
  } as React.CSSProperties;
});

export default function Celebration() {
  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden">
      {PIECES.map((style, i) => (
        <span key={i} className="confetti" style={style} />
      ))}
      <div role="status" className="popup rounded-2xl bg-white px-10 py-6 text-center shadow-2xl">
        <div className="text-5xl" aria-hidden="true">
          🎉
        </div>
        <p className="mt-2 text-xl font-semibold text-slate-900">Task added!</p>
      </div>
    </div>
  );
}
