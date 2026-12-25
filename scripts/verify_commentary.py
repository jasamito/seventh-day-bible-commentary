"""Verbatim and source-policy check for Seventh Day Bible Commentary (RESEARCH_SPEC.md).

LOCAL ONLY: needs the read-only egw-library database, which never goes to GitHub or
Cloudflare. Run with `npm run verify:quotes` (or `python scripts/verify_commentary.py`).

By default it checks every chapter file in BOTH
  website/data/commentary/            (ready for review or published)
  ../private/drafts/commentary/       (drafts, outside git)
Pass file or folder paths to check only those.

It fails (exit 1) if ANY check fails:
  1. Every quoted paragraph exists in library.db and matches it 100% verbatim
     (or, with "excerpt": true, as an exact contiguous substring).
  2. Every optional sourceTitle matches the database heading.
  3. No EGW quote from Miscellaneous Collections, Biography, a bio/reference/history
     collection, or a condensed edition (EP, HF, HLv, SS, TT, 1TT-3TT).
     (1BC-7ABC, Devotionals, Letters and Manuscripts and Manuscript Releases are allowed.)
  3a. No EGW pamphlet printed after her death (works.year > 1915, e.g. PH144, 1931), and
     no publisher's appendix note (a heading segment "Appendix" in a book first printed
     by 1915, e.g. the Notes at the end of PP, GC, GC88, 4SP). Owner decision 2026-12-15.
  4. No pioneer quote from hidden works or authors in preferences.json, or from the
     non-commentary administrative lists.
  4a. Pioneers are Seventh-day Adventist pioneers (owner decisions 2026-12-15): no
     Millerite writers or periodicals, and from authors who later left the church only
     what they wrote while still in it (A. T. Jones to 1905, J. M. Stephenson to 1854).
     O. R. L. Crosier only his 1846 sanctuary article (owner decision 2026-12-24).
  4b. Every pioneer entry has an author, or is marked "unsigned": true and comes from a
     periodical (owner decision 2026-12-24). Never both.
  5. EGW entries on the same verse/range follow the priority order: PP, PK, DA, MB,
     COL, AA, GC, SC, then other books, then periodicals and pamphlets, then Letters
     and Manuscripts with Manuscript Releases.
  6. Verse numbers are valid for the KJV chapter, entry IDs are unique.
  7. No duplicates: the same paragraph is used only once per chapter, and no EGW quote
     is a copy of a passage that the no-duplicate rule (RESEARCH_SPEC.md section 3)
     says must be quoted from another source instead.
  8. A paragraph's "corrections" (our notes on misprints, shown in square brackets) name
     words that stand exactly once in the quoted text. The quote itself stays verbatim.
"""
from __future__ import annotations

import json
import re
import sqlite3
import sys
from difflib import SequenceMatcher
from pathlib import Path

EGW_APP_ROOT = Path(r"E:\02_SHARED\tools\egw-ai-app")
DB_PATH = EGW_APP_ROOT / "data" / "library.db"
PREFS_PATH = EGW_APP_ROOT / "preferences.json"
WEBSITE_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DIRS = [
    WEBSITE_ROOT / "data" / "commentary",
    WEBSITE_ROOT.parent / "private" / "drafts" / "commentary",
]

# ---------- Policy (RESEARCH_SPEC.md section 2) ----------
EXCLUDED_ADAPTATION_CODES = {"EP", "HF", "HLv", "SS", "TT", "1TT", "2TT", "3TT"}
ALLOWED_EGW_SECTIONS = {"Books", "Periodicals", "Pamphlets", "Devotionals", "Manuscript Releases"}
ALLOWED_EGW_COLLECTIONS = {"egw", "letters"}
EXCLUDED_PIONEER_MISC_CODES = {"MBC", "APBP", "MMM", "SUS", "FB"}
BC_CODES = {"1BC", "2BC", "3BC", "4BC", "5BC", "6BC", "7BC", "7ABC"}
EGW_DEATH_YEAR = 1915

