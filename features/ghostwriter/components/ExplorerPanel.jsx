"use client";

import { CaretIcon, FolderIcon, GenericFileIcon } from "./icons.jsx";

export default function ExplorerPanel({
  showExplorer,
  showChat,
  tree,
  activeFileId,
  expandedFolders,
  dirtyFileIds,
  editingNodeId,
  editingName,
  editingSource,
  renameInputRef,
  contextMenu,
  dragTargetId,
  rootDragHover,
  onCreateFile,
  onCreateFolder,
  onOpenFile,
  onToggleFolder,
  onStartRename,
  onRenameChange,
  onRenameKeyDown,
  onRenameBlur,
  onDragStart,
  onDragEnd,
  onDragOverFolder,
  onDragLeaveFolder,
  onDropOnFolder,
  onRootDragOver,
  onRootDragLeave,
  onRootDrop,
  onContextMenu,
  onContextMenuAction
}) {
  const activePanel = showExplorer ? "Explorer" : "Chat";

  return (
    <aside
      className={`sidebar composite ${showExplorer || showChat ? "" : "collapsed"}`}
      aria-label="File explorer"
    >
      <div className="sidebar-header">
        <span>{activePanel}</span>
      </div>
      {showExplorer ? (
        <div className="sidebar-content">
          <div className="sidebar-toolbar">
            <button type="button" onClick={onCreateFile}>
              + File
            </button>
            <button type="button" onClick={onCreateFolder}>
              + Folder
            </button>
          </div>
          <div className="file-tree-wrapper">
            {tree.length ? (
              <ul className="file-tree">
                {tree.map((node) =>
                  renderNode({
                    node,
                    depth: 0,
                    activeFileId,
                    expandedFolders,
                    dirtyFileIds,
                    editingNodeId,
                    editingName,
                    editingSource,
                    renameInputRef,
                    dragTargetId,
                    onOpenFile,
                    onToggleFolder,
                    onStartRename,
                    onRenameChange,
                    onRenameKeyDown,
                    onRenameBlur,
                    onDragStart,
                    onDragEnd,
                    onDragOverFolder,
                    onDragLeaveFolder,
                    onDropOnFolder,
                    onContextMenu
                  })
                )}
              </ul>
            ) : (
              <p className="muted small">No files yet.</p>
            )}
          </div>
        </div>
      ) : (
        <div className="sidebar-content chat-placeholder">
          <p className="muted">Chat assistant coming soon.</p>
          <p className="muted">Reserve this space for debugging prompts or QA.</p>
        </div>
      )}

      {showExplorer && (
        <div className="sidebar-footer">
          {rootDragHover && (
            <div
              className={`root-dropzone ${rootDragHover ? "active" : ""}`}
              onDragOver={onRootDragOver}
              onDragEnter={onRootDragOver}
              onDragLeave={onRootDragLeave}
              onDrop={onRootDrop}
            >
              Drop here to move to root
            </div>
          )}
          <div className="explorer-tips">
            <p className="tips-heading">Tab with AI</p>
            <p>
              <strong>Completions:</strong> Press <kbd>Tab</kbd> to generate ghost-suggestions. Press <kbd>Tab</kbd> again to accept.
            </p>
            <p>
              <strong>Replacements:</strong> Select text, then hit <kbd>Tab</kbd> to see an alternative. Press <kbd>Tab</kbd> apply, or continue typing to dismiss.
            </p>
          </div>
        </div>
      )}

      {contextMenu && (
        <div
          className="file-context-menu"
          style={{
            top: `${contextMenu.y}px`,
            left: `${contextMenu.x}px`
          }}
        >
          <button type="button" onClick={() => onContextMenuAction("rename")}>
            Rename
          </button>
          <button type="button" onClick={() => onContextMenuAction("duplicate")}>
            Make a Copy
          </button>
          <button
            type="button"
            onClick={() => onContextMenuAction("delete")}
            disabled={contextMenu.disableDelete}
          >
            Delete
          </button>
        </div>
      )}
    </aside>
  );
}

function renderNode({
  node,
  depth,
  activeFileId,
  expandedFolders,
  dirtyFileIds,
  editingNodeId,
  editingName,
  editingSource,
  renameInputRef,
  dragTargetId,
  onOpenFile,
  onToggleFolder,
  onStartRename,
  onRenameChange,
  onRenameKeyDown,
  onRenameBlur,
  onDragStart,
  onDragEnd,
  onDragOverFolder,
  onDragLeaveFolder,
  onDropOnFolder,
  onContextMenu
}) {
  const isFolder = node.type === "folder";
  const isExpanded = isFolder ? expandedFolders.has(node.id) : false;
  const isActive = node.id === activeFileId;
  const isDirty = node.type === "file" && dirtyFileIds.has(node.id);
  const isEditing = editingNodeId === node.id && editingSource === "explorer";

  const paddingLeft = depth * 12 + 2;

  const nodeContent = (
    <button
      type="button"
      className={`file-entry ${isFolder ? "folder" : "file"} ${
        isActive ? "active" : ""
      } ${dragTargetId === node.id ? "drag-target" : ""}`}
      style={{ paddingLeft: `${paddingLeft}px` }}
      onClick={() =>
        isFolder ? onToggleFolder(node.id) : onOpenFile(node.id)
      }
      onContextMenu={(event) => onContextMenu(event, node)}
      draggable={!isEditing}
      onDragStart={(event) => onDragStart(event, node)}
      onDragEnd={onDragEnd}
      onDragOver={(event) => (isFolder ? onDragOverFolder(event, node) : undefined)}
      onDragLeave={() => (isFolder ? onDragLeaveFolder(node) : undefined)}
      onDrop={(event) => (isFolder ? onDropOnFolder(event, node) : undefined)}
      onDoubleClick={(event) => {
        event.stopPropagation();
        onStartRename(node, "explorer");
      }}
    >
      <span
        className={`folder-caret ${isFolder ? "" : "spacer"} ${
          isExpanded ? "open" : ""
        }`}
        aria-hidden="true"
      >
        <CaretIcon hidden={!isFolder} />
      </span>
      <span className="file-icon">
        {isFolder ? <FolderIcon /> : <GenericFileIcon />}
      </span>
      {isEditing ? (
        <input
          ref={(element) => {
            if (isEditing) renameInputRef.current = element;
          }}
          className="file-rename-input"
          value={editingName}
          onChange={onRenameChange}
          onKeyDown={onRenameKeyDown}
          onBlur={onRenameBlur}
          onClick={(event) => event.stopPropagation()}
        />
      ) : (
        <span className="file-name">
          {node.name}
          {isDirty ? "*" : ""}
        </span>
      )}
    </button>
  );

  return (
    <li key={node.id} className="file-node">
      {nodeContent}
      {isFolder && isExpanded && node.children?.length ? (
        <ul className="file-tree nested">
          {node.children.map((child) =>
            renderNode({
              node: child,
              depth: depth + 1,
              activeFileId,
              expandedFolders,
              dirtyFileIds,
              editingNodeId,
              editingName,
              editingSource,
              renameInputRef,
              dragTargetId,
              onOpenFile,
              onToggleFolder,
              onStartRename,
              onRenameChange,
              onRenameKeyDown,
              onRenameBlur,
              onDragStart,
              onDragEnd,
              onDragOverFolder,
              onDragLeaveFolder,
              onDropOnFolder,
              onContextMenu
            })
          )}
        </ul>
      ) : null}
    </li>
  );
}
