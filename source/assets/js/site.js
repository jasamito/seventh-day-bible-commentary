// Seventh Day Bible Commentary: small progressive enhancements.
// Every page can be read without JavaScript. Kept as a file (no inline scripts) so the
// Content-Security-Policy can forbid inline scripts.

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable: still works for this page */ } },
};

// ---------- Theme toggle (the theme is applied before first paint by theme.js) ----------
(() => {
  const root = document.documentElement;
  const buttons = document.querySelectorAll("[data-theme-toggle]");
  const label = () => {
    const dark = root.dataset.theme === "dark";
    buttons.forEach((b) => b.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode"));
  };
  const set = (theme, remember) => { root.dataset.theme = theme; if (remember) store.set("theme", theme); label(); };
  buttons.forEach((b) => b.addEventListener("click", () => set(root.dataset.theme === "dark" ? "light" : "dark", true)));
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => { if (!store.get("theme")) set(e.matches ? "dark" : "light", false); });
  label();
})();

// ---------- Tabs (Ellen G. White / Pioneers). Without JS all panels show, one after another. ----------
// Which tab opens: the one named in the address (#egw or #pioneer, from the counts on the
// chapter page or carried by the previous/next-verse links), otherwise the first tab that has
// quotations. If the named tab has no quotations on this verse, the other tab shows, but the
// choice is still carried to the next verse. Nothing is stored between visits (owner, 2026-12-22).
document.querySelectorAll("[data-tabs]").forEach((wrap) => {
  const list = wrap.querySelector('[role="tablist"]');
  const tabs = [...wrap.querySelectorAll('[role="tab"]')];
  const panels = [...wrap.querySelectorAll('[role="tabpanel"]')];
  if (!list || !tabs.length) return;
  const keys = tabs.map((t) => t.dataset.tab);
  const hasQuotes = (key) => Number(tabs.find((t) => t.dataset.tab === key)?.querySelector(".tab-count")?.textContent) > 0;
  // Previous / next verse links keep the reader's tab. "Back to chapter" has no rel, so it is left alone.
  const stepLinks = [...document.querySelectorAll('.verse-page a[rel="prev"], .verse-page a[rel="next"]')];
  const carry = (key) => stepLinks.forEach((a) => { a.hash = key; });
  const select = (key, { focus = false } = {}) => {
    tabs.forEach((t) => {
      const on = t.dataset.tab === key;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    panels.forEach((p) => { p.hidden = p.dataset.panel !== key; p.tabIndex = 0; });
  };
  // A tab the reader picks on this page: show it, carry it, and put it in the address (no history entry).
  const choose = (key, opts) => {
    select(key, opts);
    carry(key);
    try { history.replaceState(null, "", `#${key}`); } catch { /* address unchanged: links still carry it */ }
  };
  const fromHash = keys.find((k) => location.hash === `#${k}`);
  const firstWithQuotes = keys.find(hasQuotes);
  select(fromHash && hasQuotes(fromHash) ? fromHash : (firstWithQuotes || fromHash || keys[0]));
  if (fromHash) carry(fromHash);
  list.hidden = false;
  wrap.classList.add("is-enhanced");
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => choose(t.dataset.tab));
    t.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); choose(keys[(i + step + keys.length) % keys.length], { focus: true }); }
      if (e.key === "Home") { e.preventDefault(); choose(keys[0], { focus: true }); }
      if (e.key === "End") { e.preventDefault(); choose(keys[keys.length - 1], { focus: true }); }
    });
  });
});

// ---------- Copy a quotation ----------
document.querySelectorAll("[data-copy]").forEach((btn) => {
  if (!navigator.clipboard) return;
  btn.hidden = false;
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.classList.add("is-done");
      setTimeout(() => btn.classList.remove("is-done"), 1800);
    } catch { /* clipboard blocked: nothing to do */ }
  });
});

// ---------- Go to a verse ----------
let booksPromise = null;
const loadBooks = () => (booksPromise ??= fetch("/books.json").then((r) => r.json()).catch(() => []));
const squash = (s) => s.toLowerCase().replace(/[.\s-]/g, "");
const ROMAN = { i: "1", ii: "2", iii: "3" };

