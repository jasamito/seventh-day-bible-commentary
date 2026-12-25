# Research Specification — Seventh Day Bible Commentary

This specification governs all research, curation, formatting, and automated verification for **Seventh Day Bible Commentary** (`seventhdaybiblecommentary.com`). Every chapter JSON file in `data/commentary/` must conform to this specification and pass `python scripts/verify_commentary.py` with zero errors before build.

> **Revised 2026-12-11 (owner):** the S.D.A. Bible Commentary EGW volumes (`1BC`–`7ABC`), the daily devotionals, Letters and Manuscripts (`Lt`/`Ms`) and Manuscript Releases (`MR`) are now **allowed**. A new **no-duplicate rule** (§3) shows each passage once, from its original source. `scripts/verify_commentary.py` enforces this file (duplicate check added 2026-12-11; the author and pamphlet rules of 2026-12-15 added 2026-12-22; unsigned pieces, Crosier 1846 and corrections added 2026-12-24).

---

## 1. Core Principles

1. **Primary Source Original Research Only:** Every verse and verse-range entry is researched directly from Ellen G. White's writings and the primary writings of Seventh-day Adventist pioneers using the local `egw-library` database (`E:\02_SHARED\tools\egw-ai-app\data\library.db`, read-only). Ellen G. White quotes may come from her published books (including the EGW comments in `1BC`–`7ABC` and the daily devotionals), periodicals, pamphlets, Letters and Manuscripts, and Manuscript Releases, within the limits of §2 and §3. Never use the editorial (non-EGW) material of any commentary.
2. **Pure Verbatim Quotes — Zero AI Prose or Headings:** Never write AI commentary summaries, introductions, transitions, or AI-invented topic headings. Every quote must match `library.db` **verbatim** (preserving original 19th/early-20th-century spelling, capitalization, and punctuation) with its exact printed reference.
3. **Optional Verbatim Source Title:** Each entry may include a `sourceTitle` drawn directly from the `heading` field of `library.db` (original chapter title or periodical article title; for periodical headings prefixed with the issue date already shown in `ref`, the exact title after the em-dash is allowed). Never invent or paraphrase a `sourceTitle`.
4. **Two Clearly Separated Voices:** Ellen G. White and Seventh-day Adventist Pioneers are strictly separated in data (`"voice": "egw"` vs. `"voice": "pioneer"`), displayed with Ellen G. White on top and Pioneers below when viewing Both, and individually toggleable (`Both` / `Ellen White Only` / `Pioneers Only`).
5. **Context & Verse-Range Integrity:** Always inspect surrounding paragraphs (`lookup_reference(context=2)`) before selecting a quote. Attach quotes to either a single verse (`verseStart == verseEnd`) or a verse range (`verseStart < verseEnd`, e.g., `Gen 1:1–2` or `Gen 1:26–27`) so multi-verse passages are never duplicated across adjacent verses.
6. **No Duplicate Quotes:** The same passage is never shown twice. When it appears in more than one source (for example in *The Desire of Ages* and again in a devotional), only the copy chosen by the rule in §3 is shown; the other copies are left out. Within a chapter, the same paragraph is never attached to two entries; use a verse range instead. A paragraph **may** appear again in another chapter when it speaks to verses there too (owner decision 2026-12-14).

---

## 2. Ellen G. White Scope & Exclusion List (Audited from `egw-library`)

Audit of `library.db` (`collection = "egw"`: 119 Books, 77 Periodicals, 168 Pamphlets, 17 Devotionals, 27 Manuscript Releases, 12 Miscellaneous Collections, 9 Biography; `collection = "letters"`: 8,423 Letters and Manuscripts):

### Allowed EGW Sections
- `Books` (excluding the explicit codes below), **including** the S.D.A. Bible Commentary EGW volumes `1BC`–`7BC`, `7ABC`
- `Devotionals` — all 17 daily devotional compilations (`AG`, `BLJ`, `CC`, `CTr`, `FLB`, `HP`, `LHU`, `Mar`, `ML`, `OFC`, `OHC`, `RC`, `SD`, `TDG`, `TMK`, `UL`, `YRP`; also `FH`)
- `Periodicals` (`RH`, `ST`, `YI`, `BEcho`, `GCB`, `GCDB`, `SW`, `PUR`, `AUCR`, `HR`, `PrT`, `SSW`, `BTS`, etc.)
- `Pamphlets` (`SpTA*`, `SpTB*`, `PH*`, `1Red`–`8Red`)
- `collection == "letters"` — Letters and Manuscripts (`Lt`, `Ms`)
- `Manuscript Releases` (`1MR`–`21MR`, `MR311`, `MR728`, `MR760`, `MR852`, `MR926`, `MR1033`)

