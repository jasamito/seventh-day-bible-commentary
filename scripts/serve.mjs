// Local-only preview server. It listens on 127.0.0.1 (this PC) or, with --tailnet,
// on this PC's Tailscale address only (the owner's own devices). Never on 0.0.0.0.
// Eleventy's built-in server listens on every network address, so we don't use it.
//
//   npm run dev               live preview WITH draft chapters (../private/drafts), auto-reload
//   npm run dev:tailnet       the same, for the iPhone over Tailscale
//   npm run preview           the production build in site/ (run `npm test` first; search works)
//   npm run preview:tailnet   the same, over Tailscale

import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const args = process.argv.slice(2);
const tailnet = args.includes("--tailnet");
const preview = args.includes("--preview");
const PORT = 8081;
const ROOT = path.resolve(preview ? "site" : ".dev-site");
const DRAFTS = path.resolve("../private/drafts");
const MIRROR = path.resolve("data/_drafts");

// ---------- Which address to listen on ----------
let host = "127.0.0.1";
if (tailnet) {
  try {
    host = execFileSync("tailscale", ["ip", "-4"], { encoding: "utf8" }).trim().split(/\r?\n/)[0];
  } catch {
    console.error("Could not run `tailscale ip -4`. Is Tailscale installed and connected?");
    process.exit(1);
  }
  if (!/^100\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) {
    console.error(`Unexpected Tailscale address "${host}". Refusing to start.`);
    process.exit(1);
  }
}

if (preview && !fs.existsSync(path.join(ROOT, "index.html"))) {
  console.error("No production build found in site/. Run `npm test` (or `npm run build`) first.");
  process.exit(1);
}

// ---------- Dev mode: Eleventy in watch mode, with drafts ----------
const clients = new Set();
let reloadTimer;
const reloadSoon = () => {
  clearTimeout(reloadTimer);
  reloadTimer = setTimeout(() => clients.forEach((res) => res.write("data: reload\n\n")), 300);
};

if (!preview) {
  const eleventy = spawn(process.execPath, ["node_modules/@11ty/eleventy/cmd.cjs", "--watch", "--output=.dev-site", "--quiet"], {
    stdio: "inherit",
    env: { ...process.env, SDBC_PREVIEW: "drafts" },
  });
  eleventy.on("exit", (code) => process.exit(code ?? 0));
  process.on("SIGINT", () => { eleventy.kill(); process.exit(0); });

  // Keep the local copy of ../private/drafts in step while drafts are edited.
  const syncTree = (src, dst) => {
    const seen = new Set();
    if (fs.existsSync(src)) {
      for (const e of fs.readdirSync(src, { withFileTypes: true })) {
        const s = path.join(src, e.name), d = path.join(dst, e.name);
        seen.add(e.name);
        if (e.isDirectory()) { fs.mkdirSync(d, { recursive: true }); syncTree(s, d); continue; }
        const ss = fs.statSync(s);
        const ds = fs.existsSync(d) ? fs.statSync(d) : null;
        if (!ds || ds.size !== ss.size || Math.abs(ds.mtimeMs - ss.mtimeMs) > 1) {
          fs.copyFileSync(s, d);
          fs.utimesSync(d, ss.atime, ss.mtime);
        }
      }
    }
    if (fs.existsSync(dst)) {
      for (const name of fs.readdirSync(dst)) if (!seen.has(name)) fs.rmSync(path.join(dst, name), { recursive: true, force: true });
    }
  };
  let syncTimer;
  if (fs.existsSync(DRAFTS)) {
    fs.watch(DRAFTS, { recursive: true }, () => {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => { try { fs.mkdirSync(MIRROR, { recursive: true }); syncTree(DRAFTS, MIRROR); } catch (e) { console.error(e.message); } }, 200);
    });
  }
  fs.mkdirSync(ROOT, { recursive: true });
  fs.watch(ROOT, { recursive: true }, reloadSoon);
}

// ---------- Static file server ----------
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".json": "application/json", ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp",
  ".avif": "image/avif", ".gif": "image/gif", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
  ".wasm": "application/wasm", ".pf_meta": "application/octet-stream", ".pf_fragment": "application/octet-stream",
  ".pf_index": "application/octet-stream", ".pf_filter": "application/octet-stream",
};
const RELOAD_JS = "new EventSource('/__reload').onmessage = () => location.reload();";

function resolveFile(urlPath) {
  let rel;
  try { rel = decodeURIComponent(urlPath.split("?")[0].split("#")[0]); } catch { return null; }
  const file = path.resolve(ROOT, "." + rel);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return null; // no escaping the site folder
  if (fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  const index = path.join(file, "index.html");
  if (fs.existsSync(index)) return index;
  return null;
}

const server = http.createServer((req, res) => {
  if (!preview && req.url === "/__reload") {
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
    res.write(": connected\n\n");
    clients.add(res);
    req.on("close", () => clients.delete(res));
    return;
  }
  if (!preview && req.url === "/__reload.js") {
    res.writeHead(200, { "Content-Type": "text/javascript" });
    return res.end(RELOAD_JS);
  }
  // A folder URL without its trailing slash: redirect, as Cloudflare does.
  const bare = req.url.split("?")[0];
  if (!bare.endsWith("/") && !path.extname(bare) && fs.existsSync(path.join(ROOT, decodeURIComponent(bare), "index.html"))) {
    res.writeHead(301, { Location: bare + "/" });
    return res.end();
  }
  let file = resolveFile(req.url);
  let status = 200;
  if (!file) { file = path.join(ROOT, "404.html"); status = 404; }
  if (!fs.existsSync(file)) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("Not found (still building?)"); }
  const type = TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";
  let body = fs.readFileSync(file);
  if (!preview && type.startsWith("text/html")) {
    body = Buffer.from(body.toString("utf8").replace("</body>", '<script src="/__reload.js"></script></body>'));
  }
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(body);
});

server.listen(PORT, host, () => {
  const where = tailnet ? "your Tailscale devices (e.g. the iPhone)" : "this PC only";
  console.log(`\n${preview ? "Production build" : "Live preview with drafts"}: http://${host === "127.0.0.1" ? "localhost" : host}:${PORT}/  (reachable from ${where})\n`);
});