/** Parses "Gen 1:26", "1 john 3 16", "Ps 23", "song of solomon 2:1". Returns {book, chapter, verse} or null. */
function parseRef(input, books) {
  let s = input.trim().toLowerCase().replace(/[–—]/g, "-").replace(/\s+/g, " ");
  s = s.replace(/^(iii|ii|i)\s+(?=[a-z])/, (m, r) => ROMAN[r] + " ");
  const m = s.match(/^(\d?\s*[a-z][a-z .]*?)\s*(\d+)?(?:\s*[:. ]\s*(\d+))?(?:\s*-\s*\d+)?\s*$/);
  if (!m) return null;
  const key = squash(m[1]);
  if (!key) return null;
  const book = books.find((b) => b.a.includes(key) || squash(b.n) === key)
    || books.find((b) => squash(b.n).startsWith(key) || b.a.some((a) => a.startsWith(key) && a.length > 1));
  if (!book) return null;
  // One-chapter books (Obadiah, Philemon, 2 John, 3 John, Jude): "Jude 3" means verse 3.
  if (book.v.length === 1 && m[2] && !m[3]) { m[3] = m[2]; m[2] = "1"; }
  const chapter = m[2] ? Math.min(Math.max(1, +m[2]), book.v.length) : null;
  const verse = chapter && m[3] ? Math.min(Math.max(1, +m[3]), book.v[chapter - 1]) : null;
  return { book, chapter, verse };
}

function targetFor({ book, chapter, verse }) {
  if (!chapter) return { href: `/${book.s}/`, label: book.n, note: "Choose a chapter" };
  if (!verse) return { href: `/${book.s}/${chapter}/`, label: `${book.n} ${chapter}`, note: book.d.includes(chapter) ? "Has commentary" : "" };
  const has = book.d.includes(chapter);
  return { href: has ? `/${book.s}/${chapter}/${verse}/` : `/${book.s}/${chapter}/#v${verse}`, label: `${book.n} ${chapter}:${verse}`, note: has ? "Commentary" : "No commentary yet" };
}

function suggestions(q, books) {
  const out = [];
  const ref = parseRef(q, books);
  if (ref) out.push(targetFor(ref));
  const key = squash(q.replace(/\d+\s*[:.]?\s*\d*\s*$/, "")) || squash(q);
  if (key && !/^\d+$/.test(key)) {
    for (const b of books) {
      if (out.length >= 6) break;
      if (ref && b === ref.book) continue;
      if (squash(b.n).startsWith(key) || squash(b.n).includes(key)) out.push({ href: `/${b.s}/`, label: b.n, note: `${b.v.length} chapter${b.v.length === 1 ? "" : "s"}` });
    }
  }
  if (q.trim().length > 1) out.push({ href: `/search/?q=${encodeURIComponent(q.trim())}`, label: `Search for “${q.trim()}”`, search: true });
  return out;
}

function setupGoto(form) {
  const input = form.querySelector("input");
  const list = form.querySelector(".goto-list");
  if (!input || !list) return;
  let items = [];
  let active = -1;
  const render = () => {
    list.replaceChildren(...items.map((it, i) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      li.id = `${list.id}-${i}`;
      li.setAttribute("aria-selected", String(i === active));
      if (it.search) li.className = "goto-search";
      const a = document.createElement("a");
      a.href = it.href;
      a.tabIndex = -1;
      const label = document.createElement("span");
      label.textContent = it.label;
      a.append(label);
      if (it.note) { const n = document.createElement("small"); n.textContent = it.note; a.append(n); }
      li.append(a);
      return li;
    }));
    list.hidden = items.length === 0;
    input.setAttribute("aria-expanded", String(items.length > 0));
    if (active >= 0) input.setAttribute("aria-activedescendant", `${list.id}-${active}`);
    else input.removeAttribute("aria-activedescendant");
  };
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-expanded", "false");
  input.addEventListener("focus", loadBooks, { once: true });
  input.addEventListener("input", async () => {
    const books = await loadBooks();
    items = input.value.trim() ? suggestions(input.value, books) : [];
    active = items.length ? 0 : -1;
    render();
  });
  input.addEventListener("keydown", (e) => {
    if (!items.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); active = (active + 1) % items.length; render(); }
    if (e.key === "ArrowUp") { e.preventDefault(); active = (active - 1 + items.length) % items.length; render(); }
    if (e.key === "Escape") { items = []; render(); }
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const books = await loadBooks();
    const current = items.length ? items : suggestions(input.value, books);
    const pick = current[Math.max(active, 0)];
    if (pick) location.href = pick.href;
  });
}
document.querySelectorAll("[data-goto]").forEach(setupGoto);

