# Project Status

Last updated: 2026-12-27

## Done

- **2026-12-11**: Prototype restructured onto the Nature's Lesson Book model: `website/` (new git repository, nothing committed yet) and `private/` (outside git). The prototype's files are archived in `private/archive/prototype-2026-12-10/` and its old git history (authored with the ministry address) in `private/archive/prototype-git-2026-12-10/`. Genesis 1 moved to `private/drafts/commentary/genesis/01.json`.
- **2026-12-11**: RESEARCH_SPEC.md revised by the owner: 1BC–7ABC, devotionals, Letters and Manuscripts and Manuscript Releases now allowed; Letters and Manuscripts (with MR) form the last priority tier; new no-duplicate rule.
- **2026-12-11**: `scripts/verify_commentary.py` updated to match: new allowed sources, Lt/Ms tier, duplicate check (same paragraph twice in a chapter; or the passage exists in a source the rule prefers, found through the library's full-text index). It checks both `data/commentary/` and `../private/drafts/commentary/`.
- **2026-12-11**: Genesis 1 draft brought into line with the no-duplicate rule: TM 135.3 → PH086 33.2, CT 185.1–185.2 → SpTEd 58.1, MH 415.1 → 8T 264.1 (details in `private/research/genesis/01.md`). `npm run verify:quotes`: **passed**, 76 entries, 93 paragraphs, no duplicates.
- **2026-12-11**: Site rebuilt: Eleventy 3.1.8 (input `source/`, output `site/`), plain CSS with light and dark themes (Tailwind removed), self-hosted fonts, no inline scripts, service worker removed (manifest and icons kept), `.com` canonical, local-only preview server on port 8081, build-time chapter check, `verify-build.mjs`, `_headers` with a strict CSP, sitemap, robots, 404, Open Graph image. New reading design: go-to-verse box, book and chapter grids, chapter pages with per-verse counts, verse pages with Ellen G. White / Pioneers tabs, copy button.
- **2026-12-11**: `npm test` passed (production build: 1,261 pages, no drafts). Browser check of the dev preview at 390 px and 1280 px, light and dark: no horizontal scrolling, tabs, theme toggle and go-to-verse working.

- **2026-12-11**: Owner reviewed the look on desktop and approved it. At the owner's request: Book / Chapter / Verse dropdown picker added as the main way to find a verse (home page and header pop-up; typing box kept below it; "•" marks commentary); Old and New Testament books now both shown, without tabs. The verse-page Ellen G. White / Pioneers tabs stay.
- **2026-12-11**: At the owner's request (modelled on kingjamesbibleonline.org), the picker and search moved into a bar under the header on every page: on phones a search icon plus Book / Chapter / Verse / ›, the icon opening a search row above; on desktop the search box on the left and the picker on the right. The home-page finder and the header pop-up were removed. `npm test` passed.
- **2026-12-11**: Owner approved the site wording (Home, About, Privacy). Genesis 1:3–5 now quotes the original letter Lt 31, 1898, par. 25 ("made the world"), with a recorded `duplicateException`, because the 1898 pamphlet PH086 33.2 that the rule prefers reads "made the work in six days". The quote checker now supports owner-approved exceptions (RESEARCH_SPEC.md §3). `npm run verify:quotes` and `npm test` passed.
- **2026-12-13**: GitHub setup steps 1–4 done. Owner created the public repository `jasamito/seventh-day-bible-commentary` (README only); `taco-ai-writer` forked it. Ruleset `protect-main` active on the default branch (confirmed through the API): pull request required, stale approvals dismissed, `check` status required, deletion and force pushes blocked, AI account can't bypass. Owner reported the repository settings on (Dependabot alerts, secret scanning, push protection; Actions read-only, can't create or approve pull requests; first-time contributors need approval). Owner added `.github/workflows/check.yml` through the website (pull request #1, merged; `check` passed on the pull request and on `main`; the file matches `private/setup/check.yml` byte for byte). The ruleset then went to 1 required approval plus approval of the most recent push (confirmed through the API). It had to start at 0, because the owner can't approve their own workflow pull request. Owner synced the fork (fork `main` = `e9e1242`). Local git identity: `taco-ai-writer` with its noreply email.
- **2026-12-13**: GitHub setup steps 5–6 done. PR #2 `site/initial-setup` (the site, no commentary chapters) approved and merged by the owner; `check` passed on the pull request and on `main`. Security tests 1–14 passed (details in [SECURITY.md](SECURITY.md)); PR #4 (deliberately broken) failed `check` and was closed unmerged. Test 15 waits for Cloudflare Pages.
- **2026-12-13**: Owner approved the Genesis 1 local preview. The draft moved to `data/commentary/genesis/01.json` on branch `chapter/genesis-01` (pull request to `main`); `npm run verify:quotes` (76 entries, 93 paragraphs, no duplicates) and `npm test` (1,292 pages) passed. Pioneer quotes come from the current library only; see the OCR decision below.

- **2026-12-14**: Owner merged Genesis 1 (PR #6).
- **2026-12-14**: Genesis 3–7 drafted by helper agents (Gemini 4 Neon, from the brief in `private/agent-briefs/chapter-brief.md`), each checked by Claude (`verify_commentary.py` plus a relevance spot check). Genesis 2 was drafted 2026-12-13. All in `private/drafts/`, `npm run verify:quotes` passed.
- **2026-12-14**: Owner decisions applied: A. T. Jones's 1908 *Medical Missionary* entries removed (2 from Genesis 1, 27 from the Genesis 2–7 drafts); Genesis 6:5 quotes the clean `RH December 27, 1898, par. 11` with an owner-approved `duplicateException` over `ST October 6, 1898, par. 9`.

- **2026-12-14 to 2026-12-15**: Genesis 2–50 drafted by helper agents (Gemini 4 Neon and GPT Astra 6.3, one chapter at a time, from `private/agent-briefs/chapter-brief.md`), each re-verified and spot-checked by Claude. Owner decisions of 2026-12-15 (SDA pioneers only; authors who left: only while in the church; no EGW pamphlets after 1915; publisher's appendix notes are not EGW) applied to the drafts.
- **2026-12-22**: Owner answered the 23 open questions on Genesis 2–50 (`private/research/genesis/OWNER-QUESTIONS-2026-12-22.md`). Drafts updated: Gen 5:28–29 gains `1884 JHW, AERS 309.3`; Gen 11 loses `4T 29.3`; Gen 24 loses the unsigned `ARSH Aug. 4, 1863, p. 76`. New rules in RESEARCH_SPEC.md §2 and §4.
- **2026-12-22**: `verify_commentary.py` now also rejects EGW pamphlets printed after 1915 (and ranks them as compilations, so `PH144 7.1` no longer beats `Lt 35, 1890, par. 11`), publisher's appendix notes, Millerite writers and periodicals, and A. T. Jones after 1905 / J. M. Stephenson after 1854. Tested on a file of deliberately bad quotes (all five caught, the good one passed); all 50 Genesis chapter files pass.
- **2026-12-22**: At the owner's request: on the chapter page each count ("7 Ellen G. White quotes", "3 pioneer quotes") is its own link that opens the verse page on that tab; the last tab used is no longer remembered; the previous/next-verse links keep the reader's tab. Owner checked it in the local preview. `npm test` passed.
- **2026-12-22**: Owner merged PR #8, then approved the Genesis 2–50 previews and asked for them in one pull request (`chapter/genesis-02-50`). The 49 chapters moved from `private/drafts/` to `data/commentary/genesis/` (`lastVerified` 2026-12-22); a copy of the drafts is in `private/archive/drafts-2026-12-22-genesis-approved/`. AGENTS.md now allows several chapters in one pull request when the owner asks.
- **2026-12-22**: Owner merged Genesis 2–50 (PR #9).
- **2026-12-22 to 2026-12-24**: 481 more chapters drafted by helper agents, local only: all of Exodus–Deuteronomy, Joshua, Judges, Ruth, 1–2 Samuel, 1 Kings, Daniel, Matthew, John, Acts, Romans, Ephesians, Philippians, Hebrews, James and Revelation, and parts of six other books.
- **2026-12-24**: Owner decisions on those drafts put into RESEARCH_SPEC.md, the site and the quote checker: unsigned periodical pieces without an author, labelled corrections for misprints, the stray scan mark "PICTURE" hidden, Crosier's 1846 article allowed.
- **2026-12-25**: Owner merged those rule, site and checker changes (PR #10).
- **2026-12-27**: Owner approved the Genesis corrections (branch `fix/genesis-2026-12-24`, 39 chapters): 5 passages added (Gen 14:14; 15:9–17; 16:3–6; 17:18–19; 21:1–3), 31 scan errors corrected from the original pages, the year shown on 149 Ellen White entries, and one name form on 18 entries.
- **2026-12-27**: More scan errors corrected in published Genesis (branch `fix/genesis-scan-errors-2026-12-27`): 128 places in 37 chapters, each read on the printed page of the original paper. No passages added or removed.

## In progress

- Drafting the remaining chapters, in Bible order (local only until the owner approves them).

## Known issues

- Search works only on the production build (`npm test` → `npm run preview`), which has no commentary until a chapter is published.
- `npm run dev:tailnet` will likely need the same Windows Firewall change as Nature's Lesson Book before the iPhone can reach it.

## Next steps

1. More books, through [CONTENT-WORKFLOW.md](CONTENT-WORKFLOW.md) (owner: commentary before going live).
2. Cloudflare Pages and the two domains; then security test 15.

## Decisions log

| Date | Decision |
|---|---|
| 2026-12-11 | Project lives at `E:\04_PERSONAL\websites\seventh-day-commentary\` (moved from `03_REVELATION_PUBLISHING` on 2026-12-11) |
| 2026-12-11 | Name **Seventh Day Bible Commentary**: two words, no hyphen, anywhere |
| 2026-12-11 | **seventhdaybiblecommentary.com** canonical; `.org` 301-redirects to it |
| 2026-12-11 | Personal website, not Revelation Publishing: no ministry branding, email or contact details |
| 2026-12-11 | GitHub `jasamito/seventh-day-bible-commentary` (public); AI works as `taco-ai-writer` from its fork |
| 2026-12-11 | Content: verbatim quotations from Ellen G. White and the early Adventist pioneers on KJV verses or ranges |
| 2026-12-11 | No PWA service worker at launch; manifest and icons kept |
| 2026-12-11 | Plain CSS, no Tailwind; light/dark mode |
| 2026-12-11 | Allowed EGW sources widened (1BC–7ABC, devotionals, Lt/Ms, MR); no-duplicate rule: original over compilation, then higher tier, then earliest printing; MR ranked with Lt/Ms |
| 2026-12-11 | Verse pages use tabs (Ellen G. White / Pioneers) rather than stacked sections; owner asked for a simple, phone-first design and allowed a new style |
| 2026-12-11 | Finding a verse: a bar under the header on every page, like kingjamesbibleonline.org: phones show a search icon + Book / Chapter / Verse dropdowns (the icon opens a search row); desktop shows search left, dropdowns right. Testament book lists shown together, no tabs. Phone testing of the preview not needed (owner) |
| 2026-12-11 | Site wording (Home, About, Privacy) approved by the owner |
| 2026-12-11 | Genesis 1:3–5 quotes the original letter Lt 31, 1898, par. 25 (to Uriah Smith) rather than PH086 33.2, whose printing reads "work" for "world"; recorded as an owner-approved `duplicateException` naming PH086 33.2. (Briefly TM 135.3 earlier the same day.) Owner exceptions to the no-duplicate rule are allowed, entry by entry |
| 2026-12-13 | Chapters go ahead now from the current library; pioneer finds from a future Mistral OCR of the old periodicals are added later in small pull requests. Each research record notes which sources were searched. **Proposed, not yet decided** (settle in RESEARCH_SPEC.md before the first OCR quote): OCR only for pioneer quotes, never Ellen G. White; proofread against the page scan; its own reference style; its own database, not `library.db`; a library copy of a passage wins over an OCR copy |
| 2026-12-14 | A paragraph may appear in more than one chapter (still once per chapter) |
| 2026-12-14 | No A. T. Jones 1908 *Medical Missionary* articles; his earlier writings stay |
| 2026-12-14 | Pioneers: a clean later edition may be preferred over a misprinted earlier one (Uriah Smith 1897 HHMLD over 1884 MND) |
| 2026-12-14 | Keep the *Spiritual Gifts* vol. 3 "amalgamation" passages (3SG 64.1, 3SG 75.2) on Genesis 6: the commentary is a finding resource |
| 2026-12-14 | Genesis 6:5: `RH December 27, 1898, par. 11` approved over the misprinted `ST October 6, 1898, par. 9` |
| 2026-12-14 | Genesis 5:22: trim the less pertinent devotional quotes; keep all that really speak to the verse, even if long |
| 2026-12-22 | Verse-page tab: opens the tab tapped on the chapter page (or the first with quotations); previous/next verse keep the current tab; no remembered tab between visits |
| 2026-12-15 | Pioneers = Seventh-day Adventist pioneers (no Millerites, no non-Adventist Sabbath-keepers); authors who left: only what they wrote while in the church; no EGW pamphlets printed after 1915; publisher's appendix notes are not EGW |
| 2026-12-22 | Children's columns allowed; unsigned periodical pieces credited only to the editor left out, except *Present Truth* (E. J. Waggoner); signed pieces and named speakers credited to the writer; Conradi 1909 and Lanphear 1864 kept, D. P. Hall left out; differing pioneer readings kept verbatim; no exceptions for the four flawed-printing cases |
| 2026-12-22 | Genesis 2–50 approved; one pull request for all 49 chapters. Commentary for more books comes before going live |
| 2026-12-24 | Unsigned periodical pieces allowed, shown with the periodical and no author. "Studies in Galatians" (1899–1900) and two other unsigned *Review* pieces accepted as A. T. Jones's |
| 2026-12-24 | Misprints: printed words kept, with a labelled correction in square brackets. Library copy repaired where only the scan is wrong |
| 2026-12-24 | Ellen G. White's periodical quotations show the year the paper began, not the year of the article |
| 2026-12-24 | One form per author name: John N. Loughborough, Joseph H. Waggoner, Roswell F. Cottrell, Ellet J. Waggoner |
| 2026-12-24 | O. R. L. Crosier's 1846 sanctuary article allowed; passages where a pioneer quotes another writer allowed |
| 2026-12-24 | `RH March 24, 1868, Art. A, par. 7`, signed by James and Ellen White together, is quoted under James White |
| 2026-12-24 | Remaining books are drafted in Bible order |
| 2026-12-27 | Genesis corrections approved |
| 2026-12-11 | Input folder `source/` (as on Nature's Lesson Book); every KJV chapter gets a page, verse pages only for chapters with commentary |

## Open questions

- RSS feed of new chapters: wanted?
- Visitor statistics (Cloudflare Web Analytics, cookieless): wanted?