### Hard-Excluded EGW Sections (Machine-Rejected)
- **`section == "Miscellaneous Collections"`** — Posthumous unpublished letter/sermon/manuscript collections (`1888`, `1NL`, `2NL`, `1SAT`, `2SAT`, `BCL`, `KC`, `LLM`, `PC`, `PCO`, `SHM`, `SpM`).
- **`section == "Biography"`** — Biographies written by other authors (`1BIO`–`6BIO`, `EGWE`, `LSMS`, `WV`).
- **`collection IN ("bio", "reference", "history")`** — Estate reference material, biographies, and non-EGW histories.

### Hard-Excluded EGW Work Codes (Machine-Rejected)

| Category | Excluded Codes | Reason |
|---|---|---|
| **Condensed Conflict Adaptations** | `EP`, `HF`, `HLv`, `SS`, `TT` | 1982–1984 condensed adaptations of the Conflict of the Ages series; always quote the full original works (`PP`, `PK`, `DA`, `AA`, `GC`) |
| **Abridged Testimony Selections** | `1TT`, `2TT`, `3TT` | Selections from *Testimonies for the Church*; always quote `1T`–`9T` directly |

### Also excluded (owner decisions 2026-12-15; machine-rejected)
- **EGW pamphlets printed after 1915** (`section == "Pamphlets"`, `works.year > 1915`, e.g. `PH144`, 1931): posthumous; quote the original instead. They also count as compilations under §3.
- **Publisher's appendix notes**: paragraphs under an "Appendix" heading in a book first printed by 1915 (e.g. the Notes at the end of `PP`, `GC`, `GC88`, `4SP`). They are not Ellen G. White's text. (Appendixes in posthumous compilations such as `2SM` are her text and are judged as compilations.)

---

## 3. Ellen G. White Priority, Ordering & Duplicates (EGPA Study Bible Layout)

### Priority order
Within any verse or verse range, Ellen G. White quotes are ordered strictly by the 8-book flagship priority hierarchy first, then other published books, then periodicals and pamphlets, then Letters and Manuscripts:

1. **`PP`** — *Patriarchs and Prophets* (1890)
2. **`PK`** — *Prophets and Kings* (1917)
3. **`DA`** — *The Desire of Ages* (1898)
4. **`MB`** — *Thoughts from the Mount of Blessing* (1896)
5. **`COL`** — *Christ's Object Lessons* (1900)
6. **`AA`** — *The Acts of the Apostles* (1911)
7. **`GC`** — *The Great Controversy* (1911)
8. **`SC`** — *Steps to Christ* (1892)
9. **Other Published EGW Books** (e.g., `Ed`, `MH`, `1T`–`9T`, `3SG`, `1SP`, `EW`, `CT`, `GW`, `TM`, `SR`, `1SM`–`3SM`, `1BC`–`7ABC`, and the devotionals)
10. **Published Periodicals & Pamphlets** (`RH`, `ST`, `YI`, `BEcho`, `GCB`, `SW`, `PUR`, etc.)
11. **Letters and Manuscripts** (`Lt`, `Ms`), with **Manuscript Releases** (`MR`)

Within the same priority tier and work, preserve natural page/paragraph order (`PP 44.1` before `PP 44.2`).

### No-duplicate rule (which copy is shown)
Much of Ellen G. White's writing was printed more than once: a periodical article or manuscript later used in a book, or any of these gathered into a compilation. When the same passage (identical or near-identical paragraph text) appears in more than one allowed source, show **one** copy only, chosen in this order:

1. **The original beats a compilation.** A *compilation* is any work in `Devotionals` or `Manuscript Releases`, `1BC`–`7ABC`, and any other book first published after Ellen G. White's death in 1915 (`works.year > 1915`), except `PK`. Examples: `1SM`–`3SM`, `Ev`, `LDE`, `CCh`, `TA`, `Pr`, `Hvn`, `DD`, `CSA`, `SR`, `TM`, `CD`, `AH`. If the passage exists in an original source (a lifetime book, periodical, pamphlet, or Letter/Manuscript), the compilation copy is not shown. So `RH` beats a devotional that reprints it, and `Ms 62, 1890` beats the `1BC` page that quotes it.
2. **Between originals, the higher priority tier wins** (the list above). So `DA` beats the `ST` article it grew from, and a book beats the letter it drew on.
3. **Same tier:** the earliest-dated printing wins.

