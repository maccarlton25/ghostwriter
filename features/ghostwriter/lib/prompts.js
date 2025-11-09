export function buildDocumentWithMarker(doc, start, end, replacing) {
  if (start < 0 || end < 0 || start > doc.length || end > doc.length) {
    return `${doc}\n\n[INSERT_TEXT_HERE]`;
  }

  if (!replacing) {
    return `${doc.slice(0, start)}[INSERT_TEXT_HERE]${doc.slice(start)}`;
  }

  return `${doc.slice(0, start)}[REPLACE_TEXT_HERE]${doc.slice(end)}`;
}

export function buildContinuationPrompt(doc, original, start, caretAtLineStart) {
  const prevChar = start > 0 ? original[start - 1] : "";
  const nextChar = start < original.length ? original[start] : "";
  const beforeExcerpt = original.slice(Math.max(0, start - 200), start);
  const afterExcerpt = original.slice(start, start + 200);

  return [
    `Document:\n"""${formatForPrompt(doc)}"""`,
    "",
    `Continue inside [INSERT_TEXT_HERE].`,
    caretAtLineStart
      ? `The marker is on a blank line; start with a newline if beginning a new block or list.`
      : `If the preceding character (${describeChar(prevChar)}) is not whitespace, begin your output with a leading space.`,
    `Never repeat the final word(s) before the marker and never restate a numbered/bulleted label that already exists.`,
    `If the user typed the list marker (e.g., "2." or "-") immediately before the marker, provide only the content that belongs after that marker.`,
    `Guidelines:`,
    `If the preceding character is a sentence terminator (.!?), begin with a space followed by a capitalized word; otherwise, continue inline.`,
    `- Respect existing Markdown structure (lists, callouts, code).`,
    `- Do not finish the entire document, add salutations, ask questions, or speak from an assistant perspective.`,
    `- It is extremely important to use proper capitalization`,
    `Respond with plaintext Markdown only.`
  ].join("\n");
}

export function buildReplacePrompt(doc, original, start, end) {
  const selection = original.slice(start, end);
  const beforeExcerpt = original.slice(Math.max(0, start - 200), start);
  const afterExcerpt = original.slice(end, end + 200);

  return [
    `Document:\n"""${formatForPrompt(doc)}"""`,
    "",
    `Rewrite the selection represented by [REPLACE_TEXT_HERE].`,
    `Original selection: """${formatForPrompt(selection)}"""`,
    `Context before selection: """${formatForPrompt(beforeExcerpt)}"""`,
    `Context after selection: """${formatForPrompt(afterExcerpt)}"""`,
    `Guidelines:`,
    `- Produce a concise replacement (≤120 chars, ≤2 lines).`,
    `- Preserve Markdown semantics and numbering.`,
    `- Bridge naturally into both surrounding sentences.`,
    `Respond with plaintext Markdown only.`
  ].join("\n");
}

export function describeChar(char) {
  if (!char) return "(start/end)";
  if (char === "\n") return "\\n";
  if (char === "\t") return "\\t";
  if (char === " ") return "(space)";
  return char;
}

export function formatForPrompt(text = "") {
  return text.replace(/\n/g, "\\n");
}
