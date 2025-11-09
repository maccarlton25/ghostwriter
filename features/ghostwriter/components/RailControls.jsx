"use client";

export default function RailControls({
  showExplorer,
  showChat,
  onToggleExplorer,
  onToggleChat
}) {
  return (
    <div className="rail left-rail">
      <button
        type="button"
        className={`rail-icon ${showExplorer ? "active" : ""}`}
        onClick={onToggleExplorer}
        aria-label="Toggle explorer"
      >
        📁
      </button>
      <button
        type="button"
        className={`rail-icon ${showChat ? "active" : ""}`}
        onClick={onToggleChat}
        aria-label="Toggle chat panel"
      >
        💬
      </button>
    </div>
  );
}
