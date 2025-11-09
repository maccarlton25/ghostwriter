import {
  TemplateIconPRD,
  TemplateIconNotes,
  TemplateIconBlog,
  TemplateIconDocs
} from "../components/icons.jsx";

export const templates = [
  {
    id: "prd",
    label: "Product Requirements (PRD)",
    Icon: TemplateIconPRD,
    markdown: `# Product Requirements Document

## Summary
Describe the problem and the outcome you're targeting.

## Goals
- 

## Non-Goals
- 

## User Stories
1. As a ..., I want ...

## Success Metrics
- 

## Open Questions
- `
  },
  {
    id: "notes",
    label: "Meeting Notes",
    Icon: TemplateIconNotes,
    markdown: `# Meeting Notes
**Date:** 
**Attendees:** 

## Agenda
1. 
2. 

## Discussion
- 

## Action Items
- [ ] Owner – Task`
  },
  {
    id: "blog",
    label: "Blog Draft",
    Icon: TemplateIconBlog,
    markdown: `# Blog Title

_Optional subtitle or pull quote._

## Introduction

## Section 1

## Section 2

## Conclusion

**Call to action:** `
  },
  {
    id: "docs",
    label: "Documentation",
    Icon: TemplateIconDocs,
    markdown: `# Title

## Overview

## Installation

## Usage

## API

## Troubleshooting

## References`
  }
];
