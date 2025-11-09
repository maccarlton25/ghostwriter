# Ghostwriter Prototype

Ghostwriter is a Next.js playground for experimenting with inline AI-assisted writing. It renders a VS Code-inspired IDE shell where you can manage markdown files, trigger ghost-text completions, and preview rendered output side by side.

## Features

- **IDE shell** – Explorer rail, tabs, editor/preview toggle, and inline tips so writers can get started quickly.
- **Local file tree** – In-browser storage (`localStorage`) persists folders/files, templates, and rename state without a backend.
- **Ghost completions & replacements** – Hit `Tab` for inline suggestions; select text + `Tab` for rewrite candidates.
- **Template zero state** – When a file is empty, pick from PRD, Notes, Blog, or Documentation scaffolds.
- **OpenAI-powered suggestions** – `/api/ghost-suggest` proxies to the OpenAI Chat Completions API to generate context-aware ghost text.

## Getting Started

```bash
# Install dependencies
npm install

# Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to explore the workspace.

## Environment Variables

Create `.env.local` in the project root (this file is ignored by Git) and set:

```
OPENAI_API_KEY=sk-your-key
OPENAI_MODEL=gpt-4o-mini # optional; defaults to gpt-4o-mini
```

The API route reads `OPENAI_API_KEY` on every call; without it, completions fall back to heuristic suggestions only.

## Project Structure

```
app/
  page.js              # Next.js route rendering the feature module
  api/ghost-suggest/   # Server route calling OpenAI
features/ghostwriter/
  GhostwriterApp.jsx   # Main workspace component
  components/          # Explorer, tabs, editor, template grid, etc.
  lib/                 # File tree helpers, prompt builders, suggestion logic
codex/                 # Local design notes (ignored from git)
```

The UI code is organized under `features/ghostwriter/` to keep Next.js routes lightweight and to make it easy to reuse the workspace in other surfaces.

## Deployment Notes

- The repository root (`ghostwriter/`) is also the deploy root on Vercel. No additional configuration is required unless you change the directory layout.
- Make sure `.env.local` is configured in Vercel’s dashboard (Environment Variables) with the same keys if you need completions in production.

## Tips

- Press `Tab` once to request ghost text and again to accept. Keep typing to dismiss.
- Select text first and press `Tab` for replacement suggestions.
- Drag files or folders in the explorer to reorganize; drop onto the bottom “root” target to move items back to the top level.

Happy writing!
