// Prerendered pages, so every answer has its own address that works without JavaScript and can be
// found by search engines: /e/<id> for entries and /t/<id> for topics. They share index.html's
// shell; the app takes over once it loads. index.html's topic list and footer are filled in too.

import fs from "node:fs";
import path from "node:path";
import { entryHtml, topicHtml, topicsHtml, footHtml, builtinsHtml, esc } from "../public/js/render.js";

function between(html, name, content) {
  const re = new RegExp(`<!--${name}-->[\\s\\S]*?<!--/${name}-->`);
  if (!re.test(html)) throw new Error(`index.html has lost its <!--${name}--> markers`);
  return html.replace(re, `<!--${name}-->${content}<!--/${name}-->`);
}

function page(template, { title, description, view, id, html }) {
  let out = between(template, "VIEW", html);
  out = out.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  out = out.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`);
  out = out.replace('<body class="mode-home">', '<body class="mode-page">');
  out = out.replace('<main id="main" data-view="home"', `<main id="main" data-view="${view}" data-id="${esc(id)}"`);
  return out;
}

// `bodies` maps each entry's id to its body (see toPublicEntry in build.mjs), and `examples` each
// builtin's name to its example (data/builtins.json).
export function writePages(publicDir, data, bodies, examples = {}) {
  const indexFile = path.join(publicDir, "index.html");
  let template = fs.readFileSync(indexFile, "utf8");
  template = between(template, "TOPICS", topicsHtml(data));
  template = between(template, "FOOT", footHtml(data));
  fs.writeFileSync(indexFile, template);

  const byId = new Map(data.entries.map((e) => [e.id, e]));
  const lookup = (id) => byId.get(id);
  let count = 0;
  for (const dir of ["e", "t"]) {
    fs.rmSync(path.join(publicDir, dir), { recursive: true, force: true });
    fs.mkdirSync(path.join(publicDir, dir), { recursive: true });
  }
  for (const e of data.entries) {
    const html = page(template, {
      title: `${e.title} - Snoogle`,
      description: e.summaryText,
      view: "entry",
      id: e.id,
      html: entryHtml(e, bodies.get(e.id), { lookup, data }),
    });
    fs.writeFileSync(path.join(publicDir, "e", `${e.id}.html`), html);
    count++;
  }
  for (const c of data.categories) {
    const html = page(template, {
      title: `${c.label} - Snoogle`,
      description: c.blurb,
      view: "topic",
      id: c.id,
      html: topicHtml(c, data),
    });
    fs.writeFileSync(path.join(publicDir, "t", `${c.id}.html`), html);
    count++;
  }

  fs.writeFileSync(
    path.join(publicDir, "builtins.html"),
    page(template, {
      title: "Builtins A to Z - Snoogle",
      description: "Every Snail builtin function, each with a program that uses it, and every keyword.",
      view: "builtins",
      id: "",
      html: builtinsHtml(data, examples, { lookup }),
    }),
  );
  count++;

  // Vercel serves 404.html for any address with no page.
  const missing = `<div class="serp serp-empty"><h2 class="empty-title">That page isn't here</h2><p>It may have moved. Ask your question in the box above, or <a href="/" data-home>start from the home page</a>.</p></div>`;
  fs.writeFileSync(
    path.join(publicDir, "404.html"),
    page(template, { title: "Not found - Snoogle", description: "This page is not on Snoogle.", view: "missing", id: "", html: missing }),
  );

  // A sitemap needs the site's address, so it is written only when one is given.
  const site = process.env.SNOOGLE_URL?.replace(/\/$/, "");
  if (site) {
    const urls = ["/", "/builtins", ...data.categories.map((c) => `/t/${c.id}`), ...data.entries.map((e) => `/e/${e.id}`)];
    fs.writeFileSync(
      path.join(publicDir, "sitemap.xml"),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${site}${u}</loc></url>`).join("\n")}\n</urlset>\n`,
    );
    fs.writeFileSync(path.join(publicDir, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
  }
  return count;
}
