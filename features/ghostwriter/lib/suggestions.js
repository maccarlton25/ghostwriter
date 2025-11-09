import {
  CALLOUT_SUGGESTIONS,
  DEFAULT_CONTINUATIONS,
  FRONT_MATTER_KEYS,
  HEADING_PLACEHOLDERS,
  LIST_PLACEHOLDERS,
  ORDERED_PLACEHOLDERS,
  STRUCTURE_TRIGGERS,
  TASK_PLACEHOLDERS
} from "./constants.js";

export function determineSuggestion(context) {
  const heuristics = [
    tryFenceClose,
    tryFrontMatterEntry,
    tryListContinuation,
    tryTableRow,
    tryHeadingContinuation,
    tryCalloutNudge
  ];

  for (const heuristic of heuristics) {
    const result = heuristic(context);
    if (result) return result;
  }

  return null;
}

export function getEditorContext(editor, caretRange, plainText) {
  if (!caretRange) return null;
  const preRange = caretRange.cloneRange();
  preRange.selectNodeContents(editor);
  preRange.setEnd(caretRange.endContainer, caretRange.endOffset);

  const precedingText = normalize(preRange.toString());
  const lines = precedingText.split("\n");
  const currentLine = lines.at(-1) ?? "";
  const previousLine = lines.length > 1 ? lines.at(-2) ?? "" : "";
  const previousContentLine = findPreviousContentLine(lines);
  const listStub = detectListStub(currentLine);
  const isCaretOnBlankLine = currentLine.trim().length === 0;
  const previousLineTrimmed = previousLine.trim();
  const previousContentTrimmed = previousContentLine.trim();
  const caretIndex = precedingText.length;
  const fullText = normalize(plainText ?? editor.innerText ?? "");

  const fenceState = detectFenceState(fullText, caretIndex);
  const frontMatterState = detectFrontMatterState(fullText, caretIndex);
  const tableInfo = deriveTableInfo(currentLine, previousLine);

  return {
    precedingText,
    currentLine,
    previousLine,
    previousContentLine,
    previousLineTrimmed,
    previousContentTrimmed,
    isCaretOnBlankLine,
    insideFence: fenceState.insideFence,
    activeFence: fenceState.closingFence || "```",
    insideFrontMatter: frontMatterState.inside,
    frontMatterKeys: frontMatterState.keys,
    frontMatterTitle: frontMatterState.title,
    tableInfo,
    listStub
  };
}

export function flattenEditorContent(root, range) {
  if (!root) {
    return { text: "", selectionStart: 0, selectionEnd: 0 };
  }
  const blockTags = new Set([
    "DIV",
    "P",
    "LI",
    "UL",
    "OL",
    "H1",
    "H2",
    "H3",
    "H4",
    "H5",
    "H6",
    "PRE",
    "BLOCKQUOTE"
  ]);

  let text = "";
  let selectionStart = range ? null : 0;
  let selectionEnd = range ? null : 0;

  function appendValue(value) {
    if (!value) return;
    text += value.replace(/\u00a0/g, " ");
  }

  function markPosition(container, childIndex) {
    if (!range) return;
    if (container === range.startContainer && childIndex === range.startOffset) {
      selectionStart = text.length;
    }
    if (container === range.endContainer && childIndex === range.endOffset) {
      selectionEnd = text.length;
    }
  }

  function traverse(node) {
    const children = Array.from(node.childNodes || []);
    children.forEach((child, index) => {
      markPosition(node, index);
      if (child.nodeType === Node.TEXT_NODE) {
        const value = child.nodeValue || "";
        if (range) {
          if (child === range.startContainer) {
            selectionStart =
              text.length +
              value.slice(0, range.startOffset).replace(/\u00a0/g, " ").length;
          }
          if (child === range.endContainer) {
            selectionEnd =
              text.length +
              value.slice(0, range.endOffset).replace(/\u00a0/g, " ").length;
          }
        }
        appendValue(value);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        if (child.tagName === "BR") {
          appendValue("\n");
        } else if (blockTags.has(child.tagName)) {
          if (text && !text.endsWith("\n")) appendValue("\n");
          if (child === range?.startContainer && range.startOffset === 0) {
            selectionStart = text.length;
          }
          traverse(child);
          if (!text.endsWith("\n")) appendValue("\n");
          if (
            child === range?.startContainer &&
            range.startOffset === child.childNodes.length
          ) {
            selectionStart = text.length;
          }
        } else {
          traverse(child);
        }
      }
    });
    markPosition(node, children.length);
  }

  traverse(root);

  const normalized = text.replace(/\n{3,}/g, "\n\n");
  if (!range) {
    return { text: normalized, selectionStart: 0, selectionEnd: 0 };
  }

  const fixOffset = (offset) => {
    if (offset == null) return normalized.length;
    const rawUpToOffset = text.slice(0, offset);
    const normalizedUpToOffset = rawUpToOffset.replace(/\n{3,}/g, "\n\n");
    return normalizedUpToOffset.length;
  };

  return {
    text: normalized,
    selectionStart: fixOffset(selectionStart),
    selectionEnd: fixOffset(selectionEnd)
  };
}

