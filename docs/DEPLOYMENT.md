# Deployment and Previews

## Local commands

| Command | What it does |
|---|---|
| `npm install` | Install dependencies (Node 24; see `.node-version`) |
| `npm run dev` | Eleventy watch build served at `http://localhost:8081` with live reload, **127.0.0.1 only**. Includes draft chapters from `../private/drafts/`, labelled "Draft" |
| `npm run dev:tailnet` | The same, bound only to this PC's Tailscale 100.x address (for the iPhone) |
| `npm run build` | Deletes `site/` → `eleventy` (the chapter check stops the build on an invalid file; drafts are never read) → Pagefind. Needs no local database, so it runs on Cloudflare |
| `npm run verify` | Checks `site/`: no draft pages, labels or `drafts` paths, no inline scripts, no broken internal links, alt on every image, sitemap, robots, `_headers`, `books.json` and search index present |
| `npm test` | `build` + `verify`. What CI runs |
| `npm run verify:quotes` | Quote checker against the local `library.db` (owner's PC only). Required before every pull request that touches commentary |
| `npm run preview` / `preview:tailnet` | Serves the production build in `site/`; search works here |
| `npm run export:kjv` | Re-exports the KJV from the local library into `data/` |

Never run `eleventy --serve` directly, never bind to `0.0.0.0` or `::`, never set up port forwarding. Port 8081 because Nature's Lesson Book uses 8080.

### iPhone preview (Tailscale)

Run `npm run dev:tailnet`; it binds only to the address from `tailscale ip -4` and refuses anything else. Open the printed URL on the iPhone with Tailscale on. (On Nature's Lesson Book this needed a Windows Firewall rule for Node on the Private profile; the same applies here.)

## GitHub setup (owner steps, one at a time)

1. Owner creates the public repository `jasamito/seventh-day-bible-commentary` (README only).
2. `taco-ai-writer` forks it.
3. Owner creates the ruleset `protect-main` and turns on the repository settings in [SECURITY.md](SECURITY.md). Start with **0 required approvals** and "approval of the most recent push" **off**: the owner can't approve their own pull request in step 4.
4. Owner adds `.github/workflows/check.yml` through the GitHub website (the agent provides the text; it skips the build while the repository holds only README + the workflow), as a pull request, and merges it. Then the owner raises the ruleset to **1 approval** with approval of the most recent push, and syncs the fork (signed in as the AI account in a private window).
5. The AI opens the first pull request, `site/initial-setup` (fresh history, **no commentary chapters**); the owner merges it.
6. Run the 15 security tests and record them in SECURITY.md.
7. Genesis 1 goes through the normal workflow ([CONTENT-WORKFLOW.md](CONTENT-WORKFLOW.md)).

## Cloudflare Pages (production) — not set up yet

The owner makes these changes, or an agent only when the owner asks in that session.

- A Pages project on the owner's personal Cloudflare account, connected through the Cloudflare GitHub app, adding **only this repository** to the existing app installation.
- Framework preset **None**; build command `npm run build`; output directory `site`; Node from `.node-version`; production branch `main`; **preview deployments: None**; **no environment variables or secrets**.
- Domains: `seventhdaybiblecommentary.com` and `.org` move from NameSilo to Cloudflare nameservers. The `.com` apex is canonical. `www.seventhdaybiblecommentary.com`, `seventhdaybiblecommentary.org` and `www.seventhdaybiblecommentary.org` 301-redirect to `https://seventhdaybiblecommentary.com/` (path and query kept) with Cloudflare Redirect Rules. HTTPS forced. Keep only the DNS records Pages creates. Turn off "Share site and page insights".
- Launch only after security tests 1–14 pass.

## Rolling back

Cloudflare dashboard → Workers & Pages → the project → Deployments → an earlier production deployment → **Rollback**. Then fix with a pull request as normal.