# ---------- Pioneer authors (RESEARCH_SPEC.md section 4; owner decisions 2026-12-15) ----------
# Millerite writers (works.author) and Millerite periodicals (work code): not SDA pioneers.
MILLERITE_AUTHORS = {
    "Miller, William", "Litch, Josiah", "Fitch, Charles", "Ward, Henry Dana", "Hale, Apollos",
    "Whiting, Nathaniel N.", "Snow, Samuel Sheffield", "Bliss, Sylvester", "Storrs, George",
}
MILLERITE_PERIODICAL_CODES = {"HST", "TRMC", "ADMI", "JUBST"}
# Last year quoted, by author code as printed in the reference: A. T. Jones and J. M. Stephenson
# later left the church; O. R. L. Crosier is allowed only for his 1846 sanctuary article.
LAST_YEAR_ALLOWED = {"ATJ": 1905, "JMS": 1854, "ORLC": 1846}
# Pieces signed by James and Ellen White together that the owner placed under James White (2026-12-24).
JOINT_PIECES = {"RH March 24, 1868, Art. A, par. 7": "James White"}
REF_AUTHOR_YEAR_RE = re.compile(r"^(?:[A-Z][a-z]+ \d{1,2}, )?(\d{4}) ([A-Za-z]+), ")

# A periodical reference starts with its date ("January 28, 1889 EJW, SITI 58.1"); a book's starts with the year.
PERIODICAL_REF_RE = re.compile(r"^[A-Z][a-z]+ (?:\d{1,2}, )?\d{4} ")

# ---------- Priority (RESEARCH_SPEC.md section 3) ----------
EGW_FLAGSHIP_ORDER = ["PP", "PK", "DA", "MB", "COL", "AA", "GC", "SC"]
EGW_FLAGSHIP_RANK = {code: idx for idx, code in enumerate(EGW_FLAGSHIP_ORDER)}
TIER_OTHER_BOOKS = 100
TIER_PERIODICALS = 200
TIER_LETTERS = 300
TIER_LABEL = {TIER_OTHER_BOOKS: "other published books", TIER_PERIODICALS: "periodicals/pamphlets", TIER_LETTERS: "Letters and Manuscripts / Manuscript Releases"}

# Duplicate detection
PHRASE_WORDS = 10        # length of the probe phrase sent to the full-text index
MIN_COVERAGE = 0.80      # share of the quoted text that must appear in the other copy
DIGIT_RE = re.compile(r"\d")


def egw_tier(collection: str, section: str, code: str) -> int:
    if code in EGW_FLAGSHIP_RANK:
        return EGW_FLAGSHIP_RANK[code]
    if collection == "letters" or section == "Manuscript Releases":
        return TIER_LETTERS
    if section in ("Books", "Devotionals"):
        return TIER_OTHER_BOOKS
    if section in ("Periodicals", "Pamphlets"):
        return TIER_PERIODICALS
    return 999


def first_year(value: str | None) -> int:
    m = re.search(r"(1[89]\d\d|20\d\d)", value or "")
    return int(m.group(1)) if m else 9999


def is_compilation(collection: str, section: str, code: str, work_year: str | None) -> bool:
    if collection == "letters":
        return False
    if section in ("Devotionals", "Manuscript Releases") or code in BC_CODES:
        return True
    if section == "Pamphlets":
        return first_year(work_year) > EGW_DEATH_YEAR
    return section == "Books" and code != "PK" and first_year(work_year) > EGW_DEATH_YEAR


def is_publisher_appendix(row: sqlite3.Row) -> bool:
    """A publisher's appendix note in a lifetime book (not Ellen G. White's text)."""
    parts = [p.strip() for p in re.split(r"\s*[›>]\s*", row["heading"] or "")]
    return (row["section"] == "Books" and first_year(row["work_year"]) <= EGW_DEATH_YEAR
            and any(p.lower().startswith("appendix") for p in parts))


