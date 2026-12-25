import fs from "node:fs";
import path from "node:path";
import site from "./source/_data/site.js";

// Drafts are shown ONLY when a local preview script sets SDBC_PREVIEW=drafts
// (scripts/serve.mjs). Every other build, including Cloudflare's, is a production build.
const IS_PRODUCTION = process.env.SDBC_PREVIEW !== "drafts";

// Draft chapters live OUTSIDE the repository (../private/drafts) so git can never commit them.
// For local previews only, they are copied into data/_drafts/ (gitignored). Production builds
// never read that folder (see source/_data/bible.js), and it never exists on GitHub or Cloudflare.
const DRAFTS_SOURCE = path.resolve("../private/drafts");
const DRAFTS_MIRROR = path.resolve("data/_drafts");

function syncDrafts() {
  if (IS_PRODUCTION) return;
  fs.rmSync(DRAFTS_MIRROR, { recursive: true, force: true });
  if (fs.existsSync(DRAFTS_SOURCE)) fs.cpSync(DRAFTS_SOURCE, DRAFTS_MIRROR, { recursive: true });
}

const escapeHtml = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
// Folio export footnote markers such as "[^1]1" are not part of the printed text.
// Nor is a stray capital "PICTURE" (or "PICTURE AND TEXT"), which marks where a scan had an illustration.
const stripMarkers = (s) => String(s ?? "").replace(/\s*\[\^\d+\]\d*/g, "").replace(/\s*\bPICTURE(?: AND TEXT)?\b/g, "").trim();
// Our notes on misprints: "xii. 22 [should read xi. 22]". The quoted words are never changed;
// `note` wraps the bracket (HTML on the page, plain text for the Copy button).
function withCorrections(p, clean, note) {
  let out = clean(stripMarkers(p.text));
  for (const c of p.corrections || []) {
    const printed = clean(c.printed);
    if (out.split(printed).length !== 2) throw new Error(`${p.ref}: cannot place the correction for "${c.printed}"`);
    out = out.replace(printed, () => `${printed} ${note(`[should read ${clean(c.read)}]`)}`);
  }
  return out;
}

export default function (eleventyConfig) {
  syncDrafts();
  eleventyConfig.setUseGitIgnore(false);
  eleventyConfig.addWatchTarget("./data/");

  // Static files
  eleventyConfig.addPassthroughCopy({ "source/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "source/favicon.svg": "favicon.svg" });
  eleventyConfig.addPassthroughCopy({ "source/og-default.png": "og-default.png" });
  eleventyConfig.addPassthroughCopy({ "source/manifest.webmanifest": "manifest.webmanifest" });
  eleventyConfig.addPassthroughCopy({
    "node_modules/@fontsource-variable/newsreader/files/newsreader-latin-opsz-normal.woff2": "assets/fonts/newsreader-latin-opsz-normal.woff2",
    "node_modules/@fontsource-variable/newsreader/files/newsreader-latin-opsz-italic.woff2": "assets/fonts/newsreader-latin-opsz-italic.woff2",
    "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2": "assets/fonts/inter-latin-wght-normal.woff2",
  });

  // KJV supplied words, marked [like this] in the source, are shown in italics.
  eleventyConfig.addFilter("kjv", (t) => escapeHtml(t).replace(/\[([^\]]+)\]/g, '<em class="supplied">$1</em>'));
  eleventyConfig.addFilter("kjvPlain", (t) => String(t ?? "").replace(/[[\]]/g, ""));
  eleventyConfig.addFilter("quoteText", (p) => withCorrections(p, escapeHtml, (n) => `<span class="correction">${n}</span>`));
  eleventyConfig.addFilter("copyText", (entry) =>
    (entry.paragraphs || []).map((p) => withCorrections(p, String, (n) => n)).join("\n\n") + `\n— ${entry.author || entry.workTitle}, ${entry.ref}`,
  );
  eleventyConfig.addFilter("rangeLabel", (e, book, chapter) =>
    e.verseStart === e.verseEnd ? `${book} ${chapter}:${e.verseStart}` : `${book} ${chapter}:${e.verseStart}–${e.verseEnd}`,
  );
  eleventyConfig.addFilter("absoluteUrl", (p) => new URL(p, site.url).href);
  eleventyConfig.addFilter("plural", (n, one, many) => `${n} ${n === 1 ? one : many}`);
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v));
  eleventyConfig.addFilter("year", () => new Date().getFullYear());

  eleventyConfig.addGlobalData("isProduction", IS_PRODUCTION);

  return {
    dir: { input: "source", output: "site", includes: "_includes", data: "_data" },
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: false,
    templateFormats: ["njk"],
  };
}
