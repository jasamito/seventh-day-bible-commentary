# Seventh Day Bible Commentary

**https://seventhdaybiblecommentary.com** (canonical; `seventhdaybiblecommentary.org` and both `www` names redirect here)

A verse-by-verse King James Bible commentary made only of verbatim quotations from **Ellen G. White** and the early **Seventh-day Adventist pioneers**, each with its exact printed reference. Readers find a verse, then switch between an *Ellen G. White* tab and a *Pioneers* tab. A personal website; no ministry branding.

## Quick start

```powershell
npm install
npm run dev            # http://localhost:8081, this PC only, with draft chapters
npm test               # production build + output checks (what CI runs)
npm run verify:quotes  # every quotation checked verbatim against the local library (owner's PC only)
npm run preview        # serve the production build; search works here
```

Node 24 (`.node-version`). Dependencies are pinned to exact versions.

## How it is built

- **Eleventy 3** (Nunjucks), input `source/`, output `site/`. Pages are generated from JSON:
  - `data/books.json` and `data/bible/*.json`: the KJV (66 books, 1,189 chapters), exported read-only from the local `egw-library` by `scripts/export_kjv.py`.
  - `data/commentary/<book>/<cc>.json`: one file per chapter (schema in [RESEARCH_SPEC.md](RESEARCH_SPEC.md) §5).
  - `source/_data/bible.js` builds the book, chapter and verse pages and **stops the build** on an invalid chapter file (unknown book or chapter, bad verse range, wrong voice, missing reference or text, duplicate IDs).
- Pages: home (go-to-verse box, books), `/books/`, `/<book>/` (chapter grid), `/<book>/<chapter>/` (KJV text; verses with commentary link to their page), `/<book>/<chapter>/<verse>/` (verse + Ellen G. White / Pioneers tabs), search, about, privacy.
- **Plain CSS** (`source/assets/css/site.css`) with light and dark themes; no CSS framework. Self-hosted fonts (Newsreader, Inter). Small vanilla JS (`source/assets/js/`): theme, tabs, go-to-verse, copy quotation, search. No inline scripts, so the CSP can forbid them.
- **Pagefind** search over the built site. No service worker.
- Drafts live in `../private/drafts/` and are copied into `data/_drafts/` (gitignored) only by the local dev server.

## Documentation

| File | What it covers |
|---|---|
| [AGENTS.md](AGENTS.md) | Rules for AI agents (read first) |
| [RESEARCH_SPEC.md](RESEARCH_SPEC.md) | What may be quoted, priority order, the no-duplicate rule, chapter JSON schema, quote checker |
| [docs/PROJECT-VISION.md](docs/PROJECT-VISION.md) | Purpose and audience |
| [docs/EDITORIAL-GUIDELINES.md](docs/EDITORIAL-GUIDELINES.md) | Editorial principles (points to RESEARCH_SPEC.md) |
| [docs/CONTENT-WORKFLOW.md](docs/CONTENT-WORKFLOW.md) | Research → draft → preview → pull request → owner merge |
| [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) | Look and feel, colours, components |
| [docs/SECURITY.md](docs/SECURITY.md) | The GitHub publishing gate and its tests |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Previews, Cloudflare Pages, domains, rollback |
| [docs/PROJECT-STATUS.md](docs/PROJECT-STATUS.md) | Status, decisions log, open questions |
