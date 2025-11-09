export const DEFAULT_CONTINUATIONS = [
  "Continue the thought with another supporting detail.",
  "Add one more sentence that clarifies the point.",
  "Suggest an example or mini summary here.",
  "Offer a succinct next step or implication.",
  "Provide a concrete example to reinforce the idea."
];

export const FRONT_MATTER_KEYS = ["title", "date", "tags", "slug", "summary"];

export const LIST_PLACEHOLDERS = [
  "Add another supporting detail.",
  "Include one more related idea.",
  "Highlight the next takeaway."
];

export const TASK_PLACEHOLDERS = [
  "Capture the next action item.",
  "Add a follow-up task.",
  "Log another todo."
];

export const ORDERED_PLACEHOLDERS = [
  "Document the next step.",
  "Describe what should happen afterward.",
  "Note the subsequent action."
];

export const HEADING_PLACEHOLDERS = [
  "Summarize the key point under this heading.",
  "Explain why this section matters.",
  "Provide a quick supporting sentence."
];

export const CALLOUT_SUGGESTIONS = [
  "> Tip: Call out a quick best practice.",
  "> Note: Emphasize an important caveat.",
  "> Reminder: Link to any related spec or doc."
];

export const STRUCTURE_TRIGGERS = new Set([
  "List continuation",
  "Numbered list",
  "Task list",
  "Table row"
]);
