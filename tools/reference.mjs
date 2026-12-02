// Loads the quick-reference cards shown beside search results:
//
//   content/reference/builtins.md   a copy of Snail's docs/builtins.md; every table row becomes a card
//   content/reference/keywords.md   keywords and syntax, written for Snoogle
//   content/reference/links.md      which entry teaches each builtin (name: entry-id)
//
// Cards are matched by name, so typing `parse_int` or "how do i use sort" shows the card at once.

import fs from "node:fs";
import path from "node:path";
import { renderInline, inlineText } from "./content.mjs";

function firstSentence(text) {
  const m = /^(.*?[.!?])(\s|$)/.exec(text);
  return m ? m[1] : text;
}

function splitRow(line) {
  // Splits a markdown table row on unescaped pipes outside backticks.
  const cells = [];
  let cur = "";
  let tick = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "`") tick = !tick;
    if (c === "\\" && line[i + 1] === "|") {
      cur += "|";
      i++;
      continue;
    }
    if (c === "|" && !tick) {
      cells.push(cur.trim());
      cur = "";
      continue;
    }
    cur += c;
  }
  cells.push(cur.trim());
  return cells.slice(1, -1);
}

// Names and signatures in a "Built-in" cell, which may hold several: "`min(a, b)`, `max(a, b)`",
// "`sqrt sin cos ...`, one argument", "`x.first`, `x.last`".
function namesInCell(cell) {
  const out = [];
  for (const m of cell.matchAll(/`([^`]+)`/g)) {
    const code = m[1].trim();
    if (/^[a-z_0-9]+( [a-z_0-9]+)+$/.test(code)) {
      for (const w of code.split(" ")) out.push({ name: w, sig: `${w}(x)` });
      continue;
    }
    const call = /^(?:[A-Za-z]\.)?([A-Za-z_][A-Za-z0-9_]*)\s*[([]/.exec(code);
    const member = /^[a-z][a-z0-9]*\.([a-z_]+)/.exec(code);
    const typed = /^T\.([a-z_]+)/.exec(code);
    if (typed) out.push({ name: typed[1], sig: code });
    else if (member) out.push({ name: member[1], sig: code });
    else if (call) out.push({ name: call[1], sig: code });
    else if (/^new T$/.test(code)) out.push({ name: "new", sig: code });
    else if (/^\.[a-z]+$/.test(code)) out.push({ name: code.slice(1), sig: `x${code}` });
    else if (/^[a-z_]+\(\)$/.test(code)) out.push({ name: code.slice(0, -2), sig: code });
    // A bare name in a list of several, as `atomic_add`, `atomic_or`, ... or "`fma`, three".
    else if (/^[a-z_][a-z0-9_]*$/.test(code)) out.push({ name: code, sig: MATH_SIG[code] ?? `${code}(&x, v)` });
  }
  return out;
}

// Rows that group many functions describe them "below", so each gets its own line here.
const MATH = {
  sqrt: "Square root.",
  sin: "Sine of an angle in radians.",
  cos: "Cosine of an angle in radians.",
  tan: "Tangent of an angle in radians.",
  asin: "Arc sine, in radians.",
  acos: "Arc cosine, in radians. `acos(-1.0)` is pi.",
  atan: "Arc tangent, in radians.",
  sinh: "Hyperbolic sine.",
  cosh: "Hyperbolic cosine.",
  tanh: "Hyperbolic tangent.",
  exp: "e raised to the power x.",
  exp2: "2 raised to the power x.",
  log: "Natural logarithm.",
  log2: "Base-2 logarithm.",
  log10: "Base-10 logarithm.",
  floor: "Rounds down to a whole number.",
  ceil: "Rounds up to a whole number.",
  round: "Rounds to the nearest whole number, halves away from zero.",
  trunc: "Drops the fraction, rounding toward zero.",
  erf: "The error function.",
  rsqrt: "`1 / sqrt(x)`.",
  atan2: "The angle of the point (x, y), in radians: `atan2(y, x)`.",
  pow: "`pow(a, b)` is a raised to the power b.",
  copysign: "`copysign(a, b)` is a with the sign of b.",
  hypot: "`hypot(a, b)` is `sqrt(a*a + b*b)`, without overflow.",
  fmod: "`fmod(a, b)` is the remainder of a / b with the sign of a.",
  fma: "`fma(a, b, c)` is `a * b + c` rounded once.",
};
const MATH_SIG = { atan2: "atan2(y, x)", pow: "pow(a, b)", copysign: "copysign(a, b)", hypot: "hypot(a, b)", fmod: "fmod(a, b)", fma: "fma(a, b, c)" };

function loadBuiltins(file) {
  const lines = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n").split("\n");
  const cards = new Map();
  let area = "";
  let header = null;
  for (const line of lines) {
    const h = /^## (.+)$/.exec(line);
    if (h) {
      area = h[1].trim();
      header = null;
      continue;
    }
    if (!line.startsWith("|")) {
      header = null;
      continue;
    }
    const cells = splitRow(line);
    if (!header) {
      header = cells.map((c) => c.toLowerCase());
      continue;
    }
    if (cells.every((c) => /^-+$/.test(c))) continue;
    const col = (name) => {
      const i = header.indexOf(name);
      return i >= 0 ? cells[i] ?? "" : "";
    };
    const builtinCell = col("built-in");
    if (!builtinCell || area === "Built-ins in GPU code") continue;
    const resultCell = col("result");
    const notes = col("notes");
    const order = col("order");
    const names = namesInCell(builtinCell);
    // "`i64`, `*T`" beside ".len, .ptr" gives one result per name.
    const resultParts = resultCell.split(/,\s*/);
    const perName = names.length > 1 && resultParts.length === names.length && resultParts.every((p) => /^`[^`]+`$/.test(p));
    names.forEach(({ name, sig }, k) => {
      const key = `${name} ${area}`;
      if (cards.has(key)) return;
      const result = (perName ? resultParts[k] : resultCell).replace(/`/g, "");
      let desc = notes || (builtinCell.includes(",") ? builtinCell.replace(/`[^`]*`,?\s*/g, "").trim() : "");
      if (MATH[name] && (/^See below/.test(desc) || area === "Math")) desc = MATH[name] + (notes && !/^See below/.test(notes) ? " " + notes : "");
      if (MATH_SIG[name]) sig = MATH_SIG[name];
      cards.set(key, {
        name,
        kind: "builtin",
        sig,
        result: result || "",
        area,
        desc: renderInline(firstSentence(desc)),
        descText: inlineText(firstSentence(desc)),
        more: renderInline(desc + (order ? ` Memory order: ${order}.` : "")),
        doc: `https://github.com/CodeAdopter/Snail/blob/main/docs/builtins.md#${area.toLowerCase().replace(/[^a-z0-9 -]/g, "").replace(/ /g, "-")}`,
      });
    });
  }
  return [...cards.values()];
}

