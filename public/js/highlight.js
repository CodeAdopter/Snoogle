// Syntax highlighting for Snail, TOML and shell snippets, as HTML strings.
//
// Shared by the browser and the build (which prerenders entry pages), so it touches no DOM.
// `isHit(word)` marks the identifiers a search matched; lines holding one are flagged too.

const KEYWORDS = new Set(
  "if elif else match for while loop break continue return defer with and or not in ref fn let var const struct union enum packed type extend static extern use init as new".split(" "),
);
const CONSTANTS = new Set(["true", "false", "null", "undefined", "self"]);

// Words that are keywords only in their place, and ordinary names elsewhere (`for step in 0..5`).
function contextualKeyword(w, before, after) {
  switch (w) {
    case "private":
      return before.trim() === "" && /^ +(?:fn|struct|enum|union|packed|type|const|var|let|static|extern)\b/.test(after);
    case "test":
    case "fuzz":
      return before === "" && /^ +"/.test(after);
    case "yield":
      return /^\s*$|:\s*$/.test(before) && /^ +\S/.test(after);
    case "step":
    case "reverse":
    case "where":
      return /^\s*for\b.*\bin\b/.test(before);
    case "is":
      return /[A-Za-z0-9_\]] +$/.test(before) && /^ +[A-Za-z_]/.test(after);
    default:
      return false;
  }
}
const TYPES = new Set("i8 i16 i32 i64 u8 u16 u32 u64 int bool f16 bf16 f32 f64 str cstr void".split(" "));
const BUILTINS = new Set(
  `print write format flush parse_int parse_float parse_hex str read_line arg_count arg min max abs clamp
   sqrt sin cos tan asin acos atan atan2 sinh cosh tanh exp exp2 log log2 log10 pow floor ceil round trunc
   fma copysign hypot fmod erf rsqrt fast_exp fast_exp2 fast_log fast_log2 fast_sin fast_cos fast_tanh
   fast_rsqrt now_ms now_ns cycles sleep_ms cpu_count pin prefetch alloc alloc_large free free_large
   large_pages copy zero sizeof alignof offsetof assert static_assert panic exit unreachable likely unlikely
   spawn join lock unlock atomic_load atomic_store atomic_add atomic_or atomic_and atomic_xor atomic_swap
   atomic_cas atomic_min atomic_max atomic_load_acquire atomic_store_release atomic_fence pext pdep has_pext
   mul_high dot4 wrapping_add wrapping_sub wrapping_mul checked_add checked_sub checked_mul embed shader
   build_date version cpu_variant gpu_code gpu_args gpu_arch caller fields hot_point hot_message hot_reply`.split(/\s+/),
);
const VECTOR_TYPE = /^(?:i8|i16|i32|i64|u8|u16|u32|u64|f16|bf16|f32|f64)x(?:2|4|8|16|32|64)$/;

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

class Out {
  constructor(isHit) {
    this.isHit = isHit;
    this.lines = [[]];
    this.hitLines = new Set();
  }
  push(cls, text, word) {
    // Text may span lines (it never does for Snail tokens, but stays safe for others).
    const parts = text.split("\n");
    parts.forEach((part, i) => {
      if (i > 0) this.lines.push([]);
      if (!part) return;
      let html = cls ? `<span class="t-${cls}">${esc(part)}</span>` : esc(part);
      if (word && this.isHit && this.isHit(word)) {
        html = `<mark class="hit">${html}</mark>`;
        this.hitLines.add(this.lines.length - 1);
      }
      this.lines.at(-1).push(html);
    });
  }
  result() {
    return { lines: this.lines.map((l) => l.join("")), hitLines: this.hitLines };
  }
}

// Reads a string literal starting at s[i] === '"' and emits its parts. Returns the index after it.
function snailString(s, i, out) {
  let j = i + 1;
  let text = '"';
  const flush = () => {
    if (text) out.push("str", text);
    text = "";
  };
  while (j < s.length && s[j] !== '"' && s[j] !== "\n") {
    const c = s[j];
    if (c === "\\" && j + 1 < s.length) {
      flush();
      out.push("esc", s.slice(j, j + 2));
      j += 2;
    } else if ((c === "{" && s[j + 1] === "{") || (c === "}" && s[j + 1] === "}")) {
      flush();
      out.push("esc", s.slice(j, j + 2));
      j += 2;
    } else if (c === "{") {
      // An interpolated value: code up to the matching }, then an optional :format spec.
      let depth = 0;
      let k = j + 1;
      let specAt = -1;
      let inStr = false;
      for (; k < s.length && s[k] !== "\n"; k++) {
        const d = s[k];
        if (inStr) {
          if (d === "\\") k++;
          else if (d === '"') inStr = false;
          continue;
        }
        if (d === '"') inStr = true;
        else if (d === "(" || d === "[" || d === "{") depth++;
        else if (d === ")" || d === "]") depth--;
        else if (d === "}") {
          if (depth === 0) break;
          depth--;
        } else if (d === ":" && depth === 0 && specAt < 0 && /^:[-+0 ]*[0-9]*(?:\.[0-9]*)?[a-zA-Z]*\}/.test(s.slice(k))) specAt = k;
      }
      flush();
      out.push("interp", "{");
      const code = s.slice(j + 1, specAt >= 0 ? specAt : k);
      snailCode(code, out);
      if (specAt >= 0) out.push("spec", s.slice(specAt, k));
      if (s[k] === "}") out.push("interp", "}");
      j = k + 1;
    } else {
      text += c;
      j++;
    }
  }
  if (s[j] === '"') {
    text += '"';
    j++;
  }
  flush();
  return j;
}