export function adjustSuggestionText(
  text,
  context,
  caretAtLineStart,
  documentText,
  selectionStart
) {
  if (!text) return "";
  let result = text;
  const preceding = selectionStart > 0 ? documentText[selectionStart - 1] : "";
  const following = selectionStart < documentText.length ? documentText[selectionStart] : "";

  if (preceding && !/\s/.test(preceding) && !result.startsWith(" ")) {
    result = ` ${result}`;
  }

  if (
    following &&
    following !== "\n" &&
    !result.endsWith(" ") &&
    !result.endsWith("\n")
  ) {
    result = `${result} `;
  }

  if (caretAtLineStart && !result.startsWith("\n") && !result.startsWith("-")) {
    result = `\n${result}`;
  }

  const listPrefix = deriveListPrefix(context);
  if (
    listPrefix &&
    caretAtLineStart &&
    context.isCaretOnBlankLine &&
    !startsWithListMarker(result)
  ) {
    const stripped = result.replace(/^\s+/, "");
    result = `\n${listPrefix}${stripped}`;
  }

  return result;
}

export function isCaretAtLineStart(doc, index) {
  if (index <= 0) return true;
  return doc[index - 1] === "\n";
}

export function insertTextAtCaret(text) {
  document.execCommand("insertText", false, text);
}

function tryFenceClose(context) {
  if (!context.insideFence) return null;
  if (!context.isCaretOnBlankLine) return null;
  const needsNewline = !context.precedingText.endsWith("\n");
  const fenceText = `${needsNewline ? "\n" : ""}${context.activeFence}`;
  return { text: fenceText, trigger: "Close code fence" };
}

function tryFrontMatterEntry(context) {
  if (!context.insideFrontMatter) return null;
  if (!context.isCaretOnBlankLine) return null;
  const missingKey = FRONT_MATTER_KEYS.find(
    (key) => !context.frontMatterKeys.has(key)
  );
  if (!missingKey) {
    if (!context.frontMatterTitle) return null;
    return {
      text: `slug: ${context.frontMatterTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}`,
      trigger: "Front matter slug"
    };
  }
  return {
    text: `${missingKey}: `,
    trigger: "Front matter entry"
  };
}

function tryListContinuation(context) {
  if (!context.isCaretOnBlankLine && !context.listStub) return null;

  const sourceLine = context.previousContentLine || context.previousLine;
  if (!sourceLine && !context.listStub) return null;
  const parsed = context.listStub ?? parseListLine(sourceLine);
  if (!parsed) return null;

  const trigger = parsed.inline ? "Inline list" : "List continuation";
  const placeholder =
    parsed.type === "task"
      ? pick(TASK_PLACEHOLDERS)
      : parsed.type === "ordered"
      ? pick(ORDERED_PLACEHOLDERS)
      : pick(LIST_PLACEHOLDERS);

  if (parsed.inline) {
    return {
      text: placeholder,
      trigger
    };
  }

  let prefix = "";
  if (parsed.type === "task") {
    prefix = `${parsed.indent}- [ ] `;
  } else if (parsed.type === "ordered") {
    prefix = `${parsed.indent}${parsed.nextNumber}. `;
  } else {
    prefix = `${parsed.indent}${parsed.marker} `;
  }

  return {
    text: `${prefix}${placeholder}`,
    trigger
  };
}

function tryTableRow(context) {
  if (!context.isCaretOnBlankLine) return null;
  if (!context.tableInfo) return null;
  if (context.tableInfo.isSeparator) return null;
  if (context.tableInfo.sourceLine !== context.previousLine) return null;

  const cells = Array.from(
    { length: context.tableInfo.columnCount },
    (_, index) => `Cell ${index + 1}`
  );
  return {
    text: `| ${cells.join(" | ")} |`,
    trigger: "Table row"
  };
}

