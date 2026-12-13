// Checks the production build in site/ before it can be merged.
// Fails (exit 1) if: a draft page or "drafts" path is present, an internal link is broken,
// an <img> has no alt attribute, an inline <script> slipped in (the CSP forbids them),
// or the sitemap, security headers, verse lookup or search index is missing.
// Run after `npm run build`:  npm run verify   (or `npm test` for both)

import { readdir, readFile, stat } from "node:fs/promises";
import { join, relative, sep } from "node:path";

const DIST = new URL("../site/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const problems = [];

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}
const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };
const fileCache = new Set();

async function resolves(urlPath) {
  const clean = decodeURIComponent(urlPath.split("#")[0].split("?")[0]);
  if (clean === "") return true;
  if (fileCache.has(clean)) return true;
  const base = join(DIST, clean);
  const ok = ((await exists(base)) && !(await stat(base)).isDirectory()) || (await exists(join(base, "index.html")));
  if (ok) fileCache.add(clean);
  return ok;
}

if (!(await exists(DIST))) {
  console.error("site/ not found. Run `npm run build` first.");
  process.exit(1);
}

const files = await walk(DIST);
const html = files.filter((f) => f.endsWith(".html"));

for (const f of files) {
  const rel = relative(DIST, f).split(sep).join("/");
  if (/(^|\/)_?drafts?(\/|$)/i.test(rel)) problems.push(`Draft path in build output: ${rel}`);
}

for (const f of html) {
  const rel = relative(DIST, f).split(sep).join("/");
  const src = await readFile(f, "utf8");
  if (/data-unpublished(-page)?[=\s>]/.test(src)) problems.push(`Draft content in production page: ${rel}`);
  if (/>\s*Draft\s*</.test(src) && /tag--draft/.test(src)) problems.push(`Draft label in production page: ${rel}`);
  for (const m of src.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\salt(?=[\s=>/])/.test(m[0])) problems.push(`Image without alt attribute in ${rel}: ${m[0].slice(0, 120)}`);
  }
  for (const m of src.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1];
    if (!/\ssrc=/.test(attrs) && !/type="application\/(ld\+)?json"/.test(attrs) && m[2].trim()) problems.push(`Inline <script> in ${rel} (blocked by the CSP; move it to assets/js/)`);
  }
  for (const m of src.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const url = m[1];
    if (!url.startsWith("/") || url.startsWith("//")) continue;
    if (url.startsWith("/pagefind/")) continue;
    if (!(await resolves(url))) problems.push(`Broken internal link in ${rel}: ${url}`);
  }
}

if (!files.some((f) => f.endsWith("sitemap.xml"))) problems.push("sitemap.xml missing");
if (!files.some((f) => f.endsWith("robots.txt"))) problems.push("robots.txt missing");
if (!files.some((f) => f.endsWith("_headers"))) problems.push("_headers (security headers) missing");
if (!(await exists(join(DIST, "books.json")))) problems.push("books.json (verse lookup) missing");
if (!(await exists(join(DIST, "pagefind", "pagefind-ui.js")))) problems.push("Search index missing (pagefind/). Did `pagefind --site site` run?");
if (files.some((f) => /\.(db|sqlite)$/i.test(f))) problems.push("A database file is in the build output");

if (problems.length) {
  console.error(`verify-build: ${problems.length} problem(s):`);
  for (const p of problems.slice(0, 50)) console.error(`  - ${p}`);
  if (problems.length > 50) console.error(`  … and ${problems.length - 50} more`);
  process.exit(1);
}
console.log(`verify-build: OK (${html.length} pages checked: no drafts, no inline scripts, no broken internal links, all images have alt).`);