A compilation copy is shown only when its text is found in no allowed original source. Compilations remain useful as finding aids: when a devotional or `BC` page leads to a passage, trace it to its original (`lookup_reference`, `find_quote`) and quote that.

Record in the chapter's research record (`private\research\<book>\<cc>.md`) any duplicate copies found and which one was kept.

### Owner-approved exceptions
Only the owner may set this rule aside for a single entry, for example when the preferred printing contains an obvious printing error. The entry then carries:

```json
"duplicateException": {
  "instead": ["PH086 33.2", "Lt 31, 1898, par. 25"],
  "reason": "Why the owner chose this copy",
  "approved": "2026-12-11"
}
```

`instead` lists the preferred copies that are deliberately not used. The quote checker accepts the entry only for those exact references and reports an error if the exception is incomplete or no longer needed. Agents never add an exception on their own.

---

## 4. Seventh-day Adventist Pioneers Scope & Selection Rules

### Allowed Pioneer Scope (`collection == "pioneer"`)
- Search `scope="pioneer"` with `include_hidden=false` (default).
- **Strictly respect `E:\02_SHARED\tools\egw-ai-app\preferences.json`** (machine-enforced by `verify_commentary.py`):
  - Exclude `section == "RECENT AUTHORS"` (Froom, Branson, Christian, Damsteegt, Dick, Edwardson, Howell, Read, Spalding, Spicer, M. Campbell).
  - Exclude `section == "BIBLIOGRAPHY"`.
  - Exclude hidden authors and their periodical author codes: **A. G. Daniells (`AGD`)**, **W. W. Prescott (`WWP`)**, and **P. T. Magan (`PTM`)**.
- Also exclude non-commentary administrative/historical reference entries inside `MISCELLANEOUS TITLES` (`MBC`, `APBP`, `MMM`, `SUS`, `FB`).
- **Seventh-day Adventist pioneers only** (owner decision 2026-12-15). No Millerite writers or periodicals (machine-rejected: Miller, Litch, Fitch, H. D. Ward, Hale, Whiting, Snow, Bliss, Storrs; `HST`, `TRMC`, `ADMI`, `JUBST`) and no non-Adventist Sabbath-keepers (e.g. James A. Begg). One exception: O. R. L. Crosier's 1846 sanctuary article (`LOM`), which Ellen G. White recommended in 1847; not its later reprints (owner 2026-12-24).
- **Writers quoted by a pioneer** (owner 2026-12-24): a passage in which a pioneer quotes another writer at length (e.g. Haskell quoting Andrew A. Bonar) may be used when the pioneer adopts it to explain the verse. It is credited to the pioneer, whose own words must show whom they are quoting.
- **Authors who later left the church:** only what they wrote while still in it (owner decisions 2026-12-14/15): A. T. Jones to 1905 (nothing from 1906 on, so no 1908 `MEDM`), J. M. Stephenson 1854 (both machine-checked from the author code in the reference), J. H. Kellogg 1901, L. R. Conradi 1909 (he left in 1932; owner 2026-12-22). D. P. Hall is left out (owner 2026-12-22).
- **Who wrote a periodical piece** (owner decisions 2026-12-22): the library often codes a whole volume under its editor (`JWe`, `UrSe`, `WASe`, `N/A`). An article with a printed signature or byline is credited to the signer (e.g. Joseph Clarke, R. F. Cottrell, M. E. Cornell, E. Lanphear); a General Conference report is credited to the named speaker (e.g. R. A. Underwood, David Paulson). **Unsigned pieces are allowed without an author** (owner 2026-12-24, replacing the rule of 2026-12-22): the entry has `"unsigned": true` and no `author`, and the page names only the periodical. Never credit an unsigned piece to the editor, with two exceptions: *Present Truth* (`PTUK`), whose unsigned pieces stay credited to E. J. Waggoner as its editor unless there is evidence against it; and the *Review* pieces of 1898–1900 that the owner accepts as A. T. Jones's ("Studies in Galatians", "What Israel Missed", and "Thou Shalt Not Eat Any Abominable Thing" of Nov. 29, 1898). Record the attribution in the chapter's research record.
- **Pieces signed by James and Ellen White together:** `RH March 24, 1868, Art. A, par. 7` is quoted under James White (owner 2026-12-24). The checker accepts only the pieces listed there (`JOINT_PIECES`); ask the owner before adding one.
- **Children's columns** (e.g. *Present Truth* "For Little Ones") are allowed when they really expound the verse (owner 2026-12-22).