def precedence(row: sqlite3.Row) -> tuple:
    """Lower sorts first = the copy the no-duplicate rule keeps."""
    col, sec, code = row["collection"], row["section"] or "", row["work_code"] or row["code"] or ""
    date = row["date"] or row["work_year"] or ""
    return (
        1 if is_compilation(col, sec, code, row["work_year"]) else 0,
        egw_tier(col, sec, code),
        str(date)[:10] if re.match(r"\d{4}", str(date)) else "9999",
    )


def normalise(text: str) -> str:
    text = re.sub(r"\[\^\d+\]\d*", " ", text or "")       # Folio footnote markers
    text = re.sub(r"\{[^}]*\}", " ", text)                  # bracketed page refs
    text = re.sub(r"[^\w\s]", " ", text.lower())
    return re.sub(r"\s+", " ", text).strip()


def load_hidden_prefs(conn: sqlite3.Connection) -> tuple[set[int], set[str]]:
    """Mirror egw-ai-app's preferences.json hidden rules."""
    if not PREFS_PATH.exists():
        raise SystemExit(f"ERROR: preferences.json not found at {PREFS_PATH}")
    prefs = json.loads(PREFS_PATH.read_text(encoding="utf-8"))
    hidden_work_ids: set[int] = set()
    hidden_author_codes: set[str] = set()
    works = conn.execute("SELECT id, collection, section, category, code, author, title FROM works").fetchall()
    for rule in prefs.get("hidden", []):
        if "author_code" in rule and len([k for k in rule if not k.startswith("_")]) == 1:
            hidden_author_codes.add(rule["author_code"])
            continue
        for w in works:
            if any(field in rule and (w[field] or "") != rule[field] for field in ("collection", "code")):
                continue
            if any(field in rule and rule[field].lower() not in (w[field] or "").lower() for field in ("section", "category", "author", "title")):
                continue
            hidden_work_ids.add(w["id"])
    return hidden_work_ids, hidden_author_codes


def correction_errors(para: dict) -> list[str]:
    """Check a paragraph's optional "corrections": [{"printed": "...", "read": "..."}]."""
    items = para.get("corrections")
    if items is None:
        return []
    if not isinstance(items, list) or not items:
        return ["'corrections' must be a non-empty list"]
    problems = []
    for item in items:
        printed, read = (item.get("printed"), item.get("read")) if isinstance(item, dict) else (None, None)
        if not all(isinstance(v, str) and v.strip() == v and v for v in (printed, read)) or printed == read:
            problems.append("each correction needs two different texts, 'printed' and 'read'")
        elif re.search(r"[\[\]]", read):
            problems.append(f"correction {read!r}: leave out the square brackets, the site adds them")
        elif para["text"].count(printed) != 1:
            problems.append(f"correction: {printed!r} must stand exactly once in the quoted text (found {para['text'].count(printed)})")
    return problems


def heading_matches(source_title: str, db_heading: str | None) -> bool:
    if not db_heading:
        return False
    if source_title == db_heading:
        return True
    for part in (p.strip() for p in re.split(r"\s*[›>]\s*", db_heading) if p.strip()):
        if source_title == part:
            return True
        if "—" in part and source_title == part.split("—", 1)[1].strip():
            return True
        m = re.match(r'^"([^"]+)"', part)
        if m and source_title == m.group(1):
            return True
    return False


def get_chapter_max_verse(conn: sqlite3.Connection, book: str, chapter: int) -> int:
    row = conn.execute(
        """SELECT MAX(p.pnum) AS max_v FROM paras p JOIN works w ON w.id = p.work_id
           WHERE w.collection = 'bible' AND (w.title = ? OR w.code = ?) AND p.page_n = ? AND p.kind = 'p'""",
        (book, book, chapter),
    ).fetchone()
    return int(row["max_v"]) if row and row["max_v"] is not None else 0


