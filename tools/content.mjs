// Parses Snoogle content files (content/*.md) into categories and entries.
//
// The format is described in AUTHORING.md. Parsing is strict: anything malformed is reported with
// its file and line, so a typo never silently drops an entry.

import fs from "node:fs";
import path from "node:path";

const RUN_MODES = new Set(["run", "error", "panics", "check", "norun", "test"]);
const CALLOUTS = new Set(["tip", "gotcha", "note"]);
const ENTRY_KEYS = new Set(["id", "ask", "tags", "see", "level", "since"]);
const LEVELS = new Set(["basic", "intermediate", "advanced"]);

export class ContentError extends Error {
  constructor(file, line, message) {
    super(line ? `${file}:${line}: ${message}` : `${file}: ${message}`);
    this.file = file;
    this.line = line;
  }
}

// Parses the attributes after a fence's language: `snail args="a b" stdin="1\n2" lib=base panics`.
export function parseFenceInfo(info, fail) {
  let i = 0;
  const words = [];
  while (i < info.length) {
    while (info[i] === " ") i++;
    if (i >= info.length) break;
    let key = "";
    while (i < info.length && info[i] !== " " && info[i] !== "=") key += info[i++];
    let value = true;
    if (info[i] === "=") {
      i++;
      if (info[i] === '"') {
        i++;
        value = "";
        while (i < info.length && info[i] !== '"') {
          if (info[i] === "\\" && i + 1 < info.length) {
            const e = info[i + 1];
            value += e === "n" ? "\n" : e === "t" ? "\t" : e;
            i += 2;
          } else value += info[i++];
        }
        if (info[i] !== '"') fail(`unterminated quote in fence attributes: ${info}`);
        i++;
      } else {
        value = "";
        while (i < info.length && info[i] !== " ") value += info[i++];
      }
    }
    words.push([key, value]);
  }
  return words;
}

// Splits a command line the way a shell would for our purposes: spaces separate, quotes group.
export function splitArgs(text) {
  const out = [];
  let cur = null;
  let quote = null;
  for (const c of text) {
    if (quote) {
      if (c === quote) quote = null;
      else cur += c;
    } else if (c === '"' || c === "'") {
      quote = c;
      cur ??= "";
    } else if (c === " ") {
      if (cur !== null) out.push(cur);
      cur = null;
    } else cur = (cur ?? "") + c;
  }
  if (cur !== null) out.push(cur);
  return out;
}

function parseFrontMatter(lines, file, fail) {
  const meta = {};
  if (lines[0]?.trim() !== "---") fail(1, "a content file must start with a --- front matter block");
  let i = 1;
  for (; i < lines.length && lines[i].trim() !== "---"; i++) {
    const m = /^([a-z]+):\s*(.*)$/.exec(lines[i]);
    if (!m) fail(i + 1, `bad front matter line: ${lines[i]}`);
    meta[m[1]] = m[2].trim();
  }
  if (i >= lines.length) fail(1, "front matter is not closed with ---");
  for (const k of ["id", "label", "order", "blurb"]) if (!meta[k]) fail(1, `front matter needs '${k}'`);
  return { meta, next: i + 1 };
}

