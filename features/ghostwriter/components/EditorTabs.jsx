"use client";

export default function EditorTabs({
  openFileIds,
  files,
  activeFileId,
  dirtyFileIds,
  isPreview,
  isDirty,
  saveStatus,
  editingNodeId,
  editingName,
  editingSource,
  renameInputRef,
  onSelectTab,
  onCloseTab,
  onCreateFile,
  onTogglePreview,
  onSave,
  onStartRename,
  onRenameChange,
  onRenameKeyDown,
  onRenameBlur
}) {
  return (
    <div className="editor-tabs">
      {openFileIds.map((id) => {
        const file = files.find((f) => f.id === id);
        if (!file) return null;
        const isActive = id === activeFileId;
        const isDirtyFile = dirtyFileIds.has(id);
        const isEditing = editingNodeId === id && editingSource === "tab";
        return (
          <button
            type="button"
            key={id}
            className={`editor-tab ${isActive ? "active" : ""}`}
            onClick={() => onSelectTab(id)}
            onDoubleClick={(event) => {
              event.stopPropagation();
              onStartRename(file, "tab");
            }}
          >
            {isEditing ? (
              <input
                ref={(element) => {
                  if (isEditing) renameInputRef.current = element;
                }}
                className="tab-rename-input"
                value={editingName}
                onChange={onRenameChange}
                onKeyDown={onRenameKeyDown}
                onBlur={onRenameBlur}
                onClick={(event) => event.stopPropagation()}
              />
            ) : (
              <span className="tab-label">
                {file.name}
                {isDirtyFile ? "*" : ""}
              </span>
            )}
            {openFileIds.length > 1 && (
              <span
                className="tab-close"
                role="button"
                aria-label={`Close ${file.name}`}
                onClick={(event) => {
                  event.stopPropagation();
                  onCloseTab(id);
                }}
              >
                ×
              </span>
            )}
          </button>
        );
      })}
      <button
        type="button"
        className="editor-tab add"
        aria-label="Open new file"
        onClick={onCreateFile}
      >
        +
      </button>
      <div className="tab-spacer" />
      <div className="tab-actions">
        <div className="tab-toggle">
          <button
            type="button"
            className={!isPreview ? "active" : ""}
            onClick={() => onTogglePreview(false)}
          >
            Editor
          </button>
          <button
            type="button"
            className={isPreview ? "active" : ""}
            onClick={() => onTogglePreview(true)}
          >
            Preview
          </button>
        </div>
        <button
          type="button"
          className={`save-button ${isDirty ? "dirty" : ""}`}
          onClick={onSave}
          disabled={!isDirty}
          aria-label="Save workspace"
        >
          <svg viewBox="0 0 20 20" width="14" height="14">
            <path
              d="M4 4h9l3 3v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M8 4v4h4V4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect
              x="7"
              y="11"
              width="6"
              height="4"
              rx="0.7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <span className="save-status-text">{saveStatus}</span>
      </div>
    </div>
  );
}
