#!/usr/bin/env node
// Serves public/ the way Vercel does with cleanUrls: /e/reverse-string serves e/reverse-string.html.
//   node tools/serve.mjs [port]

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const PORT = Number(process.argv[2]) || 4321;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
};

function resolve(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]);
  const file = path.normalize(path.join(ROOT, clean));
  if (!file.startsWith(ROOT)) return null;
  const tries = [file, file + ".html", path.join(file, "index.html")];
  return tries.find((f) => fs.existsSync(f) && fs.statSync(f).isFile()) ?? null;
}

http
  .createServer((req, res) => {
    const file = resolve(req.url);
    if (!file) {
      const notFound = path.join(ROOT, "404.html");
      res.writeHead(404, { "content-type": TYPES[".html"] });
      res.end(fs.existsSync(notFound) ? fs.readFileSync(notFound) : "Not found");
      return;
    }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream", "cache-control": "no-store" });
    fs.createReadStream(file).pipe(res);
  })
  .listen(PORT, () => console.log(`Snoogle at http://localhost:${PORT}`));
