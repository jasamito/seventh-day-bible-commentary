"""Read-only export of the complete KJV Bible (66 books, 1,189 chapters, 31,102 verses)
from the local egw-library SQLite database into data/books.json and data/bible/.

Never modifies library.db.
"""
from __future__ import annotations

import json
import re
import sqlite3
from pathlib import Path

DB_PATH = Path(r"E:\02_SHARED\tools\egw-ai-app\data\library.db")
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data"
BIBLE_DIR = DATA_DIR / "bible"

OT_COUNT = 39

ABBREVS: dict[str, list[str]] = {
    "Genesis": ["Gen", "Ge", "Gn"],
    "Exodus": ["Exod", "Ex", "Exo"],
    "Leviticus": ["Lev", "Le", "Lv"],
    "Numbers": ["Num", "Nu", "Nm"],
    "Deuteronomy": ["Deut", "Dt", "Deu"],
    "Joshua": ["Josh", "Jos"],
    "Judges": ["Judg", "Jdg"],
    "Ruth": ["Ruth", "Ru"],
    "1 Samuel": ["1 Sam", "1Sam", "1 Sa"],
    "2 Samuel": ["2 Sam", "2Sam", "2 Sa"],
    "1 Kings": ["1 Kgs", "1Kgs", "1 Ki"],
    "2 Kings": ["2 Kgs", "2Kgs", "2 Ki"],
    "1 Chronicles": ["1 Chron", "1Chr", "1 Ch"],
    "2 Chronicles": ["2 Chron", "2Chr", "2 Ch"],
    "Ezra": ["Ezra", "Ezr"],
    "Nehemiah": ["Neh", "Ne"],
    "Esther": ["Esth", "Est"],
    "Job": ["Job", "Jb"],
    "Psalms": ["Ps", "Psa", "Psalm"],
    "Proverbs": ["Prov", "Pr", "Pro"],
    "Ecclesiastes": ["Eccl", "Ecc", "Eccles"],
    "Song of Solomon": ["Song", "Cant", "SoS"],
    "Isaiah": ["Isa", "Is"],
    "Jeremiah": ["Jer", "Je"],
    "Lamentations": ["Lam", "La"],
    "Ezekiel": ["Ezek", "Eze"],
    "Daniel": ["Dan", "Dn"],
    "Hosea": ["Hos", "Ho"],
    "Joel": ["Joel", "Jl"],
    "Amos": ["Amos", "Am"],
    "Obadiah": ["Obad", "Ob"],
    "Jonah": ["Jonah", "Jon"],
    "Micah": ["Mic", "Mi"],
    "Nahum": ["Nah", "Na"],
    "Habakkuk": ["Hab", "Hb"],
    "Zephaniah": ["Zeph", "Zep"],
    "Haggai": ["Hag", "Hg"],
    "Zechariah": ["Zech", "Zec"],
    "Malachi": ["Mal", "Ml"],
    "Matthew": ["Matt", "Mt", "Mat"],
    "Mark": ["Mark", "Mk", "Mr"],
    "Luke": ["Luke", "Lk", "Lu"],
    "John": ["John", "Jn", "Joh"],
    "Acts": ["Acts", "Ac"],
    "Romans": ["Rom", "Ro", "Rm"],
    "1 Corinthians": ["1 Cor", "1Cor", "1 Co"],
    "2 Corinthians": ["2 Cor", "2Cor", "2 Co"],
    "Galatians": ["Gal", "Ga"],
    "Ephesians": ["Eph", "Ephes"],
    "Philippians": ["Phil", "Php"],
    "Colossians": ["Col"],
    "1 Thessalonians": ["1 Thess", "1Thess", "1 Th"],
    "2 Thessalonians": ["2 Thess", "2Thess", "2 Th"],
    "1 Timothy": ["1 Tim", "1Tim", "1 Ti"],
    "2 Timothy": ["2 Tim", "2Tim", "2 Ti"],
    "Titus": ["Titus", "Tit"],
    "Philemon": ["Philem", "Phm"],
    "Hebrews": ["Heb"],
    "James": ["Jas", "Jam"],
    "1 Peter": ["1 Pet", "1Pet", "1 Pe"],
    "2 Peter": ["2 Pet", "2Pet", "2 Pe"],
    "1 John": ["1 John", "1Jn", "1 Jo"],
    "2 John": ["2 John", "2Jn", "2 Jo"],
    "3 John": ["3 John", "3Jn", "3 Jo"],
    "Jude": ["Jude", "Jd"],
    "Revelation": ["Rev", "Re"],
}


def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def main() -> None:
    if not DB_PATH.exists():
        raise SystemExit(f"Database not found: {DB_PATH}")

    conn = sqlite3.connect(f"file:{DB_PATH.as_posix()}?mode=ro", uri=True)
    conn.row_factory = sqlite3.Row

    BIBLE_DIR.mkdir(parents=True, exist_ok=True)

    works = conn.execute(
        "SELECT id, seq, code, title FROM works WHERE collection='bible' ORDER BY seq"
    ).fetchall()

    if len(works) != 66:
        raise SystemExit(f"Expected 66 Bible books, found {len(works)}")

    books_meta = []
    total_chapters = 0
    total_verses = 0

    for idx, w in enumerate(works, start=1):
        name = w["title"] or w["code"]
        slug = slugify(name)
        testament = "OT" if idx <= OT_COUNT else "NT"

        rows = conn.execute(
            """
            SELECT page_n AS chapter, pnum AS verse, text
            FROM paras
            WHERE work_id = ? AND kind = 'p'
            ORDER BY page_n, pnum
            """,
            (w["id"],),
        ).fetchall()

        chapters: dict[str, list[dict[str, object]]] = {}
        for r in rows:
            ch = str(r["chapter"])
            chapters.setdefault(ch, []).append({"v": int(r["verse"]), "t": r["text"]})

        chapter_count = len(chapters)
        verse_count = len(rows)
        total_chapters += chapter_count
        total_verses += verse_count

        books_meta.append(
            {
                "num": idx,
                "name": name,
                "slug": slug,
                "short": ABBREVS.get(name, [name[:3]])[0],
                "aliases": [name.lower(), slug] + [a.lower() for a in ABBREVS.get(name, [])],
                "testament": testament,
                "chapters": chapter_count,
                "verses": verse_count,
            }
        )

        book_payload = {
            "num": idx,
            "name": name,
            "slug": slug,
            "testament": testament,
            "chapters": chapters,
        }
        out_file = BIBLE_DIR / f"{slug}.json"
        out_file.write_text(json.dumps(book_payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    (DATA_DIR / "books.json").write_text(
        json.dumps(books_meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"Exported {len(books_meta)} books, {total_chapters} chapters, {total_verses} KJV verses -> {BIBLE_DIR}")


if __name__ == "__main__":
    main()