// keywords.md: "## name" then "syntax:", "desc:" and optional "entry:" lines.
function loadKeywords(file) {
  if (!fs.existsSync(file)) return [];
  const lines = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n").split("\n");
  const cards = [];
  let cur = null;
  for (const line of lines) {
    const h = /^## (.+)$/.exec(line);
    if (h) {
      cur = { name: h[1].trim(), kind: "keyword", sig: "", desc: "", area: "Keywords" };
      cards.push(cur);
      continue;
    }
    const kv = /^([a-z]+):\s*(.*)$/.exec(line);
    if (cur && kv) {
      if (kv[1] === "syntax") cur.sig = kv[2];
      else if (kv[1] === "desc") {
        cur.desc = renderInline(kv[2]);
        cur.descText = inlineText(kv[2]);
        cur.more = cur.desc;
      } else if (kv[1] === "entry") cur.entry = kv[2];
      else if (kv[1] === "area") cur.area = kv[2];
    }
  }
  return cards;
}

function loadLinks(file) {
  const map = new Map();
  if (!fs.existsSync(file)) return map;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = /^([A-Za-z_][A-Za-z0-9_]*):\s*([a-z0-9-]+)\s*$/.exec(line.trim());
    if (m) map.set(m[1], m[2]);
  }
  return map;
}

