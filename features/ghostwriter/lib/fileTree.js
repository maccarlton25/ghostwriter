export const FILES_STORAGE_KEY = "ghostwriter.files.v2";

const DEFAULT_TREE = [
  {
    id: "file-inbox",
    type: "file",
    name: "inbox-notes.md",
    templateId: "notes",
    content: `# Inbox Notes

## Quick captures
- Outline onboarding interview questions for Raleigh team.
- Collect 3 references for Ghostwriter beta volunteers.

## Follow-ups
- [ ] Schedule sync with design on editor chrome polish.
- [ ] Ask ops for anonymized usage metrics snapshot.

## Ideas
- Try a “ghost lane” that shows diff between ghost text + accepted text.
- Add palette for swapping between creative + technical tones.`
  },
  {
    id: "file-weekly",
    type: "file",
    name: "weekly-retro.md",
    templateId: "notes",
    content: `# Weekly Retro — Team Ghostwriter

## Highlights
1. Live inline completions landed in the IDE shell.
2. Prompt logging lets us debug context issues faster.

## Lowlights
- Animation glitches when explorer + chat swap states.

## Next Week
- Harden prompt rules for whitespace + Markdown blocks.
- Polish template zero state.

## Gratitude
- Huge thanks to Mac for the relentless QA!`
  },
  {
    id: "folder-specs",
    type: "folder",
    name: "product-specs",
    children: [
      {
        id: "file-smart-snippets",
        type: "file",
        name: "ghostwriter-smart-snippets.md",
        templateId: "prd",
        content: `# Ghostwriter Smart Snippets

## Summary
Extend Ghostwriter with reusable completion snippets that adapt to context (e.g., “acceptance criteria”, “meeting recap”).

## Goals
- Provide <10 curated snippets that slot into Markdown structures.
- Surface snippets contextually without cluttering the editor.

## Non-Goals
- Full snippet marketplace.
- Cross-document snippet management UI.

## User Stories
1. As a PM, I can type \`/criteria\` and Ghostwriter inserts a tailored acceptance criteria block.
2. As a writer, I can pin 3 favorite snippets for quick access.

## Success Metrics
- ≥35% of active users trigger a snippet weekly.
- ≥70% satisfaction in qualitative survey.

## Open Questions
- How do snippets interact with future LLM-generated templates?
- Should snippet suggestions appear inline or via palette?`
      },
      {
        id: "file-review-mode",
        type: "file",
        name: "review-mode-ideas.md",
        templateId: "docs",
        content: `# Review Mode Explorations

## Overview
Allow collaborators to toggle a “review” overlay inside Ghostwriter to view accepted vs. suggested text.

## Principles
- Zero distraction: overlay should feel like a light wash, not a mode switch.
- Inline empathy: reviewers see context + prompt that produced text.

## Concepts
- **Ghost Trails:** faint dotted underline shows where ghost text was accepted.
- **Prompt Peeks:** hover chip reveals the prompt + raw model output for auditing.

## Open Questions
- Who can view prompt peeks? Editors only?
- Do we need retention controls for prompt logs?`
      }
    ]
  },
  {
    id: "folder-writing",
    type: "folder",
    name: "writing-playground",
    children: [
      {
        id: "file-dreamscape",
        type: "file",
        name: "dreamscape-notes.md",
        templateId: "blog",
        content: `# Dreamscape Fragments

_A wandering log of half-remembered places._

## Glimmer City
A boulevard where every building hums a quiet chord. Glass trees bend inward when you whisper a secret.

## Quiet Orbit
I float past a library carved into an asteroid. Each shelf labels a feeling I thought I forgot.

## Closing
Tonight: try blending Glimmer City with the Ghostwriter origin story.`
      },
      {
        id: "file-poem",
        type: "file",
        name: "midnight-circuit.md",
        templateId: "blog",
        content: `# Midnight Circuit

Under a cobalt monitor glow,  
a tired mind trades sleep for one more line.  
Paragraphs bloom, stall, bloom again—  
ghost text flickers like a quiet coauthor.

Somewhere between backspace and send,  
a story decides it wants to be real.`
      }
    ]
  }
];

export function getInitialTree() {
  if (typeof window === "undefined") return DEFAULT_TREE;
  try {
    const stored = window.localStorage.getItem(FILES_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return normalizeTree(parsed, DEFAULT_TREE);
    }
  } catch {
    // ignore parse errors
  }
  return DEFAULT_TREE;
}

export function generateId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function normalizeTree(nodes, fallback = []) {
  if (!Array.isArray(nodes)) return fallback;
  const normalized = nodes
    .map((node) => normalizeNode(node))
    .filter(Boolean);
  return normalized.length ? normalized : fallback;
}

