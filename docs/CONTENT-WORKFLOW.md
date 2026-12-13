# Content Workflow (one chapter at a time)

| Stage | Location | In git? |
|---|---|---|
| Research record | `../private/research/<book>/<cc>.md` | No |
| Draft chapter | `../private/drafts/commentary/<book>/<cc>.json` | No. Local dev server only, labelled "Draft" |
| Ready for review | `data/commentary/<book>/<cc>.json` on a `chapter/<book>-<cc>` branch in the AI fork | Yes (public pull request) |
| Published | The same file on `main` | Yes, live |

`<cc>` is the chapter number with two digits (`01.json`); Psalms 100–150 use three (`119.json`).

## Steps

1. **Research** with the `egw-library` tools, following [RESEARCH_SPEC.md](../RESEARCH_SPEC.md). Read every candidate in context (`lookup_reference`, `context=2`). Record searches run, candidates rejected and why, and any duplicate copies found (and which one was kept) in the research record.
2. **Draft** the chapter JSON in `../private/drafts/commentary/`. Copy text from the library, never retype it.
3. **Check:** `npm run verify:quotes` (checks drafts and `data/commentary/`). Fix every error. A `DUPLICATE` error names the reference to quote instead.
4. **Preview:** `npm run dev` → `http://localhost:8081/<book>/<chapter>/`. The owner reviews the chapter on desktop and phone.
5. **After the owner approves the preview:** branch from `upstream/main` as `chapter/<book>-<cc>`, move the file into `data/commentary/<book>/`, run `npm test` and `npm run verify:quotes`, commit, push to the fork, and open a pull request with a summary, the works cited, and both test results.
6. **The owner** approves the latest commit and merges. Cloudflare publishes `main`.

A draft, branch, pull request or preview is never approval to publish. One pull request per chapter.

## Quote checker (`scripts/verify_commentary.py`)

Local only (needs `E:\02_SHARED\tools\egw-ai-app\data\library.db`). Pass a file or folder to check only that; `--no-duplicates` skips the slower duplicate search (never for a pull request).