// Parses one content file. A file of its own starts with front matter naming its topic; a file in a
// topic folder has none and takes `category` from the folder's topic.md.
export function parseContentFile(file, category = null) {
  const rel = path.relative(process.cwd(), file).replaceAll("\\", "/");
  const text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const lines = text.split("\n");
  const fail = (line, msg) => {
    throw new ContentError(rel, line, msg);
  };
  let next = 0;
  if (category) {
    if (lines[0]?.trim() === "---") fail(1, `only topic.md has front matter; this file's entries belong to the topic '${category.id}'`);
  } else {
    const front = parseFrontMatter(lines, rel, fail);
    next = front.next;
    const { meta } = front;
    category = {
      id: meta.id,
      label: meta.label,
      order: Number(meta.order),
      blurb: meta.blurb,
      icon: meta.icon || "",
      file: rel,
    };
  }

  const entries = [];
  let entry = null;
  let i = next;

  const finishEntry = () => {
    if (!entry) return;
    if (!entry.id) fail(entry.line, `entry "${entry.title}" has no id`);
    if (!entry.ask.length) fail(entry.line, `entry "${entry.id}" has no ask phrases`);
    if (!entry.blocks.some((b) => b.type === "p")) fail(entry.line, `entry "${entry.id}" has no summary paragraph`);
    entries.push(entry);
    entry = null;
  };

  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith("## ")) {
      finishEntry();
      entry = {
        title: line.slice(3).trim(),
        category: category.id,
        line: i + 1,
        file: rel,
        id: "",
        ask: [],
        tags: [],
        see: [],
        level: "basic",
        blocks: [],
      };
      i++;
      // Metadata lines run until the first blank line.
      while (i < lines.length && lines[i].trim() !== "") {
        const m = /^([a-z]+):\s*(.*)$/.exec(lines[i]);
        if (!m || !ENTRY_KEYS.has(m[1])) fail(i + 1, `expected an entry key (${[...ENTRY_KEYS].join(", ")}), found: ${lines[i]}`);
        const [, key, value] = m;
        if (key === "id") {
          if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)) fail(i + 1, `id must be lowercase words joined by dashes: ${value}`);
          entry.id = value;
        } else if (key === "ask") entry.ask = value.split("|").map((s) => s.trim()).filter(Boolean);
        else if (key === "tags") entry.tags = value.split(",").map((s) => s.trim().replace(/^"(.*)"$/, "$1")).filter(Boolean);
        else if (key === "see") entry.see = value.split(",").map((s) => s.trim()).filter(Boolean);
        else if (key === "level") {
          if (!LEVELS.has(value)) fail(i + 1, `level must be one of ${[...LEVELS].join(", ")}`);
          entry.level = value;
        } else if (key === "since") {
          if (!/^\d+\.\d+\.\d+$/.test(value)) fail(i + 1, `since must be a snailc version such as 0.1.4: ${value}`);
          entry.since = value;
        }
        i++;
      }
      continue;
    }
    if (!entry) {
      if (line.trim() !== "") fail(i + 1, `text outside an entry (entries start with "## Title"): ${line}`);
      i++;
      continue;
    }
    if (line.trim() === "") {
      i++;
      continue;
    }
    if (line.startsWith("```")) {
      const start = i + 1;
      const infoText = line.slice(3).trim();
      const [lang, ...rest] = infoText.split(" ");
      if (!lang) fail(start, "a code fence needs a language: ```snail, ```toml, ```shell or ```text");
      const code = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) code.push(lines[i++]);
      if (i >= lines.length) fail(start, "code fence is not closed");
      i++;
      const block = { type: "code", lang, code: code.join("\n"), line: start };
      if (block.code.includes("\t")) fail(start, "code contains a tab; Snail indents with spaces only");
      const attrs = parseFenceInfo(rest.join(" "), (m) => fail(start, m));
      for (const [key, value] of attrs) {
        if (RUN_MODES.has(key) && value === true) block.mode = key;
        else if (key === "file") block.file = value;
        else if (key === "args") block.args = splitArgs(value);
        else if (key === "stdin") block.stdin = value;
        else if (key === "lib") block.lib = value;
        else if (key === "exit") block.exit = Number(value);
        else if (key === "title") block.title = value;
        else fail(start, `unknown code fence attribute '${key}'`);
      }
      // Blocks with file= belong to one project per entry; the build runs the project once and
      // resolves its mode there. Other snail blocks are programs of their own.
      if (lang === "snail" && !block.file && !block.mode) block.mode = "run";
      if (lang !== "snail" && block.mode) fail(start, `only snail blocks can be run (found '${block.mode}' on ${lang})`);
      if ((block.args || block.stdin || block.lib) && lang !== "snail") fail(start, "args, stdin and lib apply to snail blocks only");
      if (lang === "snail" && !block.file && block.mode !== "norun" && block.mode !== "test" && !/\bfn main\(/.test(block.code))
        fail(start, "a runnable snail block needs fn main(); mark fragments with `norun`");
      if (block.mode === "test" && !block.file && !/^(test|fuzz) "/m.test(block.code)) fail(start, "a test block needs a top-level test \"...\" block");
      entry.blocks.push(block);
      continue;
    }
    const callout = /^>\s*([a-z]+):\s*(.*)$/.exec(line);
    if (callout) {
      if (!CALLOUTS.has(callout[1])) fail(i + 1, `callout must be one of ${[...CALLOUTS].join(", ")}`);
      const parts = [callout[2]];
      i++;
      while (i < lines.length && /^>\s?/.test(lines[i]) && !/^>\s*[a-z]+:/.test(lines[i])) parts.push(lines[i++].replace(/^>\s?/, ""));
      entry.blocks.push({ type: "note", kind: callout[1], md: parts.join(" ").trim() });
      continue;
    }
    if (line.startsWith("|")) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith("|")) {
        const cells = lines[i].trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        if (!cells.every((c) => /^:?-+:?$/.test(c))) rows.push(cells);
        i++;
      }
      entry.blocks.push({ type: "table", head: rows[0], rows: rows.slice(1) });
      continue;
    }
    if (/^[-*] /.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*] /.test(lines[i])) {
        let item = lines[i].slice(2);
        i++;
        while (i < lines.length && /^ {2,}\S/.test(lines[i])) item += " " + lines[i++].trim();
        items.push(item.trim());
      }
      entry.blocks.push({ type: "list", items });
      continue;
    }
    // "### Heading" starts a section of a long entry; the page gives it an anchor of its own.
    if (line.startsWith("### ")) {
      const md = line.slice(4).trim();
      const id = inlineText(md).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      if (!id) fail(i + 1, `a heading needs words: ${line}`);
      entry.blocks.push({ type: "h", md, id });
      i++;
      continue;
    }
    if (line.startsWith("#")) fail(i + 1, `unexpected heading (entries use "## Title", sections "### Heading"): ${line}`);
    const para = [];
    while (i < lines.length && lines[i].trim() !== "" && !lines[i].startsWith("```") && !lines[i].startsWith("## ") && !lines[i].startsWith("|") && !/^>\s*[a-z]+:/.test(lines[i]) && !/^[-*] /.test(lines[i]))
      para.push(lines[i++].trim());
    entry.blocks.push({ type: "p", md: para.join(" ") });
  }
  finishEntry();
  return { category, entries };
}