// ---------- Book / Chapter / Verse picker ----------
// Starts on the page being read (e.g. /genesis/1/26/), otherwise on Genesis 1.
// "•" marks chapters and verses with commentary. Verse "All" opens the whole chapter.
async function setupPicker(form) {
  const book = form.querySelector('[data-pick="book"]');
  const chapter = form.querySelector('[data-pick="chapter"]');
  const verse = form.querySelector('[data-pick="verse"]');
  const books = await loadBooks();
  if (!books.length || !book || !chapter || !verse) return;
  const bySlug = new Map(books.map((b) => [b.s, b]));
  const option = (value, label) => { const o = document.createElement("option"); o.value = value; o.textContent = label; return o; };

  const fillChapters = (keep) => {
    const b = bySlug.get(book.value);
    chapter.replaceChildren(...b.v.map((_, i) => option(i + 1, `${i + 1}${b.d.includes(i + 1) ? " •" : ""}`)));
    chapter.value = String(keep && keep <= b.v.length ? keep : 1);
  };
  const fillVerses = (keep) => {
    const b = bySlug.get(book.value);
    const ch = +chapter.value;
    const marked = new Set(b.c?.[ch] || []);
    verse.replaceChildren(option("", "All"), ...Array.from({ length: b.v[ch - 1] }, (_, i) => option(i + 1, `${i + 1}${marked.has(i + 1) ? " •" : ""}`)));
    verse.value = keep && keep <= b.v[ch - 1] ? String(keep) : "";
  };

  const [, slug, ch, v] = location.pathname.match(/^\/([a-z0-9-]+)\/(?:(\d+)\/(?:(\d+)\/)?)?$/) || [];
  book.value = bySlug.has(slug) ? slug : books[0].s;
  fillChapters(+ch || 1);
  fillVerses(+v || 0);
  book.addEventListener("change", () => { fillChapters(1); fillVerses(0); });
  chapter.addEventListener("change", () => fillVerses(0));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    location.href = targetFor({ book: bySlug.get(book.value), chapter: +chapter.value, verse: verse.value ? +verse.value : null }).href;
  });
}
document.querySelectorAll("[data-picker]").forEach(setupPicker);

// ---------- Search row in the bar (phones: the search icon opens it above the picker) ----------
(() => {
  const bar = document.querySelector("[data-finder]");
  if (!bar) return;
  const input = bar.querySelector("#bar-q");
  const openBtn = bar.querySelector("[data-search-open]");
  const list = bar.querySelector(".goto-list");
  const setOpen = (open) => {
    bar.classList.toggle("search-open", open);
    openBtn?.setAttribute("aria-expanded", String(open));
    if (open) input?.focus();
    else { if (list) list.hidden = true; openBtn?.focus(); }
  };
  openBtn?.addEventListener("click", () => setOpen(true));
  bar.querySelector("[data-search-close]")?.addEventListener("click", () => setOpen(false));
  input?.addEventListener("focus", loadBooks, { once: true });
  input?.addEventListener("keydown", (e) => { if (e.key === "Escape" && bar.classList.contains("search-open")) setOpen(false); });
  // Close the suggestions when tapping elsewhere.
  document.addEventListener("click", (e) => { if (list && !bar.querySelector(".bar-search").contains(e.target)) list.hidden = true; });
  // "/" jumps to the search box.
  document.addEventListener("keydown", (e) => {
    const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement;
    if (e.key === "/" && !typing) { e.preventDefault(); bar.classList.add("search-open"); input?.focus(); }
  });
})();

// ---------- Search page (Pagefind, loaded only here) ----------
(() => {
  const el = document.getElementById("search-page-ui");
  if (!el) return;
  const fallback = document.querySelector(".search-page-fallback");
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "/pagefind/pagefind-ui.css";
  document.head.append(css);
  const s = document.createElement("script");
  s.src = "/pagefind/pagefind-ui.js";
  s.onerror = () => fallback?.removeAttribute("hidden");
  s.onload = () => {
    if (!window.PagefindUI) { fallback?.removeAttribute("hidden"); return; }
    const ui = new window.PagefindUI({ element: "#search-page-ui", showImages: false, showSubResults: true, resetStyles: false, autofocus: true });
    const q = new URLSearchParams(location.search).get("q");
    if (q) ui.triggerSearch(q);
  };
  document.head.append(s);
})();
