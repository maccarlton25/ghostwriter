"use client";

import TemplateGrid from "./TemplateGrid.jsx";

export default function EditorSurface({
  editorRef,
  previewHtml,
  isPreview,
  isEditorEmpty,
  onInput,
  onKeyDown,
  onBlur,
  onPointerDown,
  onApplyTemplate
}) {
  return (
    <section className="editor-container">
      <div className="editor-surface">
        <div
          ref={editorRef}
          className={`editor ${isPreview ? "hidden" : ""}`}
          contentEditable
          spellCheck={false}
          onInput={onInput}
          onKeyDown={onKeyDown}
          onBlur={onBlur}
          onPointerDown={onPointerDown}
          aria-label="Markdown editor"
        />
        {isPreview ? (
          <div
            className="preview-pane"
            dangerouslySetInnerHTML={{
              __html: previewHtml || "<p><em>No content yet.</em></p>"
            }}
          />
        ) : null}
        {!isPreview && isEditorEmpty && (
          <div className="template-overlay">
            <TemplateGrid onApply={onApplyTemplate} />
          </div>
        )}
      </div>
    </section>
  );
}