function normalizeNode(node) {
  if (!node || typeof node !== "object") return null;
  if (node.type === "folder") {
    return {
      id: node.id || generateId("folder"),
      type: "folder",
      name: node.name || "folder",
      children: normalizeTree(node.children || [], [])
    };
  }
  return {
    id: node.id || generateId("file"),
    type: "file",
    name: node.name || "untitled.md",
    content: node.content || "",
    templateId: node.templateId || null
  };
}

export function flattenFiles(nodes, acc = []) {
  nodes.forEach((node) => {
    if (node.type === "file") {
      acc.push(node);
    } else if (node.children?.length) {
      flattenFiles(node.children, acc);
    }
  });
  return acc;
}

export function collectFolderIds(nodes, acc = []) {
  nodes.forEach((node) => {
    if (node.type === "folder") {
      acc.push(node.id);
      if (node.children?.length) {
        collectFolderIds(node.children, acc);
      }
    }
  });
  return acc;
}

export function collectFileIds(nodes, acc = []) {
  nodes.forEach((node) => {
    if (node.type === "file") {
      acc.push(node.id);
    } else if (node.children?.length) {
      collectFileIds(node.children, acc);
    }
  });
  return acc;
}

export function findNode(nodes, id) {
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.type === "folder" && node.children?.length) {
      const child = findNode(node.children, id);
      if (child) return child;
    }
  }
  return null;
}

export function findFileNode(nodes, id) {
  const target = findNode(nodes, id);
  return target?.type === "file" ? target : null;
}

export function updateNodeById(nodes, id, updater) {
  let changed = false;
  const next = nodes.map((node) => {
    if (node.id === id) {
      changed = true;
      return updater(node);
    }
    if (node.type === "folder" && node.children?.length) {
      const updatedChildren = updateNodeById(node.children, id, updater);
      if (updatedChildren !== node.children) {
        changed = true;
        return { ...node, children: updatedChildren };
      }
    }
    return node;
  });
  return changed ? next : nodes;
}

export function removeNodeById(nodes, id) {
  const { tree, removed } = detachNode(nodes, id);
  if (!removed) return null;
  return { tree, removed };
}

export function duplicateNodeInTree(nodes, id) {
  let changed = false;
  let newId = null;
  const next = [];
  nodes.forEach((node) => {
    if (node.id === id) {
      const clone = cloneNodeDeep(node);
      newId = clone.id;
      changed = true;
      next.push(node, clone);
    } else if (node.type === "folder" && node.children?.length) {
      const childResult = duplicateNodeInTree(node.children, id);
      if (childResult.changed) {
        changed = true;
        if (!newId && childResult.newId) newId = childResult.newId;
        next.push({ ...node, children: childResult.tree });
      } else {
        next.push(node);
      }
    } else {
      next.push(node);
    }
  });
  return { tree: changed ? next : nodes, changed, newId };
}

function cloneNodeDeep(node) {
  if (node.type === "file") {
    return {
      ...node,
      id: generateId("file"),
      name: `${node.name} copy`
    };
  }
  return {
    ...node,
    id: generateId("folder"),
    name: `${node.name} copy`,
    children: (node.children || []).map(cloneNodeDeep)
  };
}

export function moveNode(nodes, sourceId, targetFolderId) {
  const { tree: detachedTree, removed } = detachNode(nodes, sourceId);
  if (!removed) return { tree: nodes, changed: false };
  const { tree: attachedTree, attached } = attachNode(
    detachedTree,
    targetFolderId,
    removed
  );
  if (!attached) {
    return { tree: nodes, changed: false };
  }
  return { tree: attachedTree, changed: true };
}

function detachNode(nodes, targetId) {
  let removed = null;
  const next = [];
  nodes.forEach((node) => {
    if (node.id === targetId) {
      removed = node;
      return;
    }
    if (node.type === "folder" && node.children?.length) {
      const result = detachNode(node.children, targetId);
      if (result.removed) {
        removed = result.removed;
        next.push({ ...node, children: result.tree });
        return;
      }
    }
    next.push(node);
  });
  return { tree: removed ? next : nodes, removed };
}

function attachNode(nodes, folderId, node) {
  if (!folderId) {
    return { tree: [...nodes, node], attached: true };
  }
  let attached = false;
  const next = nodes.map((current) => {
    if (current.id === folderId && current.type === "folder") {
      attached = true;
      const children = [...(current.children || []), node];
      return { ...current, children };
    }
    if (current.type === "folder" && current.children?.length) {
      const result = attachNode(current.children, folderId, node);
      if (result.attached) {
        attached = true;
        return { ...current, children: result.tree };
      }
    }
    return current;
  });
  return { tree: attached ? next : nodes, attached };
}

export function isDescendant(nodes, ancestorId, targetId) {
  const ancestor = findNode(nodes, ancestorId);
  if (!ancestor || ancestor.type !== "folder") return false;
  return Boolean(findNode(ancestor.children || [], targetId));
}
