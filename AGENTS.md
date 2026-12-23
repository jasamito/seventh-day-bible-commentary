# AGENTS.md — Seventh Day Bible Commentary

Rules for every AI agent (Claude Code, Codex, Gemini or any other) working on this repository. Read this first, then whichever `docs/` file fits your task (see the README's documentation table). The site name is **Seventh Day Bible Commentary**: two words, no hyphen. Never write "Seventh-day Bible Commentary".

## Non-negotiable rules

1. **Never publish.** Do not push to `main`, merge a pull request, approve a pull request, or change repository, ruleset, Cloudflare or DNS settings. Only the site owner merges into `main`, and that merge is the **only** approval to publish. A local draft, a branch, a pull request or a preview is not approval.
2. **Work in the AI fork.** Create a feature branch from `upstream/main`, commit there, push it to the AI account's fork, and open a pull request against the owner's `main`. Branch names: `chapter/<book>-<cc>` (one chapter per pull request, unless the owner asks for several together, e.g. `chapter/genesis-02-50`), `site/<short-description>` or `fix/<short-description>`.
3. **Never commit private material.** Nothing from `../private/` (drafts, research records, archives) goes into this repository until the owner has approved the chapter's local preview. Never commit `library.db`, bulk exports of Ellen White or pioneer text, passwords, tokens, keys or email addresses. This repository is **public**.
4. **Quotations follow [RESEARCH_SPEC.md](RESEARCH_SPEC.md).** Every Ellen G. White and pioneer quotation comes from the local `egw-library` (MCP tools, or `python E:\02_SHARED\tools\egw-ai-app\egw.py`), verbatim, with its exact printed reference, after reading the paragraph in context (`lookup_reference`, `context=2`). Never quote from memory. Never write AI prose, summaries or headings into the commentary. Each passage appears once, from its original source (the no-duplicate rule).
5. **KJV text comes only from the local library export** (`data/bible/`, made by `npm run export:kjv`).
6. **Run `npm test` and `npm run verify:quotes` before opening a pull request**, and put the real results in its description. `verify:quotes` needs the local library and runs only on the owner's PC; CI and Cloudflare can't run it. Never claim something was tested if it wasn't.
7. **Keep `docs/PROJECT-STATUS.md` current** when you finish a piece of work or a decision is made.
8. **Follow the workspace rules** in `E:\AGENTS.md` (one writer per folder, secrets are never read, `05_OPERATIONS` is off limits, never overwrite files, and so on).
9. **Ask before** adding a dependency, changing `.github/workflows/`, the build scripts or the security setup.

## Where things live

```
E:\04_PERSONAL\websites\seventh-day-commentary\
├── website\                          ← this git repository (public on GitHub)
│   ├── RESEARCH_SPEC.md               editorial and quotation rules (governs all content)
│   ├── data\books.json, data\bible\   KJV (public domain), exported from the local library
│   ├── data\commentary\<book>\<cc>.json   chapters ready for review or published
│   ├── source\                        Eleventy templates, CSS, JS (input folder)
│   ├── source\_data\bible.js          builds all page data + the build-time content check
│   ├── eleventy.config.js             build settings, filters, drafts mirroring
│   ├── scripts\                       preview server, build checks, quote checker, KJV export
│   ├── site\                          build output (gitignored)
│   └── docs\                          project documentation
└── private\                          ← NOT in git
    ├── drafts\commentary\<book>\<cc>.json   draft chapters (local dev server only)
    ├── research\<book>\<cc>.md              research record per chapter
    └── archive\                             the 2026-12-10 prototype and its old git history
```

## Previews

- `npm run dev`: local preview at `http://localhost:8081`, this PC only. Shows published chapters **and** drafts from `../private/drafts/`, labelled "Draft".
- `npm run dev:tailnet`: the same, reachable only from the owner's Tailscale devices. Never bind a server to `0.0.0.0` or expose it to the internet. Never run `eleventy --serve` directly.
- `npm test` then `npm run preview` (or `preview:tailnet`): the production build, without drafts. Search works only here.

## Approval and handoff

1. `npm run verify:quotes` passes on the draft; then the owner approves the chapter's **local preview** before it moves into `data/commentary/`.
2. The owner reviews and approves the pull request, then **the owner merges**. Any commit pushed after an approval needs a fresh approval. Cloudflare deploys `main` automatically.
3. If you are blocked or unsure whether something counts as approval, stop and ask the owner.