### Pioneer Research Protocol (Per Chapter / Per Verse)
1. **19th-Century Citation Variants:** Search across common 19th-century citation formats (e.g., `"Gen. 1:1"`, `"Gen 1:1"`, `"Genesis 1:1"`, `"Gen. i. 1"`, `"Genesis i"`).
2. **Distinctive KJV Key-Phrase Searches:** Search memorable KJV phrases from the verse (e.g., `"without form, and void"`, `"Let us make man in our image"`, `"firmament in the midst"`).
3. **Substantive Exposition Filter:** Reject mere proof-text lists, passing mentions, or bare Bible quotations where the pioneer does not actually expound or illuminate the verse.
4. **Deduplicate Reprints:** Pioneers frequently reprinted articles between *Review and Herald*, *Signs of the Times*, and books (e.g., Andrews's *History of the Sabbath*, Uriah Smith's *Daniel and the Revelation*, J. H. Waggoner's *Creation and Redemption*). Select the clearest, best-preserved primary printing and avoid redundant duplicates of the same argument. A clean later edition may be preferred over an earlier printing with misprints (e.g. Uriah Smith's 1897 *Here and Hereafter* over the 1884 *Man's Nature and Destiny*; owner decision 2026-12-14).
5. **Differing readings stay:** when a pioneer reads a verse differently from Ellen G. White or from another pioneer (e.g. following the Revised Version margin, or giving another age for Isaac), keep it in the author's own words, without harmonising (owner 2026-12-22). Printing slips in the sources are kept exactly as printed, with a labelled correction where a reader could be misled (§5, `corrections`).
6. **Ordering:** Order pioneer quotes within a verse chronologically (oldest first) or by thematic/book coherence when a single author expounds a passage across consecutive paragraphs, displaying the author's full name, year, and exact printed reference.
7. **Two articles on one page:** the library numbers paragraphs afresh for each article, so two articles on the same page can share a reference (e.g. two `ARSH 425.3` on July 3, 1900). That is how the edition is numbered, not an error, and it is no reason to leave a passage out. Take the paragraph from the right article (check its `heading`) and give that heading as `sourceTitle`; the quote checker matches the exact text (owner 2026-12-24).

---

## 5. Chapter Commentary JSON Schema

Files live at `data/commentary/<bookSlug>/<two-digit-chapter>.json` (for Psalms 100–150, three digits: `100.json`–`150.json`).

```json
{
  "book": "Genesis",
  "bookSlug": "genesis",
  "chapter": 1,
  "status": "complete",
  "lastVerified": "2026-12-09",
  "entries": [
    {
      "id": "gen-1-1-egw-1",
      "voice": "egw",
      "verseStart": 1,
      "verseEnd": 1,
      "ref": "PP 44.1",
      "workCode": "PP",
      "workTitle": "Patriarchs and Prophets",
      "year": "1890",
      "sourceTitle": "Chapter 2—The Creation",
      "author": "Ellen G. White",
      "paragraphs": [
        {
          "ref": "PP 44.1",
          "text": "Exact verbatim paragraph text from library.db..."
        }
      ]
    }
  ]
}
```

### Field Rules
- `id`: Unique kebab-case identifier within the chapter (`<bookAbbr>-<ch>-<vStart>[-<vEnd>]-<voice>-<n>`).
- `voice`: `"egw"` or `"pioneer"`.
- `verseStart`, `verseEnd`: Valid KJV verse numbers for the chapter (`1 <= verseStart <= verseEnd <= maxVerse`).
- `ref`: Display citation for the whole quote (e.g., `"PP 44.1"`, `"PP 44.1–44.2"`, `"RH February 18, 1890, par. 2"`, `"Lt 3, 1847, par. 1"`, `"1BC 1081.1"`, `"1873 JNA, HSAB 11.1"`).
- `workCode`, `workTitle`, `year`: Metadata from `library.db` (`works` / `paras`).
- `sourceTitle` *(optional)*: Exact `heading` from `library.db` (or the exact article title after the date em-dash for dated periodical headings). Verified automatically.
- `author`: `"Ellen G. White"` for EGW entries; full pioneer author name (e.g., `"John Nevins Andrews"`, `"Uriah Smith"`, `"Ellet J. Waggoner"`, `"James White"`, `"Alonzo T. Jones"`, `"Joseph H. Waggoner"`, `"Stephen N. Haskell"`) for pioneer entries. One form per person everywhere: `John N. Loughborough`, `Joseph H. Waggoner`, `Roswell F. Cottrell`, `Ellet J. Waggoner` (owner 2026-12-24).
- `unsigned` *(optional)*: `true` on an unsigned periodical piece, instead of `author` (§4).
- `year`: from `works.year`. For Ellen G. White's periodical articles that is the year the paper began (e.g. `"1874"` for *The Signs of the Times*), not the year of the article, which is in `ref` (owner 2026-12-24). For Letters and Manuscripts, the four-digit year. Empty (`""`) if the library gives none.
- `paragraphs`: Non-empty array of `{ "ref": "<exact library.db paras.ref>", "text": "<exact verbatim text>" }`.
  - Default verification mode is **exact full-paragraph equality** (`text == db_row["text"]`).
  - Optional `"excerpt": true` is allowed only for unusually long single-paragraph 19th-century articles and still requires **exact contiguous verbatim substring match** (`text in db_row["text"]`) with zero altered spelling or punctuation.
  - Optional `"corrections": [{ "printed": "Acts iii. 19, 20", "read": "Acts vii. 19, 20" }]` marks a misprint in the original (owner 2026-12-24). `text` stays exactly as printed; the site shows *Acts iii. 19, 20 [should read Acts vii. 19, 20]*, with our note set apart from the quotation. `printed` must stand exactly once in `text`. Use it for wrong references and wrong words that could mislead, not for old spelling, punctuation or a harmless letter slip, and never for a statement you disagree with. If the original page is right and only the library copy is wrong, the library copy is repaired instead.

---

## 6. Automated Pre-Build Verification (`scripts/verify_commentary.py`)

Before any build or commit, run:
```powershell
python scripts/verify_commentary.py
```

The verifier connects read-only to `E:\02_SHARED\tools\egw-ai-app\data\library.db` and `E:\02_SHARED\tools\egw-ai-app\preferences.json` and **fails with a non-zero exit code** if:
1. Any paragraph `ref` does not exist in `library.db`.
2. Any paragraph `text` does not match the database **100% verbatim** (original spelling and punctuation).
3. Any `sourceTitle` does not match the database's `heading` for that paragraph.
4. Any EGW entry comes from a Miscellaneous Collection, a Biography, a `bio`/`reference`/`history` collection, or a condensed Conflict/TT edition (`EP`, `HF`, `HLv`, `SS`, `TT`, `1TT`–`3TT`).
5. Any Pioneer entry comes from a hidden work or hidden author (`preferences.json`: Recent Authors, Bibliography, Daniells/`AGD`, Prescott/`WWP`, Magan/`PTM`) or non-commentary administrative list.
6. Any EGW entries sharing the same `(verseStart, verseEnd)` violate the priority ordering (`PP`, `PK`, `DA`, `MB`, `COL`, `AA`, `GC`, `SC`, then other published books, then periodicals/pamphlets, then Letters and Manuscripts and Manuscript Releases).
7. Any verse number is out of range for the KJV chapter, or duplicate entry IDs exist.
8. **Duplicates:** the same paragraph is used twice in a chapter, or a quoted EGW paragraph's text (compared after normalising case, whitespace and punctuation) also exists in another allowed source that the no-duplicate rule in §3 prefers. The error names the preferred reference to use instead. An owner-approved `duplicateException` (§3) covers only the references it names.
9. Any EGW entry comes from a pamphlet printed after 1915, or from a publisher's appendix note (§2).
10. Any Pioneer entry comes from a Millerite writer or periodical, or is dated after the last year allowed for its author (A. T. Jones 1905, J. M. Stephenson 1854, O. R. L. Crosier 1846; §4).
11. An entry has neither an `author` nor `"unsigned": true`, has both, or marks something other than a periodical piece as unsigned.
12. A `corrections` note is incomplete, or its `printed` words do not stand exactly once in the paragraph.
