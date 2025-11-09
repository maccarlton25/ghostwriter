"use client";

import { templates } from "../lib/templates.js";

export default function TemplateGrid({ onApply }) {
  return (
    <div className="template-grid">
      {templates.map((template) => (
        <button
          key={template.id}
          type="button"
          className="template-card"
          onClick={() => onApply(template)}
        >
          <span className="template-icon" aria-hidden="true">
            <template.Icon />
          </span>
          <span>{template.label}</span>
        </button>
      ))}
    </div>
  );
}
