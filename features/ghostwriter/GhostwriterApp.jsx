"use client";

import { marked } from "marked";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import ExplorerPanel from "./components/ExplorerPanel.jsx";
import EditorSurface from "./components/EditorSurface.jsx";
import EditorTabs from "./components/EditorTabs.jsx";
import RailControls from "./components/RailControls.jsx";
import WelcomeModal from "./components/WelcomeModal.jsx";

import {
  FILES_STORAGE_KEY,
  collectFileIds,
  collectFolderIds,
  duplicateNodeInTree,
  findFileNode,
  findNode,
  flattenFiles,
  generateId,
  getInitialTree,
  isDescendant,
  moveNode,
  removeNodeById,
  updateNodeById
} from "./lib/fileTree.js";
import {
  DEFAULT_CONTINUATIONS,
  STRUCTURE_TRIGGERS
} from "./lib/constants.js";
import {
  adjustSuggestionText,
  determineSuggestion,
  flattenEditorContent,
  getEditorContext,
  insertTextAtCaret,
  isCaretAtLineStart
} from "./lib/suggestions.js";

export default function GhostwriterApp() {
  const initialTreeRef = useRef(getInitialTree());
  const treeRef = useRef(initialTreeRef.current);
  const editorRef = useRef(null);
  const ghostSpanRef = useRef(null);
  const suppressSelectionClearRef = useRef(false);
  const replacementRef = useRef(null);
  const placeholderSpanRef = useRef(null);
  const placeholderCycleRef = useRef(0);
  const continuationIndexRef = useRef(0);
  const renameInputRef = useRef(null);

  const [, setStateLabel] = useState("Idle");
  const [, setTriggerLabel] = useState("—");
  const [suggestionText, setSuggestionText] = useState("");
  const [isPreview, setIsPreview] = useState(false);
  const [previewHtml, setPreviewHtml] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showExplorer, setShowExplorer] = useState(true);
  const [showChat, setShowChat] = useState(false);
  const [tree, setTree] = useState(initialTreeRef.current);
  const [openFileIds, setOpenFileIds] = useState(() => {
    const initialFiles = flattenFiles(initialTreeRef.current);
    return initialFiles.length ? [initialFiles[0].id] : [];
  });
  const [activeFileId, setActiveFileId] = useState(() => {
    const first = flattenFiles(initialTreeRef.current)[0];
    return first?.id ?? null;
  });
  const [contextMenu, setContextMenu] = useState(null);
  const [expandedFolders, setExpandedFolders] = useState(() => new Set());
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState("Saved");
  const [dirtyFileIds, setDirtyFileIds] = useState(() => new Set());
  const dragNodeRef = useRef(null);
  const [dragTargetId, setDragTargetId] = useState(null);
  const [rootDragHover, setRootDragHover] = useState(false);
  const [editingNodeId, setEditingNodeId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [editingSource, setEditingSource] = useState(null);
  const [showWelcome, setShowWelcome] = useState(false);

  const activeSuggestion = Boolean(suggestionText);
  const flatFiles = useMemo(() => flattenFiles(tree), [tree]);
  const activeFile =
    flatFiles.find((file) => file.id === activeFileId) || flatFiles[0] || null;
  const isEditorEmpty = !activeFile?.content?.trim();

  useEffect(() => {
    treeRef.current = tree;
    if (typeof window === "undefined") return;
    window.localStorage.setItem(FILES_STORAGE_KEY, JSON.stringify(tree));
  }, [tree]);

  useEffect(() => {
    if (editingNodeId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [editingNodeId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hasSeen = window.localStorage.getItem("ghostwriter.welcomeSeen");
    if (!hasSeen) {
      setShowWelcome(true);
    }
  }, []);

  const handleDismissWelcome = useCallback(() => {
    setShowWelcome(false);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("ghostwriter.welcomeSeen", "true");
    }
  }, []);

  useEffect(() => {
    setOpenFileIds((prev) => {
      const valid = prev.filter((id) => flatFiles.some((file) => file.id === id));
      if (valid.length) return valid;
      return flatFiles[0] ? [flatFiles[0].id] : [];
    });
  }, [flatFiles]);

  useEffect(() => {
    if (!flatFiles.length) {
      setActiveFileId(null);
      return;
    }
    if (!activeFileId || !flatFiles.some((file) => file.id === activeFileId)) {
      setActiveFileId(flatFiles[0].id);
    }
  }, [flatFiles, activeFileId]);

  useEffect(() => {
    if (!activeFileId) return;
    setOpenFileIds((prev) =>
      prev.includes(activeFileId) ? prev : [...prev, activeFileId]
    );
  }, [activeFileId]);

  useEffect(() => {
    if (!editorRef.current || isPreview) return;
    const fileNode = findFileNode(treeRef.current, activeFileId);
    editorRef.current.innerText = fileNode?.content || "";
  }, [activeFileId, isPreview]);

  useEffect(() => {
    if (!isPreview) return;
    setPreviewHtml(marked.parse(activeFile?.content || ""));
  }, [isPreview, activeFile?.content]);

  const markDirty = useCallback((fileId = null) => {
    setIsDirty(true);
    setSaveStatus("Edited");
    if (!fileId) return;
    setDirtyFileIds((prev) => {
      if (prev.has(fileId)) return prev;
      const next = new Set(prev);
      next.add(fileId);
      return next;
    });
  }, []);

  const clearDirtyFlags = useCallback(() => {
    setDirtyFileIds(new Set());
    setIsDirty(false);
    setSaveStatus("Saved");
  }, []);

  const handleManualSave = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(FILES_STORAGE_KEY, JSON.stringify(treeRef.current));
    }
    clearDirtyFlags();
  }, [clearDirtyFlags]);

  const handleOpenFileEntry = useCallback((id) => {
    setContextMenu(null);
    setActiveFileId(id);
    setOpenFileIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const handleCreateFile = useCallback(() => {
    const id = generateId("file");
    const name = `untitled-${flattenFiles(treeRef.current).length + 1}.md`;
    const newNode = {
      id,
      type: "file",
      name,
      content: "",
      templateId: null
    };
    setTree((prev) => [...prev, newNode]);
    setOpenFileIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setActiveFileId(id);
    markDirty(id);
  }, [markDirty]);

  const handleCreateFolder = useCallback(() => {
    const id = generateId("folder");
    const name = `folder-${collectFolderIds(treeRef.current).length + 1}`;
    const newFolder = {
      id,
      type: "folder",
      name,
      children: []
    };
    setTree((prev) => [...prev, newFolder]);
    markDirty();
  }, [markDirty]);

  const handleDeleteNode = useCallback(
    (id) => {
      const removal = removeNodeById(treeRef.current, id);
      if (!removal) return;
      const removedFileIds = collectFileIds([removal.removed]);
      const removedFolderIds =
        removal.removed.type === "folder"
          ? collectFolderIds([removal.removed])
          : [];
      const remainingFiles = flattenFiles(removal.tree);
      if (!remainingFiles.length) {
        alert("At least one file must remain.");
        return;
      }
      setTree(removal.tree);
      setOpenFileIds((tabs) => {
        let next = tabs.filter((fid) => !removedFileIds.includes(fid));
        if (!next.length && remainingFiles[0]) {
          next = [remainingFiles[0].id];
        }
        return next;
      });
      if (!remainingFiles.some((file) => file.id === activeFileId)) {
        setActiveFileId(remainingFiles[0]?.id ?? null);
      }
      setContextMenu((prev) => (prev?.nodeId === id ? null : prev));
      if (removedFolderIds.length) {
        setExpandedFolders((prev) => {
          const next = new Set(prev);
          removedFolderIds.forEach((folderId) => next.delete(folderId));
          return next;
        });
      }
      if (removedFileIds.length) {
        setDirtyFileIds((prev) => {
          if (!removedFileIds.some((fid) => prev.has(fid))) return prev;
          const next = new Set(prev);
          removedFileIds.forEach((fid) => next.delete(fid));
          return next;
        });
      }
      markDirty();
    },
    [activeFileId, markDirty]
  );

  const handleDuplicateNode = useCallback(
    (targetId) => {
      const duplicate = duplicateNodeInTree(treeRef.current, targetId);
      if (!duplicate.changed || !duplicate.newId) return;
      setTree(duplicate.tree);
      const newNode = findNode(duplicate.tree, duplicate.newId);
      if (newNode?.type === "file") {
        setOpenFileIds((prev) =>
          prev.includes(newNode.id) ? prev : [...prev, newNode.id]
        );
        setActiveFileId(newNode.id);
        markDirty(newNode.id);
      } else if (newNode?.type === "folder") {
        markDirty();
      }
    },
    [markDirty]
  );

  const toggleFolder = useCallback((folderId) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }
      return next;
    });
  }, []);

  const startRenaming = useCallback((node, source = "explorer") => {
    setEditingNodeId(node.id);
    setEditingName(node.name);
    setEditingSource(source);
    setContextMenu(null);
  }, []);

  const cancelRenaming = useCallback(() => {
    setEditingNodeId(null);
    setEditingName("");
    setEditingSource(null);
    renameInputRef.current = null;
  }, []);

  const commitRenaming = useCallback(() => {
    if (!editingNodeId) return;
    const target = findNode(treeRef.current, editingNodeId);
    const nextName = editingName.trim();
    if (!target) {
      cancelRenaming();
      return;
    }
    if (!nextName || nextName === target.name) {
      cancelRenaming();
      return;
    }
    setTree((prev) =>
      updateNodeById(prev, editingNodeId, (node) => ({
        ...node,
        name: nextName
      }))
    );
    if (target.type === "file") {
      markDirty(target.id);
    } else {
      markDirty();
    }
    cancelRenaming();
  }, [cancelRenaming, editingName, editingNodeId, markDirty]);

  const handleRenameInputKey = useCallback(
    (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        commitRenaming();
      } else if (event.key === "Escape") {
        event.preventDefault();
        cancelRenaming();
      }
    },
    [cancelRenaming, commitRenaming]
  );

  const handleContextMenuAction = useCallback(
    (action) => {
      if (!contextMenu) return;
      const targetId = contextMenu.nodeId;
      const targetNode = findNode(treeRef.current, targetId);
      if (!targetNode) {
        setContextMenu(null);
        return;
      }
      if (action === "rename") {
        startRenaming(targetNode, contextMenu.source || "explorer");
      } else if (action === "duplicate") {
        handleDuplicateNode(targetId);
      } else if (action === "delete") {
        handleDeleteNode(targetId);
      }
      setContextMenu(null);
    },
    [contextMenu, handleDeleteNode, handleDuplicateNode, startRenaming]
  );

  const openNodeContextMenu = useCallback((event, node) => {
    event.preventDefault();
    const { clientX, clientY } = event;
    setContextMenu({
      nodeId: node.id,
      nodeType: node.type,
      source: "explorer",
      disableDelete: node.type === "file" ? flatFiles.length <= 1 : false,
      x: clientX,
      y: clientY
    });
  }, [flatFiles.length]);

  const resetDragState = useCallback(() => {
    dragNodeRef.current = null;
    setDragTargetId(null);
    setRootDragHover(false);
  }, []);

  const handleDragStart = useCallback((event, node) => {
    dragNodeRef.current = node.id;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", node.id);
  }, []);

  const handleDragEnd = useCallback(() => {
    resetDragState();
  }, [resetDragState]);

  const isFolderDropAllowed = useCallback(
    (folderId) => {
      const draggedId = dragNodeRef.current;
      if (!draggedId) return false;
      if (folderId === draggedId) return false;
      return !isDescendant(treeRef.current, draggedId, folderId);
    },
    []
  );

  const handleDragOverFolder = useCallback(
    (event, node) => {
      if (node.type !== "folder") return;
      if (!isFolderDropAllowed(node.id)) return;
      event.preventDefault();
      event.stopPropagation();
      setDragTargetId(node.id);
    },
    [isFolderDropAllowed]
  );

  const handleDragLeaveFolder = useCallback((node) => {
    if (dragTargetId === node.id) {
      setDragTargetId(null);
    }
  }, [dragTargetId]);

  const handleDropOnFolder = useCallback(
    (event, node) => {
      event.preventDefault();
      event.stopPropagation();
      if (!isFolderDropAllowed(node.id)) {
        resetDragState();
        return;
      }
      const moved = moveNode(treeRef.current, dragNodeRef.current, node.id);
      if (moved.changed) {
        setTree(moved.tree);
        markDirty();
      }
      resetDragState();
    },
    [isFolderDropAllowed, markDirty, resetDragState]
  );

  const handleRootDragOver = useCallback((event) => {
    if (!dragNodeRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    setRootDragHover(true);
  }, []);

  const handleRootDragLeave = useCallback(() => {
    setRootDragHover(false);
  }, []);

  const handleRootDrop = useCallback(
    (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!dragNodeRef.current) {
        resetDragState();
        return;
      }
      const moved = moveNode(treeRef.current, dragNodeRef.current, null);
      if (moved.changed) {
        setTree(moved.tree);
        markDirty();
      }
      resetDragState();
    },
    [markDirty, resetDragState]
  );

  const removeGhostSpan = useCallback(() => {
    const span = ghostSpanRef.current;
    if (!span) return;
    if (span.parentNode) {
      span.parentNode.removeChild(span);
    }
    ghostSpanRef.current = null;
  }, []);

  const removePlaceholder = useCallback(() => {
    const placeholder = placeholderSpanRef.current;
    if (placeholder && placeholder.parentNode) {
      placeholder.parentNode.removeChild(placeholder);
    }
    placeholderSpanRef.current = null;
  }, []);

  const restoreReplacement = useCallback(() => {
    const data = replacementRef.current;
    if (!data) return;
    const { originalSpan, ghostSpan } = data;
    if (ghostSpan && ghostSpan.parentNode) {
      ghostSpan.parentNode.removeChild(ghostSpan);
    }
    if (originalSpan && originalSpan.parentNode) {
      while (originalSpan.firstChild) {
        originalSpan.parentNode.insertBefore(originalSpan.firstChild, originalSpan);
      }
      originalSpan.parentNode.removeChild(originalSpan);
    }
    replacementRef.current = null;
  }, []);

  const clearSuggestion = useCallback(() => {
    setSuggestionText("");
    setTriggerLabel("—");
    removeGhostSpan();
    restoreReplacement();
    removePlaceholder();
    setIsLoading(false);
  }, [removeGhostSpan, removePlaceholder, restoreReplacement]);

  const showInlineSuggestion = useCallback(
    (text, trigger, variant = "default") => {
      const editor = editorRef.current;
      const selection = window.getSelection();
      if (!editor || !selection || selection.rangeCount === 0) return;
      if (!editor.contains(selection.anchorNode)) return;

      const range = selection.getRangeAt(0).cloneRange();
      removeGhostSpan();

      const span = document.createElement("span");
      span.className = `ghost-inline${
        variant === "structure" ? " ghost-inline-structure" : ""
      }`;
      span.textContent = text;
      span.setAttribute("data-ghost", "true");
      range.insertNode(span);
      ghostSpanRef.current = span;

      const caretRange = document.createRange();
      caretRange.setStartBefore(span);
      caretRange.collapse(true);
      suppressSelectionClearRef.current = true;
      selection.removeAllRanges();
      selection.addRange(caretRange);
      requestAnimationFrame(() => {
        suppressSelectionClearRef.current = false;
      });

      setSuggestionText(text);
      setTriggerLabel(trigger);
      setStateLabel("Suggesting");
    },
    [removeGhostSpan]
  );

  const nextContinuation = useCallback(() => {
    const index = continuationIndexRef.current;
    continuationIndexRef.current =
      (continuationIndexRef.current + 1) % DEFAULT_CONTINUATIONS.length;
    return {
      text: DEFAULT_CONTINUATIONS[index],
      trigger: "Continuation"
    };
  }, []);

  const setPreviewMode = useCallback(
    (nextPreview) => {
      if (nextPreview) {
        removeGhostSpan();
        removePlaceholder();
        restoreReplacement();
        setSuggestionText("");
        setTriggerLabel("—");
        setIsPreview(true);
        setStateLabel("Preview");
      } else {
        setIsPreview(false);
        setStateLabel("Idle");
        requestAnimationFrame(() => {
          if (editorRef.current) {
            editorRef.current.innerText = activeFile?.content || "";
            editorRef.current.focus();
          }
        });
      }
    },
    [activeFile?.content, removeGhostSpan, removePlaceholder, restoreReplacement]
  );

  const requestSuggestion = useCallback(async () => {
    if (isPreview || isLoading) return;
    const editor = editorRef.current;
    if (!editor) return;

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    if (!editor.contains(selection.anchorNode)) return;

    const selectionRange = selection.getRangeAt(0);
    const {
      text: documentText,
      selectionStart,
      selectionEnd
    } = flattenEditorContent(editor, selectionRange);

    const caretRange = selectionRange.cloneRange();
    const replacing = !selection.isCollapsed;
    if (replacing) {
      caretRange.collapse(true);
    }

    const context = getEditorContext(editor, caretRange, documentText);
    if (!context) return;

    const caretAtLineStart = isCaretAtLineStart(documentText, selectionStart);

    removePlaceholder();
    removeGhostSpan();
    restoreReplacement();
    setIsLoading(true);

    const animationClass =
      placeholderCycleRef.current % 3 === 0
        ? "ghost-loading-dots"
        : placeholderCycleRef.current % 3 === 1
        ? "ghost-loading-wave"
        : "ghost-loading-glow";
    placeholderCycleRef.current += 1;

    const placeholderSpan = document.createElement("span");
    placeholderSpan.className = `ghost-inline ghost-placeholder ${animationClass}`;
    placeholderSpan.textContent =
      animationClass === "ghost-loading-wave"
        ? "~~~~"
        : animationClass === "ghost-loading-glow"
        ? "oooo"
        : "···";
    placeholderSpan.style.opacity = "0.9";
    placeholderSpanRef.current = placeholderSpan;

    const placeholderRange = selection.getRangeAt(0).cloneRange();
    placeholderRange.collapse(replacing ? false : true);
    placeholderRange.insertNode(placeholderSpan);
    setStateLabel("Thinking");
    setTriggerLabel("Loading");
    setSuggestionText("");

    let llmSuggestion = null;
    try {
      const response = await fetch("/api/ghost-suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentText,
          selectionStart,
          selectionEnd,
          caretAtLineStart,
          replacing
        })
      });
      if (response.ok) {
        const data = await response.json();
        if (data?.prompt) {
          console.log("Ghost prompt:", data.prompt);
        }
        const text = (data?.text || "").trim();
        if (text) {
          console.log("Ghost completion:", text);
          llmSuggestion = { text, trigger: "Model" };
        }
      }
    } catch (error) {
      console.error("Ghost suggestion failed:", error);
    }

    const fallback =
      llmSuggestion || determineSuggestion(context) || nextContinuation();

    if (placeholderSpanRef.current === placeholderSpan) {
      removePlaceholder();
    }

    if (!fallback) {
      clearSuggestion();
      setStateLabel("No suggestion");
      setIsLoading(false);
      return;
    }

    const ghostVariant = STRUCTURE_TRIGGERS.has(fallback.trigger)
      ? "structure"
      : "default";

    if (replacing) {
      const range = selection.getRangeAt(0);
      const fragment = range.extractContents();
      const originalSpan = document.createElement("span");
      originalSpan.className = "ghost-original";
      originalSpan.appendChild(fragment);
      range.insertNode(originalSpan);

      const ghostSpan = document.createElement("span");
      ghostSpan.className = `ghost-inline ghost-replacement${
        ghostVariant === "structure" ? " ghost-inline-structure" : ""
      }`;
      ghostSpan.textContent = fallback.text;
      originalSpan.parentNode.insertBefore(ghostSpan, originalSpan.nextSibling);

      replacementRef.current = { originalSpan, ghostSpan };
      suppressSelectionClearRef.current = true;
      const sel = window.getSelection();
      if (sel) {
        const newRange = document.createRange();
        newRange.selectNodeContents(originalSpan);
        sel.removeAllRanges();
        sel.addRange(newRange);
      }
      requestAnimationFrame(() => {
        suppressSelectionClearRef.current = false;
      });
      setSuggestionText(fallback.text);
      setTriggerLabel(fallback.trigger);
      setStateLabel("Suggesting");
    } else {
      const adjustedText = adjustSuggestionText(
        fallback.text,
        context,
        caretAtLineStart,
        documentText,
        selectionStart
      );
      showInlineSuggestion(adjustedText, fallback.trigger, ghostVariant);
    }

    setIsLoading(false);
  }, [
    clearSuggestion,
    isLoading,
    isPreview,
    nextContinuation,
    removeGhostSpan,
    removePlaceholder,
    restoreReplacement,
    showInlineSuggestion
  ]);

  const acceptSuggestion = useCallback(() => {
    if (!activeSuggestion) return;

    const span = ghostSpanRef.current;
    const replacement = replacementRef.current;
    if (replacement) {
      const { originalSpan, ghostSpan } = replacement;
      const textNode = document.createTextNode(suggestionText);
      const parent = ghostSpan?.parentNode || originalSpan?.parentNode;
      if (parent) {
        parent.insertBefore(textNode, ghostSpan || originalSpan);
      }
      if (originalSpan?.parentNode) originalSpan.parentNode.removeChild(originalSpan);
      if (ghostSpan?.parentNode) ghostSpan.parentNode.removeChild(ghostSpan);
      replacementRef.current = null;

      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.setStartAfter(textNode);
        range.collapse(true);
        suppressSelectionClearRef.current = true;
        selection.removeAllRanges();
        selection.addRange(range);
        requestAnimationFrame(() => {
          suppressSelectionClearRef.current = false;
        });
      }
      setSuggestionText("");
      setTriggerLabel("—");
      setStateLabel("Typing");
      return;
    }

    if (span) {
      const textNode = document.createTextNode(suggestionText);
      span.replaceWith(textNode);
      ghostSpanRef.current = null;

      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.setStartAfter(textNode);
        range.collapse(true);
        suppressSelectionClearRef.current = true;
        selection.removeAllRanges();
        selection.addRange(range);
        requestAnimationFrame(() => {
          suppressSelectionClearRef.current = false;
        });
      }
      setSuggestionText("");
      setTriggerLabel("—");
      setStateLabel("Typing");
      return;
    }

    insertTextAtCaret(suggestionText);
    clearSuggestion();
  }, [activeSuggestion, clearSuggestion, suggestionText]);

  const applyTemplate = useCallback(
    (template) => {
      if (!activeFileId || !template) return;
      setTree((prev) =>
        updateNodeById(prev, activeFileId, (node) =>
          node.type === "file"
            ? { ...node, content: template.markdown, templateId: template.id }
            : node
        )
      );
      requestAnimationFrame(() => {
        if (editorRef.current) {
          editorRef.current.innerText = template.markdown;
          editorRef.current.focus();
          const selection = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(editorRef.current);
          range.collapse(false);
          selection?.removeAllRanges();
          selection?.addRange(range);
        }
      });
      markDirty(activeFileId);
    },
    [activeFileId, markDirty]
  );

  const handleInput = useCallback(() => {
    if (isPreview || !activeFileId) return;
    const text = editorRef.current?.innerText ?? "";
    setTree((prev) =>
      updateNodeById(prev, activeFileId, (node) =>
        node.type === "file" ? { ...node, content: text } : node
      )
    );
    setStateLabel("Typing");
    clearSuggestion();
    markDirty(activeFileId);
  }, [activeFileId, clearSuggestion, isPreview, markDirty]);

  const handleKeyDown = useCallback(
    (event) => {
      if (isPreview) return;
      const navigationKeys = [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Home",
        "End",
        "PageUp",
        "PageDown"
      ];
      if (navigationKeys.includes(event.key) && activeSuggestion) {
        clearSuggestion();
        return;
      }

      if (event.key === "Tab" && isLoading) {
        event.preventDefault();
        return;
      }

      if (event.key === "Tab" && activeSuggestion) {
        event.preventDefault();
        acceptSuggestion();
        return;
      }

      if (event.key === "Tab" && !activeSuggestion) {
        event.preventDefault();
        requestSuggestion();
        return;
      }

      if (event.key === "Escape") {
        clearSuggestion();
        return;
      }
    },
    [
      acceptSuggestion,
      activeSuggestion,
      clearSuggestion,
      requestSuggestion,
      isPreview,
      isLoading
    ]
  );

  const handleBlur = useCallback(() => {
    setStateLabel("Idle");
    clearSuggestion();
  }, [clearSuggestion]);

  useEffect(() => {
    return () => {
      removeGhostSpan();
      restoreReplacement();
      removePlaceholder();
    };
  }, [removeGhostSpan, removePlaceholder, restoreReplacement]);

  useEffect(() => {
    if (!activeSuggestion) return;
    const handleSelectionChange = () => {
      if (suppressSelectionClearRef.current) return;
      const editor = editorRef.current;
      const selection = window.getSelection();
      if (!editor || !selection || selection.rangeCount === 0) return;
      if (!editor.contains(selection.anchorNode)) {
        clearSuggestion();
      }
    };
    document.addEventListener("selectionchange", handleSelectionChange);
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
    };
  }, [activeSuggestion, clearSuggestion]);

  useEffect(() => {
    if (!contextMenu) return;
    const handleClick = (event) => {
      const target = event.target;
      if (
        target instanceof Node &&
        target.closest &&
        target.closest(".file-context-menu")
      ) {
        return;
      }
      setContextMenu(null);
    };
    const handleKey = (event) => {
      if (event.key === "Escape") {
        setContextMenu(null);
      }
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [contextMenu]);

  const activePanel = showExplorer ? "explorer" : showChat ? "chat" : "none";

  return (
    <div className="ide-shell" data-panel-open={activePanel}>
      <RailControls
        showExplorer={showExplorer}
        showChat={showChat}
        onToggleExplorer={() =>
          setShowExplorer((prev) => {
            const next = !prev;
            if (next) setShowChat(false);
            return next;
          })
        }
        onToggleChat={() =>
          setShowChat((prev) => {
            const next = !prev;
            if (next) setShowExplorer(false);
            return next;
          })
        }
      />

      <ExplorerPanel
        showExplorer={showExplorer}
        showChat={showChat}
        tree={tree}
        activeFileId={activeFileId}
        expandedFolders={expandedFolders}
        dirtyFileIds={dirtyFileIds}
        editingNodeId={editingNodeId}
        editingName={editingName}
        editingSource={editingSource}
        renameInputRef={renameInputRef}
        contextMenu={contextMenu}
        dragTargetId={dragTargetId}
        rootDragHover={rootDragHover}
        onCreateFile={handleCreateFile}
        onCreateFolder={handleCreateFolder}
        onOpenFile={handleOpenFileEntry}
        onToggleFolder={toggleFolder}
        onStartRename={startRenaming}
        onRenameChange={(event) => setEditingName(event.target.value)}
        onRenameKeyDown={handleRenameInputKey}
        onRenameBlur={commitRenaming}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragOverFolder={handleDragOverFolder}
        onDragLeaveFolder={handleDragLeaveFolder}
        onDropOnFolder={handleDropOnFolder}
        onRootDragOver={handleRootDragOver}
        onRootDragLeave={handleRootDragLeave}
        onRootDrop={handleRootDrop}
        onContextMenu={openNodeContextMenu}
        onContextMenuAction={handleContextMenuAction}
      />

      <main className="workspace">
        <header className="workspace-header">
          <div>
            <h1>Ghostwriter beta</h1>
          </div>
        </header>

        <EditorTabs
          openFileIds={openFileIds}
          files={flatFiles}
          activeFileId={activeFileId}
          dirtyFileIds={dirtyFileIds}
          isPreview={isPreview}
          isDirty={isDirty}
          saveStatus={saveStatus}
          editingNodeId={editingNodeId}
          editingName={editingName}
          editingSource={editingSource}
          renameInputRef={renameInputRef}
          onSelectTab={setActiveFileId}
          onCloseTab={(id) =>
            setOpenFileIds((prev) => {
              if (prev.length <= 1) return prev;
              const next = prev.filter((fid) => fid !== id);
              if (activeFileId === id) {
                const fallback =
                  next[next.length - 1] ||
                  flatFiles.find((f) => f.id !== id)?.id ||
                  null;
                setActiveFileId(fallback);
              }
              return next.length ? next : prev;
            })
          }
          onCreateFile={handleCreateFile}
          onTogglePreview={setPreviewMode}
          onSave={handleManualSave}
          onStartRename={(node) => startRenaming(node, "tab")}
          onRenameChange={(event) => setEditingName(event.target.value)}
          onRenameKeyDown={handleRenameInputKey}
          onRenameBlur={commitRenaming}
        />

        <EditorSurface
          editorRef={editorRef}
          previewHtml={previewHtml}
          isPreview={isPreview}
          isEditorEmpty={isEditorEmpty}
          onInput={handleInput}
          onKeyDown={(event) => {
            handleKeyDown(event);
            if (event.type === "keydown" && event.metaKey && event.key === "s") {
              event.preventDefault();
              handleManualSave();
            }
          }}
          onBlur={handleBlur}
          onPointerDown={() => activeSuggestion && clearSuggestion()}
          onApplyTemplate={applyTemplate}
        />
      </main>
      <WelcomeModal open={showWelcome} onClose={handleDismissWelcome} />
    </div>
  );
}