function tryHeadingContinuation(context) {
  if (!context.isCaretOnBlankLine) return null;
  if (context.previousLineTrimmed.length === 0) return null;
  const headingMatch = context.previousLine.match(/^(#{2,6})\s+(.+)/);
  if (!headingMatch) return null;
  return {
    text: pick(HEADING_PLACEHOLDERS),
    trigger: "Heading body"
  };
}

function tryCalloutNudge(context) {
  if (!context.isCaretOnBlankLine) return null;
  if (context.previousLineTrimmed.length !== 0) return null;
  return {
    text: pick(CALLOUT_SUGGESTIONS),
    trigger: "Callout nudge"
  };
}

function detectListStub(line) {
  if (!line) return null;

  const taskStub = line.match(/^(\s*)[-*+]\s+\[(?: |x|X)\]\s*$/);
  if (taskStub) {
    const [, indent] = taskStub;
    return { type: "task", indent, inline: false };
  }

  const orderedStub = line.match(/^(\s*)(\d+)\.\s*$/);
  if (orderedStub) {
    const [, indent, number] = orderedStub;
    return { type: "ordered", indent, currentNumber: Number(number), inline: false };
  }

  const bulletStub = line.match(/^(\s*)([-*+])\s*$/);
  if (bulletStub) {
    const [, indent, marker] = bulletStub;
    return { type: "bullet", indent, marker, inline: false };
  }

  return null;
}

function findPreviousContentLine(lines) {
  for (let i = lines.length - 2; i >= 0; i -= 1) {
    if (lines[i].trim().length) {
      return lines[i];
    }
  }
  return "";
}

function detectFenceState(fullText, caretIndex) {
  const beforeCaret = fullText.slice(0, caretIndex);
  const matches = beforeCaret.match(/(```|~~~)/g);
  const insideFence = matches ? matches.length % 2 === 1 : false;
  return {
    insideFence,
    closingFence: insideFence ? "```" : ""
  };
}

function detectFrontMatterState(fullText, caretIndex) {
  const lines = fullText.split("\n");
  let inside = false;
  const keys = new Set();
  let title = "";
  let position = 0;

  for (const line of lines) {
    const nextPosition = position + line.length + 1;

    if (line.trim() === "---" && position === 0) {
      inside = true;
    } else if (line.trim() === "---" && inside) {
      inside = false;
    } else if (inside) {
      const [key, ...rest] = line.split(":");
      if (key && rest.length) {
        const normalizedKey = key.trim();
        keys.add(normalizedKey);
        if (normalizedKey === "title") {
          title = rest.join(":").trim();
        }
      }
    }

    if (nextPosition >= caretIndex) {
      break;
    }
    position = nextPosition;
  }

  return { inside, keys, title };
}

function deriveTableInfo(currentLine, previousLine) {
  const candidateLine =
    previousLine.includes("|") && previousLine.trim().length
      ? previousLine
      : currentLine.includes("|")
      ? currentLine
      : "";
  if (!candidateLine.includes("|")) return null;

  const cells = candidateLine
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());
  if (!cells.length) return null;

  const isSeparator = cells.every((cell) => /^:?-{3,}:?$/.test(cell));
  return {
    columnCount: cells.length,
    isSeparator,
    sourceLine: candidateLine
  };
}

function parseListLine(line) {
  if (!line) return null;
  const task = line.match(/^(\s*)[-*+]\s+\[( |x|X)\]\s+(.*)$/);
  if (task) {
    const [, indent, , text] = task;
    return {
      type: "task",
      indent,
      text,
      inline: Boolean(text?.length),
      marker: "-",
      nextNumber: null
    };
  }
  const ordered = line.match(/^(\s*)(\d+)\.\s+(.*)$/);
  if (ordered) {
    const [, indent, number, text] = ordered;
    return {
      type: "ordered",
      indent,
      text,
      inline: Boolean(text?.length),
      marker: ".",
      nextNumber: Number(number) + 1
    };
  }
  const bullet = line.match(/^(\s*)([-*+])\s+(.*)$/);
  if (bullet) {
    const [, indent, marker, text] = bullet;
    return {
      type: "bullet",
      indent,
      text,
      inline: Boolean(text?.length),
      marker,
      nextNumber: null
    };
  }
  return null;
}

function deriveListPrefix(context) {
  if (!context) return "";
  if (context.listStub) {
    return buildPrefixFromStub(context.listStub);
  }
  const sourceLine = context.previousContentLine || context.previousLine;
  if (!sourceLine) return "";
  const parsed = parseListLine(sourceLine);
  if (!parsed) return "";
  return buildListPrefix(parsed);
}

function buildPrefixFromStub(stub) {
  if (!stub) return "";
  if (stub.type === "task") {
    return `${stub.indent}- [ ] `;
  }
  if (stub.type === "ordered") {
    return `${stub.indent}${stub.currentNumber}. `;
  }
  if (stub.type === "bullet") {
    return `${stub.indent}${stub.marker} `;
  }
  return "";
}

function buildListPrefix(parsed) {
  if (!parsed) return "";
  if (parsed.type === "task") {
    return `${parsed.indent}- [ ] `;
  }
  if (parsed.type === "ordered") {
    return `${parsed.indent}${parsed.nextNumber}. `;
  }
  if (parsed.type === "bullet") {
    return `${parsed.indent}${parsed.marker} `;
  }
  return "";
}

function startsWithListMarker(text) {
  return /^(\s*)([-*+]|\d+\.)\s+/.test(text);
}

function pick(options) {
  if (!options.length) return "";
  const index = Math.floor(Math.random() * options.length);
  return options[index];
}

function normalize(value) {
  return value.replace(/\u00a0/g, " ");
}
