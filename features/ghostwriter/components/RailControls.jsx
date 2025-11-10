"use client";

import Image from "next/image";

export default function RailControls({
  showExplorer,
  showChat,
  onToggleExplorer,
  onToggleChat
}) {
  return (
    <div className="rail left-rail">
      <div className="rail-logo">
        <Image
          src="/images/ghostwriter.png"
          alt="Ghostwriter mark"
          width={32}
          height={32}
          priority
        />
      </div>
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