// A topic that outgrows one file becomes a folder: topic.md holds the front matter (and may hold
// entries too), and every other .md file in the folder holds entries only, read in name order.
export function parseTopicFolder(dir) {
  const topicFile = path.join(dir, "topic.md");
  if (!fs.existsSync(topicFile)) {
    const rel = path.relative(process.cwd(), dir).replaceAll("\\", "/");
    throw new ContentError(rel, 0, "a topic folder needs a topic.md with the topic's front matter");
  }
  const first = parseContentFile(topicFile);
  const entries = [...first.entries];
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md") && f !== "topic.md")
    .sort();
  for (const f of files) entries.push(...parseContentFile(path.join(dir, f), first.category).entries);
  return { category: first.category, entries };
}

// Every topic in content/: its .md files and topic folders, in name order. reference/ is not a topic.
export function loadContent(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => (d.isFile() && d.name.endsWith(".md")) || (d.isDirectory() && d.name !== "reference"))
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .map((d) => (d.isDirectory() ? parseTopicFolder(path.join(dir, d.name)) : parseContentFile(path.join(dir, d.name))));
}

// What `build --only` checks: a topic file, a topic folder, or one file of a topic folder.
export function loadContentPath(p) {
  const full = path.resolve(p);
  if (fs.statSync(full).isDirectory()) return parseTopicFolder(full);
  const topicFile = path.join(path.dirname(full), "topic.md");
  if (path.basename(full) !== "topic.md" && fs.existsSync(topicFile)) {
    const { category } = parseContentFile(topicFile);
    return parseContentFile(full, category);
  }
  return parseContentFile(full);
}

// ---- Inline markdown -------------------------------------------------------------------------

