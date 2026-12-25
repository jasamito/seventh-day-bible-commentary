// Builds every page's data from the JSON files in data/:
//   data/books.json, data/bible/<book>.json   the KJV (public domain, exported from the local library)
//   data/commentary/<book>/<cc>.json          published commentary chapters
//   data/_drafts/commentary/<book>/<cc>.json  drafts: a gitignored copy of ../private/drafts,
//                                              read ONLY by the local dev server (SDBC_PREVIEW=drafts)
// Problems in a commentary file stop the build with a clear list (validateChapter).

import fs from "node:fs";
import path from "node:path";

const IS_PRODUCTION = process.env.SDBC_PREVIEW !== "drafts";
const DATA = path.resolve("data");
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

// Ellen G. White priority (RESEARCH_SPEC.md section 3). The quote checker enforces the
// order inside each verse range; this sorts quotes from different ranges on one verse page.
const FLAGSHIP = ["PP", "PK", "DA", "MB", "COL", "AA", "GC", "SC"];
const MONTHS = /(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}/;
function egwRank(e) {
  const code = e.workCode || "";
  if (FLAGSHIP.includes(code)) return FLAGSHIP.indexOf(code);
  if (/^(Lt|Ms)\b/.test(e.ref) || /^(\d+MR|MR\d+)$/.test(code)) return 300;
  if (MONTHS.test(e.ref) || /^(PH\d|SpT|\d*Red)/.test(code)) return 200;
  return 100;
}

function chapterFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const bookDir of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!bookDir.isDirectory()) continue;
    for (const f of fs.readdirSync(path.join(dir, bookDir.name))) {
      if (f.endsWith(".json")) out.push({ file: path.join(dir, bookDir.name, f), folder: bookDir.name, name: f });
    }
  }
  return out;
}

function validateChapter(data, src, book, verseCount, errors) {
  const where = path.relative(process.cwd(), src.file).split(path.sep).join("/");
  if (!book) { errors.push(`${where}: unknown book "${data.bookSlug ?? src.folder}" (not in data/books.json)`); return; }
  if (data.bookSlug !== src.folder) errors.push(`${where}: bookSlug "${data.bookSlug}" does not match its folder "${src.folder}"`);
  if (data.book !== book.name) errors.push(`${where}: book "${data.book}" should be "${book.name}"`);
  if (!Number.isInteger(data.chapter) || data.chapter < 1 || data.chapter > book.chapters) { errors.push(`${where}: chapter ${data.chapter} does not exist in ${book.name}`); return; }
  const expected = String(data.chapter).padStart(data.chapter >= 100 ? 3 : 2, "0") + ".json";
  if (src.name !== expected) errors.push(`${where}: file should be named ${expected}`);
  if (!Array.isArray(data.entries) || data.entries.length === 0) { errors.push(`${where}: "entries" must be a non-empty list`); return; }
  const ids = new Set();
  for (const [i, e] of data.entries.entries()) {
    const at = `${where} [${e.id || "entry " + (i + 1)}]`;
    if (!e.id) errors.push(`${at}: missing "id"`);
    else if (ids.has(e.id)) errors.push(`${at}: duplicate id`);
    ids.add(e.id);
    if (e.voice !== "egw" && e.voice !== "pioneer") errors.push(`${at}: voice must be "egw" or "pioneer"`);
    if (!Number.isInteger(e.verseStart) || !Number.isInteger(e.verseEnd) || e.verseStart < 1 || e.verseStart > e.verseEnd || e.verseEnd > verseCount)
      errors.push(`${at}: verse range ${e.verseStart}–${e.verseEnd} is not valid (${book.name} ${data.chapter} has ${verseCount} verses)`);
    if (!e.ref) errors.push(`${at}: missing "ref"`);
    if (!e.author && !(e.voice === "pioneer" && e.unsigned === true)) errors.push(`${at}: missing "author" (an unsigned periodical piece needs "unsigned": true)`);
    for (const p of e.paragraphs || []) for (const c of p.corrections || []) {
      if (!c.printed || !c.read || String(p.text).split(c.printed).length !== 2) errors.push(`${at}: correction "${c.printed}" must stand exactly once in ${p.ref}`);
    }
    if (!Array.isArray(e.paragraphs) || e.paragraphs.length === 0 || e.paragraphs.some((p) => !p.ref || !p.text || !String(p.text).trim()))
      errors.push(`${at}: every quote needs at least one paragraph with "ref" and "text"`);
  }
}

