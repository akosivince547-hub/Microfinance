# Prototype (reference)

Drop the working prototype here so it can be reviewed alongside the written
specs. This folder is for **reference/design artifacts**, not production code.

## Accepted formats

| Format | Examples | Notes |
|---|---|---|
| Clickable web prototype | `.html`, `.css`, `.js` | Open `index.html` in a browser, or I can read the code |
| Screenshots / mockups | `.png`, `.jpg`, `.webp` | One screen per file, named by screen |
| Design exports | Figma export, `.pdf`, `.svg` | |
| Diagrams | `.drawio`, `.mmd` | |
| Documents | `.docx`, `.xlsx`, `.md` | |
| Archive | `.zip` | Extract before analysis |
| Live URL | — | Paste the link; it can be fetched |

## Suggested layout

```
docs/prototype/
├── README.md          (this file)
├── screenshots/       (one image per screen)
├── html/              (if the prototype is static HTML/CSS/JS)
└── notes.md           (what each screen is meant to demo)
```

## Rules

- Do **not** put production frontend code here — that belongs in `frontend/`.
- Keep the original file names where possible; they are easier to trace back to
  the client.
- If the prototype contradicts the business spec, the **spec wins** — flag the
  difference instead of silently following the prototype.