export function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// Renders `code`, **bold**, *em* and [text](target). A target starting with # links to an entry.
export function renderInline(md, { entryHref = (id) => `/e/${id}` } = {}) {
  const out = [];
  let i = 0;
  let plain = "";
  const flush = () => {
    if (plain) out.push(escapeHtml(plain));
    plain = "";
  };
  while (i < md.length) {
    const c = md[i];
    if (c === "`") {
      // A run of n backticks closes with the same run, so code may contain single backticks.
      let n = 0;
      while (md[i + n] === "`") n++;
      const fence = "`".repeat(n);
      const end = md.indexOf(fence, i + n);
      if (end > 0) {
        flush();
        out.push(`<code>${escapeHtml(md.slice(i + n, end).trim() === "" ? md.slice(i + n, end) : md.slice(i + n, end).replace(/^ (.*) $/, "$1"))}</code>`);
        i = end + n;
        continue;
      }
    }
    if (c === "*" && md[i + 1] === "*") {
      const end = md.indexOf("**", i + 2);
      if (end > 0) {
        flush();
        out.push(`<strong>${renderInline(md.slice(i + 2, end), { entryHref })}</strong>`);
        i = end + 2;
        continue;
      }
    }
    if (c === "*" && md[i + 1] !== " ") {
      const end = md.indexOf("*", i + 1);
      if (end > i + 1) {
        flush();
        out.push(`<em>${renderInline(md.slice(i + 1, end), { entryHref })}</em>`);
        i = end + 1;
        continue;
      }
    }
    if (c === "[") {
      const link = parseLink(md, i);
      if (link) {
        flush();
        const label = renderInline(link.label, { entryHref });
        const tip = link.tip ? tipHtml(link.tip, { entryHref }) : "";
        const cls = tip ? ' class="has-tip"' : "";
        if (link.target === null) out.push(`<span class="has-tip" tabindex="0">${label}${tip}</span>`);
        else if (link.target.startsWith("#")) out.push(`<a${cls} href="${entryHref(link.target.slice(1))}" data-entry="${escapeHtml(link.target.slice(1))}">${label}${tip}</a>`);
        else out.push(`<a${cls} href="${escapeHtml(link.target)}" target="_blank" rel="noopener">${label}${tip}</a>`);
        i = link.end;
        continue;
      }
    }
    plain += c;
    i++;
  }
  flush();
  return out.join("");
}

// A tooltip's text, which may hold inline markdown itself. The page shows it on hover or focus.
function tipHtml(md, opts) {
  return `<span class="tip-body" role="tooltip">${renderInline(md, opts)}</span>`;
}

// Reads a link at md[i] === "[": [label](target), [label](target "tooltip") or [label]{tooltip},
// a word with a tooltip and no link. Returns { label, target (null for none), tip, end } or null.
function parseLink(md, i) {
  // The label ends at the first "](" or "]{", skipping code spans, which may hold brackets.
  let j = i + 1;
  while (j < md.length) {
    if (md[j] === "`") {
      let n = 0;
      while (md[j + n] === "`") n++;
      const close = md.indexOf("`".repeat(n), j + n);
      if (close < 0) return null;
      j = close + n;
      continue;
    }
    if (md[j] === "]" && (md[j + 1] === "(" || md[j + 1] === "{")) break;
    if (md[j] === "[" || md[j] === "]") return null;
    j++;
  }
  if (j >= md.length) return null;
  const label = md.slice(i + 1, j);
  if (md[j + 1] === "{") {
    const end = md.indexOf("}", j + 2);
    if (end < 0) return null;
    return { label, target: null, tip: md.slice(j + 2, end).trim(), end: end + 1 };
  }
  let k = j + 2;
  while (k < md.length && md[k] !== ")" && md[k] !== " ") k++;
  const target = md.slice(j + 2, k);
  if (md[k] === ")") return { label, target, tip: "", end: k + 1 };
  if (md[k] === " " && md[k + 1] === '"') {
    const close = md.indexOf('")', k + 2);
    if (close < 0) return null;
    return { label, target, tip: md.slice(k + 2, close), end: close + 2 };
  }
  return null;
}

// Plain text of inline markdown, for the search index.
export function inlineText(md) {
  // Code spans first, kept aside so `*T` and `alloc[T](n)` are not read as emphasis or links.
  const spans = [];
  const text = md
    .replace(/(`+)(.*?)\1/g, (_, _ticks, code) => {
      spans.push(code.replace(/^ (.*) $/, "$1"));
      return `\u0000${spans.length - 1}\u0000`;
    })
    .replace(/\*\*([^*]*)\*\*/g, "$1")
    .replace(/\*([^*\s][^*]*)\*/g, "$1")
    .replace(/\[([^\]]*)\]\((?:[^)" ]*)(?: "[^"]*")?\)/g, "$1")
    .replace(/\[([^\]]*)\]\{[^}]*\}/g, "$1");
  return text.replace(/\u0000(\d+)\u0000/g, (_, i) => spans[Number(i)]);
}

// Every inline link target that names an entry.
export function entryLinks(md) {
  return [...md.matchAll(/\]\(#([a-z0-9-]+)(?: "[^"]*")?\)/g)].map((m) => m[1]);
}
