import { NextResponse } from "next/server";
import {
  buildContinuationPrompt,
  buildDocumentWithMarker,
  buildReplacePrompt
} from "../../../features/ghostwriter/lib/prompts.js";

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

const SYSTEM_PROMPT = `You are Ghostwriter, an inline Markdown completion engine.
- At the insertion marker, try to intuit what the user wants next, be relevant, on topic, and feel seemless.
- Never introduce new sections or headings beyond what exists.
- Keep output concise (≤120 characters, ≤2 lines) and valid Markdown.
- Match the user's tone, tense, and formatting.
- If no safe continuation exists, respond with an empty string.
- Play close attention to punctuation at the insertion point. And make sure what you provide is punctually correct.`;

export async function POST(request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: "Missing OPENAI_API_KEY" },
      { status: 500 }
    );
  }

  try {
    const {
      documentText = "",
      selectionStart = 0,
      selectionEnd = 0,
      caretAtLineStart = false,
      replacing = false
    } =
      await request.json();

    const docWithMarker = buildDocumentWithMarker(
      documentText,
      selectionStart,
      selectionEnd,
      replacing
    );

    const userPrompt = replacing
      ? buildReplacePrompt(docWithMarker, documentText, selectionStart, selectionEnd)
      : buildContinuationPrompt(
          docWithMarker,
          documentText,
          selectionStart,
          caretAtLineStart
        );

    const response = await fetch(OPENAI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.35,
        max_tokens: 120
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI error:", errorText);
      return NextResponse.json({ error: "Upstream error" }, { status: 502 });
    }

    const data = await response.json();
    const rawText =
      data?.choices?.[0]?.message?.content?.trim() ??
      data?.choices?.[0]?.message?.content ??
      "";
    const text = normalizeModelText(rawText);

    return NextResponse.json({ text, prompt: userPrompt });
  } catch (error) {
    console.error("Suggest API error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

function normalizeModelText(text = "") {
  if (!text) return "";
  return text.replace(/\\n/g, "\n").replace(/\\t/g, "\t");
}
