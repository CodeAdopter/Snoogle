// HTML for results, entries, topics and reference cards. Pure functions over the data, shared by
// the browser and the build's prerendered pages.

import { highlight } from "./highlight.js";

export const href = {
  entry: (id) => `/e/${id}`,
  topic: (id) => `/t/${id}`,
  search: (q) => `/?q=${encodeURIComponent(q).replace(/%20/g, "+")}`,
  builtin: (name) => `/builtins#${name}`,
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
  if (block.mode === "norun") return `<span class="chip chip-frag" tabindex="0" data-tip="A fragment of a program, shown for its shape; it does not run by itself">fragment</span>`;
  if (!block.result) return "";
  const failing = kind === "test" && block.result.exit;
  const text = { output: "runs", panic: "panics on purpose", error: "fails on purpose", check: "compiles", test: failing ? "a test fails on purpose" : "tests pass" }[kind] ?? "verified";
  const title = {
    output: `Compiled and run with ${v} when this page was built. The output below is what it printed.`,
    panic: `Run with ${v}: it stops on purpose, with the message shown, to teach what that mistake looks like.`,
    error: `${v} rejects this on purpose: the message below is the compiler's own.`,
    check: `Checked with ${v} (snailc check). It needs something the build machine lacks, such as a window or a GPU, so it was not run.`,
    test: failing ? `Tested with ${v}: a test fails on purpose, to show what a failure looks like.` : `Tested with ${v} (snailc test): every test passed.`,
  }[kind];
  return `<span class="chip chip-${failing ? "error" : kind}" tabindex="0" data-tip="${title}">${icons.check}${text}</span>`;
}

// `loading` draws a block whose text has not arrived yet (see previewSkeleton); `fresh` fades in
// the text that replaces it.
export function codeBlock(block, { isHit, data, compact = false, loading = false, fresh = false } = {}) {
  const file = block.file ?? (block.lang === "snail" ? "main.snail" : block.lang === "toml" ? "snail.toml" : block.lang === "shell" ? "terminal" : "output");
  // After --, even words that look like snailc's options (--port 9001) are the program's.
  const args = block.args?.length ? (block.args.some((a) => a.startsWith("-")) ? "-- " : "") + block.args.map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(" ") : "";
  // A project's snail.toml names its libraries; a lone file says them on the command line.
  const target = block.file && block.project?.includes("snail.toml") ? "." : "main.snail";
  const libs = block.lib && target !== "." ? block.lib.split(",").map((l) => ` --lib ${l.trim()}`).join("") : "";
  const command = block.mode === "test" ? `snailc test ${target}${libs}` : `snailc run ${target}${libs}${args ? " " + args : ""}`;
  const libList = block.lib ? block.lib.split(",").map((l) => `"${l.trim()}"`).join(", ") : "";
  const libTip = libs ? ` tabindex="0" data-tip="${esc(`--lib mounts a library for a lone file. In a project, name it in snail.toml instead: libs = [${libList}]`)}"` : "";
  const runLine = args || libs || block.mode === "test" ? `<div class="code-run"><span class="code-run-label">Run with</span><code${libTip}>${esc(command)}</code></div>` : "";
  const stdin = block.stdin !== undefined ? `<div class="out out-in"><div class="out-bar">Typed in</div><pre>${esc(block.stdin.replace(/\n$/, ""))}</pre></div>` : "";
  let out = "";
  if (block.result && block.result.kind !== "check") {
    const text = block.result.text;
    const exit = block.result.exit ? `<span class="exit">exit code ${block.result.exit}</span>` : "";
    const body = text ? esc(text).replace(/^(.*?)(error:|panic:|FAIL\b)/gm, '$1<b class="out-alert">$2</b>') : `<span class="out-empty">(prints nothing)</span>`;
    out = `<div class="out out-${block.result.kind}"><div class="out-bar">${resultLabel(block)}${exit}</div><pre>${body}</pre></div>`;
  }
  const projectNote = block.project && block.project.length > 1 ? `<div class="code-project">Built from ${block.project.map((f) => `<code>${esc(f)}</code>`).join(" ")}</div>` : "";
  const classes = `code${compact ? " code-compact" : ""}${loading ? " is-loading" : ""}${fresh ? " is-fresh" : ""}`;
  return `<figure class="${classes}" data-lang="${esc(block.lang)}"${loading ? ' aria-busy="true"' : ""}>
<figcaption class="code-bar"><span class="code-file">${esc(file)}</span>${statusChip(block, data)}<button class="copy" type="button" aria-label="Copy code"${loading ? " disabled" : ""}>${icons.copy}<span>Copy</span></button></figcaption>
<pre class="code-body"><code>${codeHtml(block.code, block.lang, isHit)}</code></pre>${runLine}${stdin}${projectNote}${out}</figure>`;
}