function snailCode(s, out) {
  let i = 0;
  let prevWord = "";
  while (i < s.length) {
    const c = s[i];
    if (c === "#") {
      const end = s.indexOf("\n", i);
      const stop = end < 0 ? s.length : end;
      out.push("com", s.slice(i, stop));
      i = stop;
      continue;
    }
    if (c === "\n" || c === " ") {
      let j = i;
      while (j < s.length && (s[j] === " " || s[j] === "\n")) j++;
      out.push("", s.slice(i, j));
      i = j;
      continue;
    }
    if (c === '"') {
      i = snailString(s, i, out);
      prevWord = "";
      continue;
    }
    if (c === "'") {
      const m = /^'(?:\\.|[^'\\])'/.exec(s.slice(i));
      if (m) {
        out.push("chr", m[0]);
        i += m[0].length;
        continue;
      }
    }
    if (c === "@") {
      const m = /^@[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i));
      if (m) {
        out.push("attr", m[0], m[0].slice(1));
        i += m[0].length;
        continue;
      }
    }
    if (/[0-9]/.test(c)) {
      const m = /^(?:0[xX][0-9A-Fa-f_]+|0[bB][01_]+|[0-9][0-9_]*(?:\.[0-9][0-9_]*)?(?:[eE][+-]?[0-9]+)?)/.exec(s.slice(i));
      out.push("num", m[0]);
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i));
      const w = m[0];
      const after = s.slice(i + w.length);
      const calls = /^\s*(?:\[[^\]\n]*\]\s*)?\(/.test(after);
      const before = s.slice(s.lastIndexOf("\n", i - 1) + 1, i);
      const rest = after.split("\n", 1)[0];
      let cls = "id";
      if (KEYWORDS.has(w) && !(prevWord === "." )) cls = "kw";
      else if (prevWord !== "." && contextualKeyword(w, before, rest)) cls = "kw";
      else if (w === "seq" && after.startsWith("[")) cls = "ty";
      else if (CONSTANTS.has(w)) cls = "const";
      else if (TYPES.has(w) || VECTOR_TYPE.test(w)) cls = "ty";
      else if (prevWord === "fn") cls = "def";
      else if (BUILTINS.has(w) && calls && prevWord !== ".") cls = "bi";
      else if (/^[A-Z]/.test(w)) cls = "Ty";
      else if (calls) cls = "call";
      else if (prevWord === ".") cls = "mem";
      out.push(cls, w, w);
      prevWord = w;
      i += w.length;
      continue;
    }
    const op = /^(?:->|\.\.|<<=|>>=|[-+*/%&|^]=|<<|>>|==|!=|<=|>=|[-+*/%&|^~<>=?:!])/.exec(s.slice(i));
    if (op) {
      out.push("op", op[0]);
      i += op[0].length;
      prevWord = "";
      continue;
    }
    out.push("p", c);
    prevWord = c === "." ? "." : "";
    i++;
  }
}

function tomlCode(s, out) {
  for (const [n, line] of s.split("\n").entries()) {
    if (n > 0) out.push("", "\n");
    const m = /^(\s*)([A-Za-z_][A-Za-z0-9_.-]*)(\s*=\s*)(.*)$/.exec(line);
    if (/^\s*#/.test(line)) out.push("com", line);
    else if (/^\s*\[.*\]\s*$/.test(line)) out.push("kw", line);
    else if (m) {
      out.push("", m[1]);
      out.push("def", m[2], m[2]);
      out.push("op", m[3]);
      tomlValue(m[4], out);
    } else out.push("", line);
  }
}

function tomlValue(v, out) {
  const re = /"(?:\\.|[^"\\])*"|#.*$|-?\d[\d_.]*|true|false|[^"#\d]+/g;
  for (const m of v.match(re) ?? []) {
    if (m.startsWith('"')) out.push("str", m);
    else if (m.startsWith("#")) out.push("com", m);
    else if (/^(true|false)$/.test(m)) out.push("const", m);
    else if (/^-?\d/.test(m)) out.push("num", m);
    else out.push("", m);
  }
}

function shellCode(s, out) {
  for (const [n, line] of s.split("\n").entries()) {
    if (n > 0) out.push("", "\n");
    const hash = line.search(/(^|\s)#/);
    const code = hash >= 0 ? line.slice(0, hash) : line;
    const comment = hash >= 0 ? line.slice(hash) : "";
    let first = true;
    for (const m of code.match(/\s+|"[^"]*"|\S+/g) ?? []) {
      if (/^\s+$/.test(m)) out.push("", m);
      else if (first) {
        out.push("call", m, m);
        first = false;
      } else if (/^-/.test(m)) out.push("attr", m);
      else if (/^"/.test(m)) out.push("str", m);
      else out.push("", m, m);
    }
    if (comment) out.push("com", comment);
  }
}

// Returns { lines: [html...], hitLines: Set<line index> }.
export function highlight(code, lang, isHit = null) {
  const out = new Out(isHit);
  if (lang === "snail") snailCode(code, out);
  else if (lang === "toml") tomlCode(code, out);
  else if (lang === "shell") shellCode(code, out);
  else out.push("", code);
  return out.result();
}
