// HTML for results, entries, topics and reference cards. Pure functions over the data, shared by
// the browser and the build's prerendered pages.

import { highlight } from "./highlight.js";

export const href = {
  entry: (id) => `/e/${id}`,
  topic: (id) => `/t/${id}`,
  search: (q) => `/?q=${encodeURIComponent(q).replace(/%20/g, "+")}`,
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export { esc };

export const icons = {
  spiral: `<svg class="i-spiral" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 16.5c0-1.4 1.3-2.2 2.4-1.6 1.6.8 1.6 3.3 0 4.5-2.1 1.5-5.2.6-6.1-1.9-1.1-3.1 1.1-6.3 4.4-6.7 4.1-.5 7.4 2.9 7.2 6.9-.2 4.6-4.4 7.9-9 7.4C9.8 24.6 6 20.6 6 15.8 6 10.1 10.6 5.5 16.3 5.5c5.9 0 10.7 4.9 10.7 10.9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  copy: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="9" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M11 3.5V3a1.5 1.5 0 0 0-1.5-1.5H3A1.5 1.5 0 0 0 1.5 3v6.5A1.5 1.5 0 0 0 3 11h.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`,
  check: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

// Wraps the words of an HTML fragment's text that isHit accepts in <mark>, leaving tags alone.
export function markHtml(html, isHit) {
  if (!isHit) return html;
  return html
    .split(/(<[^>]+>)/)
    .map((part) => {
      if (part.startsWith("<")) return part;
      return part
        .split(/(&[#a-z0-9]+;)/i)
        .map((t) => (t.startsWith("&") ? t : t.replace(/[A-Za-z_][A-Za-z0-9_]*/g, (w) => (isHit(w) ? `<mark>${w}</mark>` : w))))
        .join("");
    })
    .join("");
}

export function codeHtml(code, lang, isHit) {
  const { lines, hitLines } = highlight(code, lang, isHit);
  return lines.map((l, i) => `<span class="ln${hitLines.has(i) ? " hit-line" : ""}">${l}\n</span>`).join("");
}

function resultLabel(block) {
  switch (block.result?.kind) {
    case "error":
      return "Compiler says";
    case "panic":
      return "Stops with";
    case "test":
      return "snailc test says";
    default:
      return "Output";
  }
}

function statusChip(block, data) {
  if (block.lang !== "snail" && !block.project) return "";
  const v = esc(data?.snailc ?? "snailc");
  const kind = block.result?.kind;
  if (block.mode === "norun") return `<span class="chip chip-frag" title="A fragment, not a whole program">fragment</span>`;
  if (!block.result) return "";
  const failing = kind === "test" && block.result.exit;
  const text = { output: "runs", panic: "panics on purpose", error: "fails on purpose", check: "compiles", test: failing ? "a test fails on purpose" : "tests pass" }[kind] ?? "verified";
  const title = { output: `Compiled and run with ${v}`, panic: `Run with ${v}; it stops as shown`, error: `${v} rejects this, as shown`, check: `Checked with ${v}`, test: `Tested with ${v}` }[kind];
  return `<span class="chip chip-${failing ? "error" : kind}" title="${title}">${icons.check}${text}</span>`;
}

export function codeBlock(block, { isHit, data, compact = false } = {}) {
  const file = block.file ?? (block.lang === "snail" ? "main.snail" : block.lang === "toml" ? "snail.toml" : block.lang === "shell" ? "terminal" : "text");
  const args = block.args?.length ? block.args.map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(" ") : "";
  // A project's snail.toml names its libraries; a lone file says them on the command line.
  const target = block.file && block.project?.includes("snail.toml") ? "." : "main.snail";
  const libs = block.lib && target !== "." ? block.lib.split(",").map((l) => ` --lib ${l.trim()}`).join("") : "";
  const command = block.mode === "test" ? `snailc test ${target}${libs}` : `snailc run ${target}${libs}${args ? " " + args : ""}`;
  const runLine = args || libs || block.mode === "test" ? `<div class="code-run"><span class="code-run-label">Run with</span><code>${esc(command)}</code></div>` : "";
  const stdin = block.stdin !== undefined ? `<div class="out out-in"><div class="out-bar">Typed in</div><pre>${esc(block.stdin.replace(/\n$/, ""))}</pre></div>` : "";
  let out = "";
  if (block.result && block.result.kind !== "check") {
    const text = block.result.text;
    const exit = block.result.exit ? `<span class="exit">exit code ${block.result.exit}</span>` : "";
    const body = text ? esc(text).replace(/^(.*?)(error:|panic:|FAIL\b)/gm, '$1<b class="out-alert">$2</b>') : `<span class="out-empty">(prints nothing)</span>`;
    out = `<div class="out out-${block.result.kind}"><div class="out-bar">${resultLabel(block)}${exit}</div><pre>${body}</pre></div>`;
  }
  const projectNote = block.project && block.project.length > 1 ? `<div class="code-project">Built from ${block.project.map((f) => `<code>${esc(f)}</code>`).join(" ")}</div>` : "";
  return `<figure class="code${compact ? " code-compact" : ""}" data-lang="${esc(block.lang)}">
<figcaption class="code-bar"><span class="code-file">${esc(file)}</span>${statusChip(block, data)}<button class="copy" type="button" aria-label="Copy code">${icons.copy}<span>Copy</span></button></figcaption>
<pre class="code-body"><code>${codeHtml(block.code, block.lang, isHit)}</code></pre>${runLine}${stdin}${projectNote}${out}</figure>`;
}

function blockHtml(block, ctx) {
  switch (block.type) {
    case "p":
      return `<p>${markHtml(block.html, ctx.isHit)}</p>`;
    case "note":
      return `<aside class="note note-${block.kind}"><span class="note-kind">${{ tip: "Tip", gotcha: "Watch out", note: "Note" }[block.kind]}</span> ${markHtml(block.html, ctx.isHit)}</aside>`;
    case "list":
      return `<ul>${block.items.map((i) => `<li>${markHtml(i, ctx.isHit)}</li>`).join("")}</ul>`;
    case "table":
      return `<div class="table-wrap"><table><thead><tr>${block.head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${block.rows
        .map((r) => `<tr>${r.map((c) => `<td>${markHtml(c, ctx.isHit)}</td>`).join("")}</tr>`)
        .join("")}</tbody></table></div>`;
    case "code":
      return codeBlock(block, ctx);
    default:
      return "";
  }
}

export function crumb(entry) {
  const since = entry.since ? `<span class="crumb-since" title="Needs snailc ${esc(entry.since)} or newer">new in ${esc(entry.since)}</span>` : "";
  return `<div class="crumb"><a href="${href.topic(entry.category)}" data-topic="${esc(entry.category)}">${esc(entry.categoryLabel)}</a>${entry.level !== "basic" ? `<span class="crumb-level">${esc(entry.level)}</span>` : ""}${since}</div>`;
}

function seeAlso(entry, lookup, max = 4) {
  const list = entry.see.map(lookup).filter(Boolean).slice(0, max);
  if (!list.length) return "";
  return `<div class="see"><span class="see-label">Related</span>${list.map((e) => `<a href="${href.entry(e.id)}" data-entry="${esc(e.id)}">${esc(e.title)}</a>`).join("")}</div>`;
}

// One search result: the summary and the entry's first program, with matches marked.
export function resultHtml(result, { isHit, lookup, data, rank, active }) {
  const e = result.entry;
  const codes = e.blocks.filter((b) => b.type === "code");
  // A project's output sits on its last file; a result shows main.snail with that output instead.
  const project = codes.find((b) => b.project);
  const mainFile = codes.find((b) => b.file === "main.snail");
  const main =
    codes.find((b) => b.lang === "snail" && !b.file) ??
    (project && mainFile ? { ...mainFile, result: project.result, project: project.project } : null) ??
    codes.findLast((b) => b.result) ??
    codes[0];
  const extra = codes.length - (main ? 1 : 0);
  const note = e.blocks.find((b) => b.type === "note" && b.kind === "gotcha");
  return `<li class="result${active ? " is-active" : ""}" data-id="${esc(e.id)}" id="r-${esc(e.id)}" ${rank === 0 ? 'data-top="1"' : ""}>
${crumb(e)}
<h2 class="result-title"><a href="${href.entry(e.id)}" data-entry="${esc(e.id)}">${markHtml(esc(e.title), isHit)}</a></h2>
<p class="summary">${markHtml(e.summary, isHit)}</p>
${main ? codeBlock(main, { isHit, data, compact: true }) : ""}
${note && rank < 3 ? `<aside class="note note-gotcha note-compact"><span class="note-kind">Watch out</span> ${markHtml(note.html, isHit)}</aside>` : ""}
<div class="result-foot">${extra > 0 ? `<a class="more" href="${href.entry(e.id)}" data-entry="${esc(e.id)}">${extra === 1 ? "1 more example" : `${extra} more examples`}</a>` : ""}${seeAlso(e, lookup, 3)}</div>
</li>`;
}

export function entryHtml(entry, { lookup, data, isHit = null }) {
  const ctx = { isHit, data };
  const body = entry.blocks.map((b) => blockHtml(b, ctx)).join("\n");
  const related = entry.see.map(lookup).filter(Boolean);
  const siblings = data.entries.filter((e) => e.category === entry.category && e.id !== entry.id && !entry.see.includes(e.id)).slice(0, 6);
  return `<article class="entry" data-id="${esc(entry.id)}">
${crumb(entry)}
<h1 class="entry-title">${esc(entry.title)}</h1>
<div class="entry-body">${body}</div>
${related.length ? `<section class="entry-more"><h2>Related</h2><ul class="link-list">${related.map((e) => `<li><a href="${href.entry(e.id)}" data-entry="${esc(e.id)}">${esc(e.title)}</a><span>${esc(e.summaryText)}</span></li>`).join("")}</ul></section>` : ""}
${siblings.length ? `<section class="entry-more"><h2>More in ${esc(entry.categoryLabel)}</h2><ul class="link-list">${siblings.map((e) => `<li><a href="${href.entry(e.id)}" data-entry="${esc(e.id)}">${esc(e.title)}</a><span>${esc(e.summaryText)}</span></li>`).join("")}</ul></section>` : ""}
<p class="entry-ask">People ask: ${entry.ask.slice(0, 5).map((a) => `<a href="${href.search(a)}" data-search="${esc(a)}">${esc(a)}</a>`).join(", ")}</p>
</article>`;
}

export function topicHtml(category, data) {
  const list = data.entries.filter((e) => e.category === category.id);
  const others = data.categories.filter((c) => c.id !== category.id);
  return `<article class="topic">
<h1 class="topic-title">${esc(category.label)}</h1>
<p class="topic-blurb">${esc(category.blurb)} ${list.length} answers.</p>
<ol class="topic-list">${list
    .map((e) => `<li><a href="${href.entry(e.id)}" data-entry="${esc(e.id)}">${esc(e.title)}</a><p>${e.summary}</p></li>`)
    .join("")}</ol>
<nav class="topic-others" aria-label="Other topics"><h2>Other topics</h2>${others.map((c) => `<a href="${href.topic(c.id)}" data-topic="${esc(c.id)}">${esc(c.label)}</a>`).join("")}</nav>
</article>`;
}

// The quick-reference panel for a builtin or keyword.
export function cardsHtml(found, { lookup }) {
  if (!found) return "";
  return found.cards
    .slice(0, 3)
    .map((c) => {
      const teach = c.entry ? lookup(c.entry) : null;
      return `<section class="card">
<div class="card-kind">${c.kind === "keyword" ? (c.area && c.area !== "Keywords" ? esc(c.area) : "Keyword") : `Builtin, ${esc(c.area.toLowerCase())}`}</div>
<h3 class="card-name">${esc(c.name)}</h3>
${c.sig ? `<pre class="card-sig"><code>${codeHtml(c.sig, "snail")}</code></pre>` : ""}
${c.result ? `<div class="card-result">gives <code>${esc(c.result)}</code></div>` : ""}
<p class="card-desc">${c.more || c.desc}</p>
<div class="card-links">${teach ? `<a href="${href.entry(teach.id)}" data-entry="${esc(teach.id)}">${esc(teach.title)}</a>` : ""}${c.doc ? `<a href="${esc(c.doc)}" target="_blank" rel="noopener">Snail docs</a>` : ""}</div>
</section>`;
    })
    .join("");
}

// The topic list on the home page.
export function topicsHtml(data) {
  return `<nav class="home-topics" aria-label="Topics"><p class="home-topics-intro">Or browse a topic</p><ul>${data.categories
    .map((c) => `<li><a href="${href.topic(c.id)}" data-topic="${esc(c.id)}"><span>${esc(c.label)}</span><span class="n">${c.count}</span></a></li>`)
    .join("")}</ul></nav>`;
}

export function footHtml(data) {
  return `<p>${data.entries.length} answers. Every example was compiled and run with ${esc(data.snailc ?? "snailc")} before it got here, and the output shown is what it printed. <a href="https://github.com/CodeAdopter/Snail" target="_blank" rel="noopener">Snail on GitHub</a></p>`;
}

// The topic panel shown beside results when no builtin or keyword matches.
export function topicCardHtml(category, data, exclude) {
  const list = data.entries.filter((e) => e.category === category.id && !exclude.has(e.id)).slice(0, 6);
  return `<section class="card card-topic">
<div class="card-kind">Topic</div>
<h3 class="card-name card-name-topic"><a href="${href.topic(category.id)}" data-topic="${esc(category.id)}">${esc(category.label)}</a></h3>
<p class="card-desc">${esc(category.blurb)}</p>
<ul class="card-list">${list.map((e) => `<li><a href="${href.entry(e.id)}" data-entry="${esc(e.id)}">${esc(e.title)}</a></li>`).join("")}</ul>
</section>`;
}
