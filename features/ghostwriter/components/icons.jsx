"use client";

const ICON_STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.2,
  strokeLinecap: "round",
  strokeLinejoin: "round"
};

export function TemplateIconPRD(props) {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" {...props}>
      <path d="M6.5 2.5h5l3 3v11a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2z" {...ICON_STROKE} />
      <path d="M11.5 2.5v3h3" {...ICON_STROKE} />
      <path d="M7.5 8.5h6" {...ICON_STROKE} />
      <path d="M7.5 11h6" {...ICON_STROKE} />
      <path d="M7.5 13.5h4" {...ICON_STROKE} />
    </svg>
  );
}

export function TemplateIconNotes(props) {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" {...props}>
      <path d="M6.5 2.5h5l3 3v11a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2z" {...ICON_STROKE} />
      <path d="M11.5 2.5v3h3" {...ICON_STROKE} />
      <rect x="7.5" y="7.5" width="2.2" height="2.2" rx="0.5" {...ICON_STROKE} />
      <path d="M12.5 8.5h2" {...ICON_STROKE} />
      <rect x="7.5" y="11.5" width="2.2" height="2.2" rx="0.5" {...ICON_STROKE} />
      <path d="M12.5 12.5h2" {...ICON_STROKE} />
    </svg>
  );
}

export function TemplateIconBlog(props) {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" {...props}>
      <path d="M6.5 2.5h5l3 3v11a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2z" {...ICON_STROKE} />
      <path d="M11.5 2.5v3h3" {...ICON_STROKE} />
      <path d="M7.5 8.5c1 .7 1.5.7 2.5 0s1.5-.7 2.5 0 1.5.7 2.5 0" {...ICON_STROKE} />
      <path d="M7.5 12.5h5" {...ICON_STROKE} />
    </svg>
  );
}

export function TemplateIconDocs(props) {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" {...props}>
      <path d="M4.5 5.5h5l3 3v8a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z" {...ICON_STROKE} />
      <path d="M9.5 5.5v3h3" {...ICON_STROKE} />
      <path d="M8.5 2.5h5l3 3v9a2 2 0 0 1-2 2" {...ICON_STROKE} />
      <path d="M13.5 2.5v3h3" {...ICON_STROKE} />
    </svg>
  );
}

export function GenericFileIcon(props) {
  return (
    <svg viewBox="0 0 20 20" width="14" height="14" {...props}>
      <path d="M6 2h5l3 3v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" {...ICON_STROKE} />
      <path d="M11 2v3h3" {...ICON_STROKE} />
      <path d="M7 9h6" {...ICON_STROKE} />
      <path d="M7 12h4.5" {...ICON_STROKE} />
    </svg>
  );
}

export function FolderIcon(props) {
  return (
    <svg viewBox="0 0 20 20" width="14" height="14" {...props}>
      <path d="M2.5 7h15v8a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2z" {...ICON_STROKE} />
      <path d="M2.5 7L3.7 4h4.2l1.6 2.6H17" {...ICON_STROKE} />
    </svg>
  );
}

export function CaretIcon({ hidden = false }) {
  return (
    <svg
      viewBox="0 0 12 12"
      width="10"
      height="10"
      style={{ opacity: hidden ? 0 : 0.6 }}
    >
      <path
        d="M4.5 3.5l3 2.5-3 2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