// examples.md: one example program per builtin, so each card can show the builtin in use.
//
//   ## parse_int                  the names this example shows; "## min, max" serves both cards
//   One optional sentence about it.
//   ```snail                      one runnable block, with the fence attributes of AUTHORING.md
//
// The build runs every block like any other, so the example on a card has really run.
export function loadExamples(file, parseFenceInfo) {
  if (!fs.existsSync(file)) return [];
  const rel = path.relative(process.cwd(), file).replaceAll("\\", "/");
  const lines = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n").split("\n");
  const fail = (line, msg) => {
    const e = new Error(`${rel}:${line}: ${msg}`);
    e.file = rel;
    throw e;
  };
  const out = [];
  let cur = null;
  const finish = () => {
    if (cur && !cur.code) fail(cur.line, `the example for ${cur.names.join(", ")} has no snail block`);
    if (cur) out.push(cur);
    cur = null;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const h = /^## (.+)$/.exec(line);
    if (h) {
      finish();
      cur = { names: h[1].split(",").map((s) => s.trim()).filter(Boolean), line: i + 1, note: "", file: rel };
      continue;
    }
    if (line.startsWith("# ") || !cur || !line.trim()) continue;
    if (line.startsWith("```")) {
      if (cur.code) fail(i + 1, `the example for ${cur.names.join(", ")} has a second block`);
      const [lang, ...rest] = line.slice(3).trim().split(" ");
      if (lang !== "snail") fail(i + 1, "an example is a ```snail block");
      const start = i + 1;
      const code = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) code.push(lines[i++]);
      if (i >= lines.length) fail(start, "code fence is not closed");
      cur.code = code.join("\n");
      cur.codeLine = start;
      cur.mode = "run";
      for (const [key, value] of parseFenceInfo(rest.join(" "), (m) => fail(start, m))) {
        if (["run", "panics", "check", "error"].includes(key) && value === true) cur.mode = key;
        else if (key === "lib") cur.lib = value;
        else if (key === "args") cur.args = value.split(" ").filter(Boolean);
        else if (key === "stdin") cur.stdin = value;
        else if (key === "exit") cur.exit = Number(value);
        else fail(start, `unknown attribute '${key}' on an example`);
      }
      if (!/\bfn main\(/.test(cur.code)) fail(start, "an example is a whole program with fn main()");
      if (cur.code.includes("\t")) fail(start, "code contains a tab; Snail indents with spaces only");
      continue;
    }
    if (cur.code) fail(i + 1, "text after an example's block belongs before it");
    cur.note += (cur.note ? " " : "") + line.trim();
  }
  finish();
  return out.map((x) => ({ ...x, noteHtml: x.note ? renderInline(x.note) : "" }));
}

export function loadReference(dir) {
  if (!fs.existsSync(dir)) return [];
  const builtins = fs.existsSync(path.join(dir, "builtins.md")) ? loadBuiltins(path.join(dir, "builtins.md")) : [];
  const keywords = loadKeywords(path.join(dir, "keywords.md"));
  const links = loadLinks(path.join(dir, "links.md"));
  const all = [...keywords, ...builtins.filter((b) => !keywords.some((k) => k.name === b.name))];
  // A name may have several cards (`pop` is a list method and a bit member); the panel shows them
  // together. The links file names the list meaning, so bit members link to the bits entry.
  for (const card of all) {
    if (card.entry) continue;
    if (card.area === "Integers and bits" && ["pop", "count", "first", "last"].includes(card.name)) card.entry = "bitwise-operators";
    else if (links.has(card.name)) card.entry = links.get(card.name);
  }
  return all;
}