export default function () {
  const books = readJson(path.join(DATA, "books.json"));
  const bySlug = new Map(books.map((b) => [b.slug, b]));
  const kjv = Object.fromEntries(books.map((b) => [b.slug, readJson(path.join(DATA, "bible", `${b.slug}.json`))]));

  // ---------- Commentary (published, then drafts for local previews) ----------
  const commentary = {}; // slug -> chapter -> { entries, isDraft, lastVerified }
  const errors = [];
  const sources = [{ dir: path.join(DATA, "commentary"), isDraft: false }];
  if (!IS_PRODUCTION) sources.push({ dir: path.join(DATA, "_drafts", "commentary"), isDraft: true });
  for (const { dir, isDraft } of sources) {
    for (const src of chapterFiles(dir)) {
      let data;
      try { data = readJson(src.file); } catch (err) { errors.push(`${src.file}: invalid JSON (${err.message})`); continue; }
      const book = bySlug.get(data.bookSlug);
      const verses = book ? kjv[book.slug].chapters[String(data.chapter)] || [] : [];
      const before = errors.length;
      validateChapter(data, src, book, verses.length, errors);
      if (errors.length !== before) continue;
      // A published chapter wins over a draft of the same chapter.
      if (commentary[book.slug]?.[data.chapter] && isDraft) continue;
      (commentary[book.slug] ??= {})[data.chapter] = { entries: data.entries, isDraft, lastVerified: data.lastVerified || null };
    }
  }
  if (errors.length) throw new Error(`Commentary check failed:\n  - ${errors.join("\n  - ")}`);

  // ---------- Books, chapters and verse pages ----------
  const chapters = [];
  const versePages = [];
  for (const b of books) {
    for (let ch = 1; ch <= b.chapters; ch++) {
      const verses = kjv[b.slug].chapters[String(ch)] || [];
      const c = commentary[b.slug]?.[ch] || null;
      const entries = c?.entries || [];
      const chapter = {
        book: b.name, bookSlug: b.slug, bookShort: b.short, testament: b.testament, chapter: ch, chapterCount: b.chapters,
        url: `/${b.slug}/${ch}/`, hasCommentary: Boolean(c), isDraft: Boolean(c?.isDraft), lastVerified: c?.lastVerified || null,
        egwCount: entries.filter((e) => e.voice === "egw").length,
        pioneerCount: entries.filter((e) => e.voice === "pioneer").length,
        verses: verses.map((v) => {
          const on = entries.filter((e) => v.v >= e.verseStart && v.v <= e.verseEnd);
          return { v: v.v, t: v.t, egw: on.filter((e) => e.voice === "egw").length, pioneer: on.filter((e) => e.voice === "pioneer").length };
        }),
      };
      chapters.push(chapter);
      if (!c) continue;
      for (const [i, v] of verses.entries()) {
        const on = entries.map((e, idx) => ({ ...e, idx })).filter((e) => v.v >= e.verseStart && v.v <= e.verseEnd);
        const egw = on.filter((e) => e.voice === "egw").sort((a, z) => egwRank(a) - egwRank(z) || a.idx - z.idx);
        const pioneer = on.filter((e) => e.voice === "pioneer").sort((a, z) => (parseInt(a.year) || 9999) - (parseInt(z.year) || 9999) || a.idx - z.idx);
        versePages.push({
          book: b.name, bookSlug: b.slug, chapter: ch, verse: v.v, text: v.t, verseCount: verses.length,
          url: `/${b.slug}/${ch}/${v.v}/`, chapterUrl: chapter.url, isDraft: chapter.isDraft,
          egw, pioneer,
          prev: i > 0 ? `/${b.slug}/${ch}/${verses[i - 1].v}/` : null,
          next: i < verses.length - 1 ? `/${b.slug}/${ch}/${verses[i + 1].v}/` : null,
        });
      }
    }
  }
  chapters.forEach((c, i) => {
    const p = chapters[i - 1], n = chapters[i + 1];
    c.prev = p ? { label: `${p.book} ${p.chapter}`, url: p.url } : null;
    c.next = n ? { label: `${n.book} ${n.chapter}`, url: n.url } : null;
  });

  const withCommentary = (slug) => chapters.filter((c) => c.bookSlug === slug && c.hasCommentary).map((c) => c.chapter);
  const bookList = books.map((b) => ({ ...b, commentaryChapters: withCommentary(b.slug) }));

  // Small index for the "Go to a verse" box and the book/chapter/verse picker (served as /books.json).
  // v: verse count per chapter; d: chapters with commentary; c: { chapter: [verses with commentary] }.
  const lookup = bookList.map((b) => ({
    n: b.name, s: b.slug, a: [...new Set([b.slug, b.short, ...(b.aliases || [])].map((x) => x.toLowerCase().replace(/[.\s-]/g, "")))],
    v: Array.from({ length: b.chapters }, (_, i) => (kjv[b.slug].chapters[String(i + 1)] || []).length),
    d: b.commentaryChapters,
    c: Object.fromEntries(
      chapters.filter((c) => c.bookSlug === b.slug && c.hasCommentary)
        .map((c) => [c.chapter, c.verses.filter((v) => v.egw || v.pioneer).map((v) => v.v)]),
    ),
  }));

  return {
    books: bookList,
    chapters,
    versePages,
    available: chapters.filter((c) => c.hasCommentary),
    lookup,
  };
}