ROW_SQL = """
    SELECT p.id, p.ref, p.code, p.text, p.heading, p.author AS para_author, p.date,
           w.id AS work_id, w.collection, w.section, w.category, w.code AS work_code,
           w.title AS work_title, w.author AS work_author, w.year AS work_year
    FROM paras p JOIN works w ON w.id = p.work_id
"""


def lookup_para_rows(conn: sqlite3.Connection, ref: str, work_code: str | None) -> list[sqlite3.Row]:
    rows = conn.execute(ROW_SQL + " WHERE p.ref = ? AND p.kind IN ('p', 'q')", (ref,)).fetchall()
    if work_code and len(rows) > 1:
        narrowed = [r for r in rows if r["work_code"] == work_code or r["code"] == work_code]
        if narrowed:
            return narrowed
    return rows


def allowed_egw_row(row: sqlite3.Row) -> bool:
    code = row["work_code"] or row["code"] or ""
    if row["collection"] == "letters":
        return True
    return row["collection"] == "egw" and (row["section"] or "") in ALLOWED_EGW_SECTIONS and code not in EXCLUDED_ADAPTATION_CODES


def coverage(quoted_norm: str, other_norm: str) -> float:
    """Share of the quoted text that also appears (in order) in the other paragraph."""
    if not quoted_norm:
        return 0.0
    sm = SequenceMatcher(None, quoted_norm, other_norm, autojunk=False)
    return sum(b.size for b in sm.get_matching_blocks()) / len(quoted_norm)


