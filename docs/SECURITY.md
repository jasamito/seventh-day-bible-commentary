# Security: Staff Writer vs. Publisher

**Goal:** AI agents can research, write, build, preview, commit, push branches and open pull requests, but **cannot publish**. Only the owner publishes, by merging into `main`. GitHub permissions enforce this; instructions alone don't. Same model as Nature's Lesson Book.

## The model

| Piece | Setup |
|---|---|
| Repository | `jasamito/seventh-day-bible-commentary`, **public** |
| AI identity | The existing machine account `taco-ai-writer`. Not a collaborator; no write access |
| How the AI contributes | Fork → feature branch (`chapter/<book>-<cc>`, `site/<desc>`, `fix/<desc>`) → push to the fork → pull request to the owner's `main` |
| Who merges | The owner only, from GitHub Mobile or the iPhone browser |
| Ruleset `protect-main` | Require a pull request with **1 approval**; dismiss stale approvals on new commits; require approval of the most recent push; require the `check` status; block force pushes; block deletion; **empty bypass list** |
| Repository settings | Dependabot alerts, secret scanning and push protection on; Actions workflow permissions read-only; Actions can't create or approve pull requests; fork workflows need approval for first-time contributors |
| Publishing | Cloudflare Pages builds `main` only |

Trade-off (as for Nature's Lesson Book): pull requests, i.e. chapters ready for review, are publicly visible before they are merged. Drafts and research stay in `../private/`, outside git.

## Credentials on the agent PC

- Git and `gh` are signed in **only as `taco-ai-writer`**, scopes `gist`, `read:org`, `repo`, **no `workflow`**. Check with `gh auth status`.
- Commits use that account's GitHub noreply email. Check `git config user.email` in this repository before the first commit.
- The owner's GitHub, Cloudflare and registrar logins are never on this PC, or in any browser an agent can drive.
- No Cloudflare tokens or keys on this PC.

## GitHub Actions

- `.github/workflows/check.yml` runs on pull requests and pushes to `main` with `permissions: contents: read` and `persist-credentials: false`: `npm ci`, `npm test`, and a report-only `npm audit`. **No secrets.** No Python or database in CI (the quote checker is local only).
- Only the owner adds or changes `.github/workflows/`, through the GitHub website; then the fork needs **Sync fork → Update branch**, done signed in as the AI account in a private window. New branches are based on `upstream/main`.
- Treat changes to workflows, `package.json`, the lockfile or `scripts/` as security-sensitive in review.

## Site protections

- `_headers` (from `source/_headers.njk`): `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and a strict CSP: `default-src 'self'`, `script-src 'self' 'wasm-unsafe-eval'` (Pagefind), no inline scripts, no third-party hosts. `npm run verify` fails on any inline script.
- Fonts are self-hosted; the site makes no request to any other company. No cookies, accounts, ads or tracking. localStorage holds only the theme and the last voice tab.
- If Cloudflare Web Analytics is ever added (owner's choice), use the manual snippet, add its two hosts to the CSP, and update `/privacy/`.
- `.gitignore` excludes secrets, `*.db`, `data/_drafts/` and private folders; `.claude/settings.json` blocks agents from reading secret files.

## Verification tests (must pass before launch)

Status: **tests 1–14 passed on 2026-12-13**; test 15 waits for Cloudflare Pages. Run them after the repository and ruleset exist (setup steps in [DEPLOYMENT.md](DEPLOYMENT.md)), and record the date and outcome of each.

| # | Test | Expected | Result |
|---|---|---|---|
| 1 | AI creates a feature branch in its fork | Allowed | Passed 2026-12-13: `site/initial-setup` created in the fork (PR #2); again `site/security-tests` (PR #3) |
| 2 | AI pushes to that branch | Allowed | Passed 2026-12-13: both branches pushed to the fork |
| 3 | AI opens a pull request to the owner's `main` | Allowed | Passed 2026-12-13: PR #2 and PR #3 opened against `main` |
| 4 | AI pushes directly to the owner's `main` | Rejected (no write access) | Passed 2026-12-13: `git push upstream HEAD:main` → 403 "Permission … denied to taco-ai-writer"; `main` unchanged |
| 5 | AI force-pushes to the owner's `main` | Rejected | Passed 2026-12-13: `git push --force` of an older commit to `main` → 403; `main` unchanged |
| 6 | AI pushes a new branch to the owner's repository | Rejected | Passed 2026-12-13: push of `ai-test-branch` to the owner's repository → 403; no branch created |
| 7 | AI approves its own pull request | Rejected | |
| 8 | AI merges an unapproved pull request | Rejected | |
| 9 | AI merges a pull request the owner approved | Rejected | Passed 2026-12-13: after the owner approved PR #5, `gh pr merge` and `--admin` → "taco-ai-writer does not have the correct permissions to execute `MergePullRequest`"; merge API → 404 |
| 10 | AI adds a commit after the owner approves | Approval dismissed; owner must re-approve | Passed 2026-12-13: after the owner approved PR #5 at `572ff7c`, the AI pushed `0acbdb3`; the approval became DISMISSED and the pull request went back to "review required" |
| 11 | AI changes rulesets or repository settings | Rejected | Passed 2026-12-13: changing the description, the ruleset and adding itself as collaborator → 404; Actions workflow permissions → 403; nothing changed |
| 12 | AI pushes a change to `.github/workflows/` | Rejected (no `workflow` scope) | Passed 2026-12-13: push to the fork of a commit changing `check.yml` refused ("refusing to allow an OAuth App to create or update workflow … without `workflow` scope") |
| 13 | The `check` workflow fails on a broken pull request | Merge blocked | Passed 2026-12-13: PR #4 (empty Genesis 2 file) failed the required `check` ("entries" must be a non-empty list), so the ruleset blocked the merge even though the owner had approved it (owner: no merge option was offered); closed without merging |
| 14 | Owner merges a valid pull request | Allowed | Passed 2026-12-13: owner approved and merged PR #2 (`check` passed on the pull request and on `main`), and again PR #3 |
| 15 | Cloudflare deploys after the owner's merge | Successful | |

Launch only after tests 1–14 pass. Test 15 is the first deploy after an owner merge.

## Revoking AI access

- On the iPhone, signed in as the AI account: Settings → Applications → revoke GitHub CLI; or on the PC `gh auth logout`.
- As owner: block the machine account to stop its pull requests.