function blockHtml(block, ctx) {
  switch (block.type) {
    case "p":
      return `<p>${markHtml(block.html, ctx.isHit)}</p>`;
    case "h":
      return `<h2 class="entry-h" id="${esc(block.id)}"><a class="entry-h-link" href="#${esc(block.id)}" aria-hidden="true" tabindex="-1">#</a>${block.html}</h2>`;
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

// A version such as "0.1.6" as a number that orders correctly, or null.
function versionNumber(text) {
  const m = /(\d+)\.(\d+)\.(\d+)/.exec(text ?? "");
  return m ? Number(m[1]) * 1e6 + Number(m[2]) * 1e3 + Number(m[3]) : null;
}

// "new in" marks what the release the site was checked with added; older features need no badge,
// and a feature newer than that release says so.
function sinceBadge(entry, data) {
  if (!entry.since) return "";
  const since = versionNumber(entry.since);
  const built = versionNumber(data?.snailc);
  const v = esc(entry.since);
  if (built !== null && since < built) return "";
  if (built !== null && since > built)
    return `<span class="crumb-since crumb-next" tabindex="0" data-tip="Needs snailc ${v}, newer than the release this site was checked with">needs ${v}</span>`;
  return `<span class="crumb-since" tabindex="0" data-tip="Added in snailc ${v}, the latest release. Older versions of snailc reject this code.">new in ${v}</span>`;
}

const LEVEL_TIPS = {
  intermediate: "Builds on the basics: worth knowing once you write programs of a few files",
  advanced: "For speed, threads, C or the compiler's corners: skip it until you need it",
};

export function crumb(entry, data = null) {
  const level = entry.level !== "basic" ? `<span class="crumb-level" tabindex="0" data-tip="${LEVEL_TIPS[entry.level] ?? ""}">${esc(entry.level)}</span>` : "";
  return `<div class="crumb"><a href="${href.topic(entry.category)}" data-topic="${esc(entry.category)}">${esc(entry.categoryLabel)}</a>${level}${sinceBadge(entry, data)}</div>`;
}

function seeAlso(entry, lookup, max = 4) {
  const list = entry.see.map(lookup).filter(Boolean).slice(0, max);
  if (!list.length) return "";
  return `<div class="see"><span class="see-label">Related</span>${list.map((e) => `<a href="${href.entry(e.id)}" data-entry="${esc(e.id)}">${esc(e.title)}</a>`).join("")}</div>`;
}

// ---- Entries in two parts --------------------------------------------------------------------
//
// The search index holds what searching and listing need: titles, summaries, ask phrases. The
// program each result shows is in data/previews.json, loaded beside the index. An entry's body (its
// blocks: prose, programs, outputs) is a file of its own, data/e/<id>.json, fetched when the entry
// is about to be shown. The index keeps the shape of each result's program so a placeholder of
// exactly its size holds the place if a result draws before its program is here.

// The program a search result shows: the entry's first single-file snail program, or for a program
// in several files, its main.snail with the output the whole program printed.
export function previewBlock(blocks) {
  const codes = blocks.filter((b) => b.type === "code");
  // A project's output sits on its last file; a result shows main.snail with that output instead.
  const project = codes.find((b) => b.project);
  const mainFile = codes.find((b) => b.file === "main.snail");
  return (
    codes.find((b) => b.lang === "snail" && !b.file) ??
    (project && mainFile ? { ...mainFile, result: project.result, project: project.project } : null) ??
    codes.findLast((b) => b.result) ??
    codes[0] ??
    null
  );
}

// Lines and widest line (in characters, tabs stretched to the next stop) of a text.
function extent(text, tab) {
  const lines = text.split("\n");
  const width = (l) => [...l].reduce((w, c) => (c === "\t" ? w + tab - (w % tab) : w + 1), 0);
  return [lines.length, lines.reduce((m, l) => Math.max(m, width(l)), 0)];
}

// A preview without its text, for the index: everything else about the block, and the size of its
// code and output.
export function previewShape(block) {
  const { code, result, ...rest } = block;
  const [codeLines, codeWidth] = extent(code, 4);
  const [outLines, outWidth] = result?.text ? extent(result.text, 8) : [0, 0];
  return { ...rest, ...(result ? { result: { kind: result.kind, ...(result.exit ? { exit: result.exit } : {}) } } : {}), size: [codeLines, codeWidth, outLines, outWidth] };
}

// A block of blank text the size of the preview, which renders exactly as tall and wide. Every
// line holds a space: a <pre> does not draw an empty last line.
export function previewSkeleton(shape) {
  const [codeLines, codeWidth, outLines, outWidth] = shape.size;
  const fill = (lines, width) => (lines ? [" ".repeat(Math.max(width, 1)), ...Array(lines - 1).fill(" ")].join("\n") : "");
  return { ...shape, code: fill(codeLines, codeWidth), result: shape.result && { ...shape.result, text: fill(outLines, outWidth) } };
}

// Entries by topic, in content order, worked out once per data.
const byCategory = new WeakMap();
export function entriesOf(data, category) {
  let m = byCategory.get(data);
  if (!m) {
    m = new Map();
    for (const e of data.entries) {
      if (!m.has(e.category)) m.set(e.category, []);
      m.get(e.category).push(e);
    }
    byCategory.set(data, m);
  }
  return m.get(category) ?? [];
}

// One search result: the summary and the entry's first program (`preview`, from data/previews.json
// or the entry's body), with matches marked. Until the program has arrived it is a placeholder of
// the same size.
export function resultHtml(result, { isHit, lookup, data, rank, active, preview = null }) {
  const e = result.entry;
  const main = preview ?? (e.preview ? previewSkeleton(e.preview) : null);
  const extra = e.more ?? 0;
  return `<li class="result${active ? " is-active" : ""}" data-id="${esc(e.id)}" id="r-${esc(e.id)}" ${rank === 0 ? 'data-top="1"' : ""}>
${crumb(e, data)}
<h2 class="result-title"><a href="${href.entry(e.id)}" data-entry="${esc(e.id)}">${markHtml(esc(e.title), isHit)}</a></h2>
<p class="summary">${markHtml(e.summary, isHit)}</p>
${main ? codeBlock(main, { isHit: preview ? isHit : null, data, compact: true, loading: !preview }) : ""}
${e.gotcha && rank < 3 ? `<aside class="note note-gotcha note-compact"><span class="note-kind">Watch out</span> ${markHtml(e.gotcha, isHit)}</aside>` : ""}
<div class="result-foot">${extra > 0 ? `<a class="more" href="${href.entry(e.id)}" data-entry="${esc(e.id)}">${extra === 1 ? "1 more example" : `${extra} more examples`}</a>` : ""}${seeAlso(e, lookup, 3)}</div>
</li>`;
}

// An entry's page. Without its body (still loading) it shows the title and summary only.
export function entryHtml(entry, body, { lookup, data, isHit = null }) {
  const ctx = { isHit, data };
  if (!body) {
    return `<article class="entry" data-id="${esc(entry.id)}" aria-busy="true">
${crumb(entry, data)}
<h1 class="entry-title">${esc(entry.title)}</h1>
<div class="entry-body"><p>${entry.summary}</p></div>
</article>`;
  }
  const blocks = body.blocks.map((b) => blockHtml(b, ctx)).join("\n");
  // An entry in sections lists them beside itself on a wide screen.
  const sections = body.blocks.filter((b) => b.type === "h");
  const toc =
    sections.length >= 2
      ? `<nav class="toc" aria-label="On this page"><div class="toc-title">On this page</div><ol>${sections.map((h) => `<li><a href="#${esc(h.id)}" data-toc="${esc(h.id)}">${h.html.replace(/<span class="tip-body"[\s\S]*?<\/span>/g, "")}</a></li>`).join("")}</ol></nav>`
      : "";
  const related = entry.see.map(lookup).filter(Boolean);
  const siblings = entriesOf(data, entry.category)
    .filter((e) => e.id !== entry.id && !entry.see.includes(e.id))
    .slice(0, 6);
  return `<article class="entry${toc ? " has-toc" : ""}" data-id="${esc(entry.id)}">
${toc}
${crumb(entry, data)}
<h1 class="entry-title">${esc(entry.title)}</h1>
<div class="entry-body">${blocks}</div>
${related.length ? `<section class="entry-more"><h2>Related</h2><ul class="link-list">${related.map((e) => `<li><a href="${href.entry(e.id)}" data-entry="${esc(e.id)}">${esc(e.title)}</a><span>${esc(e.summaryText)}</span></li>`).join("")}</ul></section>` : ""}
${siblings.length ? `<section class="entry-more"><h2>More in ${esc(entry.categoryLabel)}</h2><ul class="link-list">${siblings.map((e) => `<li><a href="${href.entry(e.id)}" data-entry="${esc(e.id)}">${esc(e.title)}</a><span>${esc(e.summaryText)}</span></li>`).join("")}</ul></section>` : ""}
<p class="entry-ask">People ask: ${entry.ask.slice(0, 5).map((a) => `<a href="${href.search(a)}" data-search="${esc(a)}">${esc(a)}</a>`).join(", ")}</p>
</article>`;
}

export function topicHtml(category, data) {
  const list = entriesOf(data, category.id);
  const others = data.categories.filter((c) => c.id !== category.id);
  return `<article class="topic">
<h1 class="topic-title">${esc(category.label)}</h1>
<p class="topic-blurb">${esc(category.blurb)} ${list.length} answers.</p>
${category.id === "builtins" ? `<a class="topic-feature" href="/builtins" data-builtins><strong>Builtins A to Z</strong><span>Every builtin function with a program that uses it, and every keyword, on one page.</span></a>` : ""}
<ol class="topic-list">${list
    .map((e) => `<li><a href="${href.entry(e.id)}" data-entry="${esc(e.id)}">${esc(e.title)}</a><p>${e.summary}</p></li>`)
    .join("")}</ol>
<nav class="topic-others" aria-label="Other topics"><h2>Other topics</h2>${others.map((c) => `<a href="${href.topic(c.id)}" data-topic="${esc(c.id)}">${esc(c.label)}</a>`).join("")}</nav>
</article>`;
}

// A builtin example (data/builtins.json) as a code block.
export function exampleBlock(ex) {
  return { type: "code", lang: "snail", code: ex.code, result: ex.result, lib: ex.lib, args: ex.args, stdin: ex.stdin, ...(ex.result?.kind === "check" ? { mode: "check" } : {}) };
}

// A card's example: its program and output, a placeholder until the examples arrive, or nothing.
function cardExample(c, examples, data) {
  if (!c.ex) return "";
  const ex = examples?.[c.name];
  if (!ex) return `<div class="card-ex is-loading" aria-busy="true"><div class="card-ex-label">Example</div><div class="card-ex-wait"></div></div>`;
  return `<div class="card-ex"><div class="card-ex-label">Example</div>${ex.note ? `<p class="card-ex-note">${ex.note}</p>` : ""}${codeBlock(exampleBlock(ex), { data, compact: true })}</div>`;
}

function cardKind(c) {
  return c.kind === "keyword" ? (c.area && c.area !== "Keywords" ? esc(c.area) : "Keyword") : `Builtin, ${esc(c.area.toLowerCase())}`;
}

// The quick-reference panel for a builtin or keyword. `examples` is data/builtins.json once loaded.
export function cardsHtml(found, { lookup, examples = null, data = null }) {
  if (!found) return "";
  const list = found.cards.slice(0, 3);
  return list
    .map((c, i) => {
      const teach = c.entry ? lookup(c.entry) : null;
      // Two cards of one name (a list's pop and an integer's) share one example: show it once.
      const example = i === list.findIndex((x) => x.name === c.name && x.ex) ? cardExample(c, examples, data) : "";
      return `<section class="card">
<div class="card-kind">${cardKind(c)}</div>
<h3 class="card-name">${esc(c.name)}</h3>
${c.sig ? `<pre class="card-sig"><code>${codeHtml(c.sig, "snail")}</code></pre>` : ""}
${c.result ? `<div class="card-result">gives <code>${esc(c.result)}</code></div>` : ""}
<p class="card-desc">${c.more || c.desc}</p>
${example}
<div class="card-links">${example ? `<a class="card-ex-link" href="${href.builtin(c.name)}" data-builtins>See an example</a>` : ""}${teach ? `<a href="${href.entry(teach.id)}" data-entry="${esc(teach.id)}">${esc(teach.title)}</a>` : ""}${c.kind === "builtin" ? `<a href="${href.builtin(c.name)}" data-builtins>All builtins</a>` : ""}${c.doc ? `<a href="${esc(c.doc)}" target="_blank" rel="noopener">Snail docs</a>` : ""}</div>
</section>`;
    })
    .join("");
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// The Builtins A to Z page: every builtin card by area, each with its example, then the keywords.
export function builtinsHtml(data, examples, { lookup }) {
  const builtins = data.reference.filter((c) => c.kind === "builtin");
  const keywords = data.reference.filter((c) => c.kind === "keyword");
  const areas = [];
  for (const c of builtins) {
    let a = areas.find((x) => x.name === c.area);
    if (!a) areas.push((a = { name: c.area, cards: [] }));
    a.cards.push(c);
  }
  const ids = new Set();
  const idFor = (c) => {
    let id = c.name;
    if (ids.has(id)) id = `${c.name}-${slug(c.area)}`;
    ids.add(id);
    return id;
  };
  const shown = new Set();
  const item = (c) => {
    const id = idFor(c);
    const teach = c.entry ? lookup(c.entry) : null;
    const ex = c.ex && examples?.[c.name];
    const again = ex && shown.has(c.name);
    if (ex) shown.add(c.name);
    return `<section class="ref-item" id="${esc(id)}">
<h3 class="ref-name"><a href="#${esc(id)}">${esc(c.name)}</a>${c.result ? `<span class="ref-result">gives <code>${esc(c.result)}</code></span>` : ""}</h3>
${c.sig ? `<pre class="card-sig"><code>${codeHtml(c.sig, "snail")}</code></pre>` : ""}
<p class="ref-desc">${c.more || c.desc}</p>
${ex && !again && ex.note ? `<p class="ref-note">${ex.note}</p>` : ""}${ex && !again ? codeBlock(exampleBlock(ex), { data, compact: true }) : again ? `<p class="ref-again">The example is under <a href="#${esc(c.name)}">${esc(c.name)}</a> above.</p>` : ""}
${teach ? `<p class="ref-teach">Learn more: <a href="${href.entry(teach.id)}" data-entry="${esc(teach.id)}">${esc(teach.title)}</a></p>` : ""}
</section>`;
  };
  const names = [...new Set(builtins.map((c) => c.name))].sort();
  return `<article class="ref">
<div class="crumb"><a href="${href.topic("builtins")}" data-topic="builtins">Builtins &amp; keywords</a></div>
<h1 class="topic-title">Builtins A to Z</h1>
<p class="topic-blurb">Every function Snail has without a <code>use</code> line, each with a program that uses it, and every keyword. ${names.length} builtins; every program was compiled and run with ${esc(data.snailc ?? "snailc")}.</p>
<nav class="ref-az" aria-label="Builtins by name">${names.map((n) => `<a href="#${esc(n)}">${esc(n)}</a>`).join("")}</nav>
<nav class="ref-areas" aria-label="Builtins by area">${areas.map((a) => `<a href="#area-${slug(a.name)}">${esc(a.name)}</a>`).join("")}<a href="#area-keywords">Keywords</a></nav>
${areas.map((a) => `<section class="ref-area" id="area-${slug(a.name)}"><h2 class="ref-area-title">${esc(a.name)}</h2>${a.cards.map(item).join("")}</section>`).join("")}
<section class="ref-area" id="area-keywords"><h2 class="ref-area-title">Keywords</h2>${keywords
    .map((c) => {
      const teach = c.entry ? lookup(c.entry) : null;
      const id = ids.has(c.name) ? `kw-${slug(c.name)}` : c.name;
      ids.add(id);
      return `<section class="ref-item ref-kw" id="${esc(id)}"><h3 class="ref-name"><a href="#${esc(id)}">${esc(c.name)}</a></h3>${c.sig ? `<pre class="card-sig"><code>${codeHtml(c.sig, "snail")}</code></pre>` : ""}<p class="ref-desc">${c.desc}</p>${teach ? `<p class="ref-teach">Learn more: <a href="${href.entry(teach.id)}" data-entry="${esc(teach.id)}">${esc(teach.title)}</a></p>` : ""}</section>`;
    })
    .join("")}</section>
</article>`;
}

// The first steps, in order, for someone who has never used Snail.
const FIRST_STEPS = [
  ["install-snail", "Install Snail"],
  ["hello-world", "Hello, world"],
  ["new-project", "New project"],
  ["toml-layout", "snail.toml"],
];

// The first steps and the topic list on the home page.
export function topicsHtml(data) {
  const ids = new Set(data.entries.map((e) => e.id));
  const steps = FIRST_STEPS.filter(([id]) => ids.has(id));
  const start = steps.length
    ? `<nav class="home-start" aria-label="New to Snail"><span class="home-start-label">New to Snail?</span><ol>${steps
        .map(([id, label], i) => `<li><a href="${href.entry(id)}" data-entry="${id}"><span class="home-start-n">${i + 1}</span>${esc(label)}</a></li>`)
        .join("")}</ol></nav>`
    : "";
  return `${start}<nav class="home-topics" aria-label="Topics"><p class="home-topics-intro">Or browse ${data.entries.length} answers by topic</p><ul>${data.categories
    .map((c) => `<li><a href="${href.topic(c.id)}" data-topic="${esc(c.id)}"><span>${esc(c.label)}</span><span class="n">${c.count}</span></a></li>`)
    .join("")}</ul><p class="home-topics-more"><a href="/builtins" data-builtins>Every builtin, A to Z, each with a program that uses it</a></p></nav>`;
}

// The footer is on every prerendered page, so it says nothing that changes when an answer is added:
// one new answer should not rewrite every page.
export function footHtml(data) {
  return `<p>Every example was compiled and run with ${esc(data.snailc ?? "snailc")} before it got here, and the output shown is what it printed. <a href="https://github.com/CodeAdopter/Snail" target="_blank" rel="noopener">Snail on GitHub</a></p>`;
}

// The topic panel shown beside results when no builtin or keyword matches.
export function topicCardHtml(category, data, exclude) {
  const list = entriesOf(data, category.id)
    .filter((e) => !exclude.has(e.id))
    .slice(0, 6);
  return `<section class="card card-topic">
<div class="card-kind">Topic</div>
<h3 class="card-name card-name-topic"><a href="${href.topic(category.id)}" data-topic="${esc(category.id)}">${esc(category.label)}</a></h3>
<p class="card-desc">${esc(category.blurb)}</p>
<ul class="card-list">${list.map((e) => `<li><a href="${href.entry(e.id)}" data-entry="${esc(e.id)}">${esc(e.title)}</a></li>`).join("")}</ul>
</section>`;
}