def find_preferred_copies(conn: sqlite3.Connection, row: sqlite3.Row, quoted_text: str) -> list[sqlite3.Row]:
    """Other allowed EGW copies of this passage that the no-duplicate rule prefers."""
    norm = normalise(quoted_text)
    words = [w for w in norm.split() if not DIGIT_RE.search(w)]
    if len(words) < 6:
        return []  # too short to compare reliably
    mid = max(0, len(words) // 2 - PHRASE_WORDS // 2)
    probes = {" ".join(words[:PHRASE_WORDS]), " ".join(words[mid:mid + PHRASE_WORDS]), " ".join(words[-PHRASE_WORDS:])}
    candidate_ids: set[int] = set()
    for probe in probes:
        query = '"' + probe.replace('"', "") + '"'
        for (pid,) in conn.execute("SELECT rowid FROM paras_fts WHERE paras_fts MATCH ? LIMIT 200", (query,)):
            candidate_ids.add(pid)
    candidate_ids.discard(row["id"])
    if not candidate_ids:
        return []
    marks = ",".join("?" * len(candidate_ids))
    candidates = conn.execute(ROW_SQL + f" WHERE p.id IN ({marks}) AND p.kind IN ('p','q')", list(candidate_ids)).fetchall()
    mine = precedence(row)
    my_code = row["work_code"] or row["code"]
    preferred = []
    for c in candidates:
        if c["collection"] not in ALLOWED_EGW_COLLECTIONS or not allowed_egw_row(c):
            continue
        if (c["work_code"] or c["code"]) == my_code:
            continue
        if precedence(c) >= mine:
            continue
        if coverage(norm, normalise(c["text"])) >= MIN_COVERAGE:
            preferred.append(c)
    return sorted(preferred, key=precedence)


def verify_file(path: Path, conn: sqlite3.Connection, hidden_work_ids: set[int], hidden_author_codes: set[str], check_duplicates: bool) -> tuple[list[str], int, int]:
    errors: list[str] = []
    try:
        rel = path.relative_to(WEBSITE_ROOT.parent).as_posix()
    except ValueError:
        rel = path.as_posix()
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        return [f"{rel}: invalid JSON: {exc}"], 0, 0

    book, chapter, entries = data.get("book"), data.get("chapter"), data.get("entries", [])
    if not book or not isinstance(chapter, int):
        return [f"{rel}: missing valid 'book' or integer 'chapter'"], 0, 0
    max_verse = get_chapter_max_verse(conn, book, chapter)
    if max_verse == 0:
        return [f"{rel}: KJV chapter not found in library.db for {book} {chapter}"], 0, 0

    seen_ids: set[str] = set()
    seen_paras: dict[int, str] = {}
    egw_last_rank: dict[tuple[int, int], tuple[int, str]] = {}
    para_count = 0

    for idx, entry in enumerate(entries, start=1):
        eid = entry.get("id") or f"entry#{idx}"
        prefix = f"{rel} [{eid}]"
        if not entry.get("id"):
            errors.append(f"{prefix}: missing 'id'")
        elif eid in seen_ids:
            errors.append(f"{prefix}: duplicate entry id '{eid}'")
        else:
            seen_ids.add(eid)

        voice = entry.get("voice")
        if voice not in ("egw", "pioneer"):
            errors.append(f"{prefix}: invalid voice '{voice}' (must be 'egw' or 'pioneer')")
            continue
        v_start, v_end = entry.get("verseStart"), entry.get("verseEnd")
        if not isinstance(v_start, int) or not isinstance(v_end, int) or v_start < 1 or v_end < v_start or v_end > max_verse:
            errors.append(f"{prefix}: invalid verse range {v_start}-{v_end} (chapter has verses 1-{max_verse})")
        author, unsigned = str(entry.get("author") or "").strip(), entry.get("unsigned", False)
        if unsigned is not False and (unsigned is not True or voice != "pioneer"):
            errors.append(f"{prefix}: 'unsigned' must be true, and only on a pioneer entry")
        elif unsigned and author:
            errors.append(f"{prefix}: 'unsigned' entry also has an author ({author!r}); keep one")
        elif not unsigned and not author:
            errors.append(f"{prefix}: missing 'author' (an unsigned periodical piece needs \"unsigned\": true)")
        paragraphs = entry.get("paragraphs")
        if not isinstance(paragraphs, list) or not paragraphs:
            errors.append(f"{prefix}: 'paragraphs' must be a non-empty list")
            continue

        entry_work_code = entry.get("workCode")
        source_title = entry.get("sourceTitle")
        first_row = None
        # Owner-approved exception to the no-duplicate rule (RESEARCH_SPEC.md section 3):
        # {"instead": "<ref>" or ["<ref>", ...], "reason": "...", "approved": "YYYY-MM-DD"}
        # "instead" lists the preferred copies the owner chose not to use.
        exception = entry.get("duplicateException")
        excepted_refs: set[str] = set()
        if exception is not None:
            instead = exception.get("instead") if isinstance(exception, dict) else None
            refs = [instead] if isinstance(instead, str) else instead if isinstance(instead, list) else []
            if not refs or not all(isinstance(r, str) and r.strip() for r in refs) or not all(str(exception.get(k) or "").strip() for k in ("reason", "approved")):
                errors.append(f"{prefix}: 'duplicateException' needs 'instead' (a reference or list), 'reason' and 'approved' (owner approval date)")
            else:
                excepted_refs.update(r.strip() for r in refs)
        exception_used = False

        for p_idx, para in enumerate(paragraphs, start=1):
            p_ref, p_text = para.get("ref"), para.get("text")
            is_excerpt = bool(para.get("excerpt", False))
            p_prefix = f"{prefix} para#{p_idx} ({p_ref})"
            if not p_ref or not isinstance(p_text, str) or not p_text.strip():
                errors.append(f"{p_prefix}: missing 'ref' or 'text'")
                continue
            errors.extend(f"{p_prefix}: {msg}" for msg in correction_errors(para))
            rows = lookup_para_rows(conn, p_ref, entry_work_code)
            if not rows:
                errors.append(f"{p_prefix}: reference not found in library.db")
                continue
            matched = next((r for r in rows if (p_text in r["text"] if is_excerpt else p_text == r["text"])), None)
            if matched is None:
                errors.append(
                    f"{p_prefix}: TEXT DOES NOT MATCH library.db VERBATIM.\n"
                    f"  Expected ({'substring of' if is_excerpt else 'exact'}):\n    {rows[0]['text'][:240]!r}\n"
                    f"  Got:\n    {p_text[:240]!r}"
                )
                continue
            para_count += 1
            first_row = first_row or matched

            # Same paragraph twice in one chapter
            if matched["id"] in seen_paras:
                errors.append(f"{p_prefix}: DUPLICATE: this paragraph is already used in [{seen_paras[matched['id']]}]. Use a verse range instead.")
            else:
                seen_paras[matched["id"]] = eid

            col, sec = matched["collection"], matched["section"] or ""
            wcode = matched["work_code"] or matched["code"] or ""
            if voice == "egw":
                if col not in ALLOWED_EGW_COLLECTIONS:
                    errors.append(f"{p_prefix}: EGW entry points to collection '{col}' (allowed: egw, letters)")
                elif col == "egw" and sec not in ALLOWED_EGW_SECTIONS:
                    errors.append(f"{p_prefix}: EGW section '{sec}' is excluded (allowed: {sorted(ALLOWED_EGW_SECTIONS)} and Letters and Manuscripts)")
                if wcode in EXCLUDED_ADAPTATION_CODES or matched["code"] in EXCLUDED_ADAPTATION_CODES:
                    errors.append(f"{p_prefix}: EGW work code '{wcode}' is excluded (condensed edition)")
                if col == "egw" and sec == "Pamphlets" and first_year(matched["work_year"]) > EGW_DEATH_YEAR:
                    errors.append(f"{p_prefix}: EGW pamphlet '{wcode}' was printed in {matched['work_year']}, after 1915; quote the original instead")
                if col == "egw" and is_publisher_appendix(matched):
                    errors.append(f"{p_prefix}: publisher's appendix note ({matched['heading']!r}), not Ellen G. White's text")
                if check_duplicates and allowed_egw_row(matched):
                    preferred = find_preferred_copies(conn, matched, p_text)
                    if any(b["ref"] in excepted_refs for b in preferred):
                        exception_used = True
                        preferred = [b for b in preferred if b["ref"] not in excepted_refs]
                    for better in preferred[:1]:
                        b, m = precedence(better), precedence(matched)
                        why = "original source over a compilation" if b[0] < m[0] else "higher priority tier" if b[1] < m[1] else "earlier printing in the same tier"
                        errors.append(f"{p_prefix}: DUPLICATE: the same passage is in {better['ref']} ({better['work_title']}), which the no-duplicate rule prefers ({why}). Quote {better['ref']} instead.")
            else:
                if col != "pioneer" and (p_ref not in JOINT_PIECES or JOINT_PIECES[p_ref] != entry.get("author")):
                    errors.append(f"{p_prefix}: Pioneer entry points to non-pioneer collection '{col}'")
                if matched["work_id"] in hidden_work_ids:
                    errors.append(f"{p_prefix}: Pioneer work '{matched['work_title']}' ({wcode}, section={sec}) is HIDDEN in preferences.json")
                if (matched["para_author"] or "") in hidden_author_codes:
                    errors.append(f"{p_prefix}: Pioneer paragraph author '{matched['para_author']}' is HIDDEN in preferences.json")
                heading_lower = (matched["heading"] or "").lower()
                for hidden_name in ("prescott", "daniells", "magan", "froom"):
                    if hidden_name in heading_lower:
                        errors.append(f"{p_prefix}: Pioneer heading references hidden author '{hidden_name}': {matched['heading']!r}")
                if wcode in EXCLUDED_PIONEER_MISC_CODES:
                    errors.append(f"{p_prefix}: Pioneer code '{wcode}' is excluded non-commentary material")
                if (matched["work_author"] or "") in MILLERITE_AUTHORS or wcode in MILLERITE_PERIODICAL_CODES:
                    errors.append(f"{p_prefix}: Millerite source ('{matched['work_author'] or wcode}'); pioneers are Seventh-day Adventist pioneers only")
                m_ay = REF_AUTHOR_YEAR_RE.match(matched["ref"] or "")
                if m_ay and m_ay.group(2) in LAST_YEAR_ALLOWED and int(m_ay.group(1)) > LAST_YEAR_ALLOWED[m_ay.group(2)]:
                    errors.append(f"{p_prefix}: written in {m_ay.group(1)}; {m_ay.group(2)} may be quoted only to {LAST_YEAR_ALLOWED[m_ay.group(2)]}")
                if unsigned and not PERIODICAL_REF_RE.match(matched["ref"] or ""):
                    errors.append(f"{p_prefix}: 'unsigned' is only for periodical pieces")

            if p_idx == 1 and source_title is not None and not heading_matches(source_title, matched["heading"]):
                errors.append(f"{p_prefix}: sourceTitle {source_title!r} does not match library.db heading {matched['heading']!r}")

        if excepted_refs and check_duplicates and not exception_used:
            errors.append(f"{prefix}: 'duplicateException' names {sorted(excepted_refs)}, but no such duplicate was found; remove the exception")

        if voice == "egw" and first_row is not None and isinstance(v_start, int) and isinstance(v_end, int):
            rank = egw_tier(first_row["collection"], first_row["section"] or "", first_row["work_code"] or first_row["code"] or "")
            key = (v_start, v_end)
            if key in egw_last_rank and rank < egw_last_rank[key][0]:
                prev_rank, prev_ref = egw_last_rank[key]
                errors.append(
                    f"{prefix}: EGW priority order violated on verse {v_start}" + (f"-{v_end}" if v_end != v_start else "")
                    + f": '{entry.get('ref')}' ({TIER_LABEL.get(rank, rank)}) appears after '{prev_ref}' ({TIER_LABEL.get(prev_rank, prev_rank)})"
                )
            egw_last_rank[key] = (rank, str(entry.get("ref")))

    return errors, len(entries), para_count


def main(argv: list[str]) -> int:
    if not DB_PATH.exists():
        print(f"ERROR: library.db not found at {DB_PATH}. This check runs only on the owner's PC.", file=sys.stderr)
        return 2
    check_duplicates = "--no-duplicates" not in argv
    targets = [Path(a) for a in argv if not a.startswith("--")] or DEFAULT_DIRS
    files: list[Path] = []
    for t in targets:
        if t.is_file():
            files.append(t.resolve())
        elif t.is_dir():
            files.extend(sorted(p.resolve() for p in t.rglob("*.json")))
    if not files:
        print("No chapter files found (checked: " + ", ".join(str(t) for t in targets) + ").")
        return 0

    conn = sqlite3.connect(f"file:{DB_PATH.as_posix()}?mode=ro", uri=True)
    conn.execute("PRAGMA mmap_size = 4000000000")  # read the 1.3 GB library through memory: phrase searches run about 7 times faster
    conn.row_factory = sqlite3.Row
    hidden_work_ids, hidden_author_codes = load_hidden_prefs(conn)

    all_errors: list[str] = []
    total_entries = total_paras = 0
    for path in files:
        errs, n_entries, n_paras = verify_file(path, conn, hidden_work_ids, hidden_author_codes, check_duplicates)
        all_errors.extend(errs)
        total_entries += n_entries
        total_paras += n_paras

    if all_errors:
        print(f"VERIFICATION FAILED: {len(all_errors)} error(s) across {len(files)} file(s):", file=sys.stderr)
        for e in all_errors:
            print(f"  - {e}", file=sys.stderr)
        return 1
    print(
        f"VERIFICATION PASSED: {len(files)} chapter file(s), {total_entries} entries, "
        f"{total_paras} paragraphs verified 100% verbatim against library.db"
        + ("; no duplicates." if check_duplicates else " (duplicate check skipped).")
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
