// Snoogle's search engine. It runs entirely in the browser, on every keystroke.
//
// Each entry is indexed by field (title, ask phrases, tags, prose, code names), and a query is
// scored per word: the word itself, its synonyms, and, for the word still being typed, every
// indexed word it is the start of. Words that match nothing are corrected to the nearest indexed
// word. Entries that match every word of the query, or contain it as a phrase, rank first.
//
// The index is inverted: each term keeps the list of entries that contain it, so a query costs
// what its words match, not what the whole collection holds.
//
// Nothing here knows about Snail: the vocabulary comes from lexicon.js and the content.

const FIELDS = ["title", "ask", "tags", "summary", "cat", "idents", "text"];
const FIELD_WEIGHTS = [5, 4.5, 3.5, 2, 1.2, 1.5, 0.8];

const TOKEN_RE = /[a-z0-9_]+|\[\.\.\]|\.\.|->|[+\-*/%&|^<>!=]=|<<|>>|\?/g;

export function tokenize(text) {
  return (text.toLowerCase().match(TOKEN_RE) ?? []);
}

// ---- Words ---------------------------------------------------------------------------------

function makeLemmatizer(rawVocab) {
  const cache = new Map();
  return function lemma(t) {
    let out = cache.get(t);
    if (out !== undefined) return out;
    out = t;
    if (t.length > 3 && /^[a-z]+$/.test(t)) {
      const cands = [];
      if (t.endsWith("ies")) cands.push(t.slice(0, -3) + "y");
      if (t.endsWith("es")) cands.push(t.slice(0, -2));
      if (t.endsWith("s") && !t.endsWith("ss")) cands.push(t.slice(0, -1));
      if (t.endsWith("ing") && t.length > 5) {
        const b = t.slice(0, -3);
        cands.push(b, b + "e");
        if (/([^aeiou])\1$/.test(b)) cands.push(b.slice(0, -1));
      }
      if (t.endsWith("ed") && t.length > 4) {
        const b = t.slice(0, -2);
        cands.push(b, t.slice(0, -1));
        if (/([^aeiou])\1$/.test(b)) cands.push(b.slice(0, -1));
      }
      const hit = cands.find((c) => c.length >= 2 && rawVocab.has(c));
      if (hit) out = hit;
      else if (t.endsWith("s") && !/(ss|us|is|os)$/.test(t)) out = t.slice(0, -1);
    }
    cache.set(t, out);
    return out;
  };
}

// Damerau-Levenshtein distance, giving up once it must exceed `max`. Three rows are enough: the
// transposition step looks two rows back.
function editDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const n = b.length;
  let prev2 = new Array(n + 1).fill(0);
  let prev = new Array(n + 1);
  let row = new Array(n + 1).fill(0);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    row[0] = i;
    let rowMin = Infinity;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      row[j] = v;
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    [prev2, prev, row] = [prev, row, prev2];
  }
  return prev[n];
}

// First position in a sorted array of strings whose item is >= key.
function lowerBound(sorted, key, at = (x) => x) {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (at(sorted[mid]) < key) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// The `cap` largest numbers pushed so far, with the smallest of them on top.
class MinHeap {
  items = [];
  get size() {
    return this.items.length;
  }
  get min() {
    return this.items[0];
  }
  push(x, cap) {
    const h = this.items;
    if (h.length >= cap) {
      if (x <= h[0]) return;
      h[0] = x;
      this.#down(0);
      return;
    }
    h.push(x);
    for (let i = h.length - 1; i > 0; ) {
      const parent = (i - 1) >> 1;
      if (h[parent] <= h[i]) break;
      [h[parent], h[i]] = [h[i], h[parent]];
      i = parent;
    }
  }
  #down(i) {
    const h = this.items;
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      let m = i;
      if (l < h.length && h[l] < h[m]) m = l;
      if (r < h.length && h[r] < h[m]) m = r;
      if (m === i) return;
      [h[m], h[i]] = [h[i], h[m]];
      i = m;
    }
  }
}

// ---- Index ---------------------------------------------------------------------------------

export function createIndex(data, lexicon) {
  const entries = data.entries;
  const N = entries.length;

  // Words as written, so the lemmatizer only strips an ending when the stem is a real word here.
  const rawVocab = new Set(lexicon.stopwords);
  const catTokens = new Map();
  const fieldTokens = entries.map((e) => {
    if (!catTokens.has(e.categoryLabel)) catTokens.set(e.categoryLabel, tokenize(e.categoryLabel));
    const f = [
      tokenize(e.title),
      e.ask.flatMap(tokenize),
      e.tags.flatMap(tokenize),
      tokenize(e.summaryText),
      catTokens.get(e.categoryLabel),
      e.idents.map((s) => s.toLowerCase().replace(/^@/, "")),
      tokenize(e.text),
    ];
    for (const list of f) for (const t of list) rawVocab.add(t);
    return f;
  });
  const lemma = makeLemmatizer(rawVocab);

  // Postings: for every term, the entries that hold it (in entry order) and its weight in each.
  const termId = new Map();
  const postDocs = [];
  const postWeights = [];
  const tf = new Map();
  const weights = new Map();
  for (let i = 0; i < N; i++) {
    weights.clear();
    const f = fieldTokens[i];
    for (let k = 0; k < FIELDS.length; k++) {
      tf.clear();
      for (const t of f[k]) {
        const l = lemma(t);
        tf.set(l, (tf.get(l) ?? 0) + 1);
        // parse_int also answers to "parse" and "int", more weakly.
        if (t.includes("_")) for (const part of t.split("_")) if (part.length > 1) tf.set(lemma(part), (tf.get(lemma(part)) ?? 0) + 0.4);
      }
      for (const [term, n] of tf) {
        const sat = Math.min(n, 1) * (1 + 0.2 * Math.log(Math.max(n, 1)));
        weights.set(term, (weights.get(term) ?? 0) + FIELD_WEIGHTS[k] * sat);
      }
    }
    for (const [term, w] of weights) {
      let id = termId.get(term);
      if (id === undefined) {
        id = postDocs.length;
        termId.set(term, id);
        postDocs.push([]);
        postWeights.push([]);
      }
      postDocs[id].push(i);
      postWeights[id].push(w);
    }
  }
  const idf = postDocs.map((docs) => Math.log(1 + (N - docs.length + 0.5) / (docs.length + 0.5)));
  const terms = [...termId.keys()].sort();

  // Terms by length, for spelling correction, each list in sorted order.
  const termsByLength = [];
  for (const t of terms) (termsByLength[t.length] ??= []).push(t);

  // Phrases offered as ghost completions: every ask phrase and title, lower case, sorted so the
  // phrases that start with what is typed sit together. `pos` keeps the content's order for ties.
  const phrases = [];
  entries.forEach((e, i) => {
    const seen = new Set();
    for (const p of [...e.ask, e.title]) {
      const lower = p.toLowerCase().replace(/[?.]+$/, "").trim();
      if (!seen.has(lower)) phrases.push({ text: lower, entry: i, primary: seen.size === 0, pos: phrases.length });
      seen.add(lower);
    }
  });
  phrases.sort((a, b) => (a.text < b.text ? -1 : a.text > b.text ? 1 : a.pos - b.pos));

  // Quick-reference cards by name.
  const cards = new Map();
  for (const c of data.reference ?? []) {
    const k = c.name.toLowerCase();
    if (!cards.has(k)) cards.set(k, []);
    cards.get(k).push(c);
  }

  return {
    data,
    entries,
    termId,
    postDocs,
    postWeights,
    idf,
    terms,
    termsByLength,
    lemma,
    lexicon,
    phrases,
    cards,
    info: new Array(N),
    byId: new Map(entries.map((e, i) => [e.id, i])),
  };
}

const dfOf = (index, term) => {
  const id = index.termId.get(term);
  return id === undefined ? 0 : index.postDocs[id].length;
};

// What ranking needs to know about an entry beyond its terms, worked out the first time the
// entry matches a query.
function docInfo(index, i) {
  let d = index.info[i];
  if (d) return d;
  const { lexicon, lemma } = index;
  const e = index.entries[i];
  const norm = (s) => tokenize(s).filter((t) => !lexicon.stopwords.has(t)).map((t) => lexicon.canonical(lemma(t))).join(" ");
  // The title's subject: "Define a struct" is about struct, not about define.
  const lead = tokenize(e.title).find((t) => !lexicon.stopwords.has(t) && !lexicon.genericVerbs.has(t));
  d = index.info[i] = {
    phraseNorms: [e.title, ...e.ask].map(norm).filter(Boolean),
    lead: lead ? lemma(lead) : "",
    askLower: e.ask.map((a) => a.toLowerCase()),
  };
  return d;
}

// Whether entry `doc` holds `term`: a binary search of the term's postings.
function holds(index, term, doc) {
  const id = index.termId.get(term);
  if (id === undefined) return false;
  const docs = index.postDocs[id];
  const at = lowerBound(docs, doc);
  return docs[at] === doc;
}

function prefixTerms(index, prefix, limit) {
  const { terms } = index;
  const out = [];
  for (let i = lowerBound(terms, prefix); i < terms.length && terms[i].startsWith(prefix); i++) if (terms[i] !== prefix) out.push(terms[i]);
  out.sort((a, b) => a.length - b.length || dfOf(index, b) - dfOf(index, a));
  return out.slice(0, limit);
}

function fuzzyTerms(index, word) {
  const max = word.length >= 7 ? 2 : 1;
  const found = [];
  for (let len = Math.max(1, word.length - max); len <= word.length + max; len++) {
    for (const t of index.termsByLength[len] ?? []) {
      if (!/^[a-z]/.test(t)) continue;
      const d = editDistance(word, t, max);
      if (d <= max) found.push({ term: t, d });
    }
  }
  found.sort((a, b) => a.d - b.d || dfOf(index, b.term) - dfOf(index, a.term) || (a.term < b.term ? -1 : 1));
  return found.slice(0, 4);
}

// Splits "How do I reverse a str" into the question opener and the rest.
export function splitQuestion(query, lexicon) {
  const lower = query.toLowerCase();
  for (const p of lexicon.questionPrefixes) {
    if (lower.startsWith(p + " ")) return { opener: query.slice(0, p.length + 1), rest: query.slice(p.length + 1) };
  }
  return { opener: "", rest: query };
}

// ---- Queries -------------------------------------------------------------------------------

function analyze(index, query) {
  const { lemma, lexicon, termId } = index;
  const partial = query.length > 0 && !/\s$/.test(query);
  const tokens = tokenize(query);
  const corrections = [];
  const words = tokens.map((t, i) => {
    const last = partial && i === tokens.length - 1;
    const stop = lexicon.stopwords.has(t);
    const variants = new Map();
    const add = (term, w) => {
      if (termId.has(term) && (variants.get(term) ?? 0) < w) variants.set(term, w);
    };
    const l = lemma(t);
    add(l, 1);
    add(t, 1);
    for (const base of new Set([t, l])) {
      const syn = lexicon.synonymsOf(base);
      if (syn) for (const [s, w] of syn) add(lemma(s), w * 0.85);
    }
    let prefixed = false;
    if (last && t.length >= 2 && /^[a-z0-9_]+$/.test(t)) {
      // A word that is already complete ("list") is probably meant as itself, so its longer
      // completions ("list_dir") count for less than those of a fragment ("rev").
      const complete = termId.has(l) || termId.has(t);
      for (const term of prefixTerms(index, t, 14)) {
        add(term, (complete ? 0.55 : 0.9) * Math.sqrt(t.length / term.length));
        prefixed = true;
      }
    }
    if (!stop && !termId.has(l) && !termId.has(t) && !prefixed && t.length >= 4 && /^[a-z]+$/.test(t)) {
      const fuzzy = fuzzyTerms(index, t);
      for (const f of fuzzy) add(f.term, f.d === 1 ? 0.75 : 0.55);
      if (fuzzy.length) corrections.push({ from: t, to: fuzzy[0].term });
    }
    return { raw: t, lemma: l, stop, last, variants };
  });
  return { words, corrections, partial };
}

export function search(index, query, { limit = 40 } = {}) {
  const started = performance.now();
  const q = query.trim().length ? query : "";
  const { words, corrections } = analyze(index, q);
  const meaningful = words.filter((w) => !w.stop);
  const effective = meaningful.length ? meaningful : words;
  const { opener, rest } = splitQuestion(q, index.lexicon);
  const restLower = rest.toLowerCase().trim();
  const qNorm = effective.map((w) => index.lexicon.canonical(w.lemma)).join(" ");

  const results = [];
  if (effective.length) {
    // Each word scores an entry by its best variant there; the entry's score adds up its words.
    const N = index.entries.length;
    const total = new Float64Array(N);
    const matched = new Uint16Array(N);
    const best = new Float64Array(N);
    const stamp = new Int32Array(N);
    const isCandidate = new Uint8Array(N);
    const candidates = [];
    words.forEach((w, wi) => {
      const tag = wi + 1;
      const touched = [];
      for (const [term, weight] of w.variants) {
        const id = index.termId.get(term);
        const docs = index.postDocs[id];
        const ws = index.postWeights[id];
        const idf = index.idf[id];
        for (let p = 0; p < docs.length; p++) {
          const d = docs[p];
          const s = ws[p] * weight * idf;
          if (stamp[d] !== tag) {
            stamp[d] = tag;
            best[d] = 0;
            touched.push(d);
          }
          if (s > best[d]) best[d] = s;
        }
      }
      const important = !w.stop || !meaningful.length;
      for (const d of touched) {
        if (!isCandidate[d]) {
          isCandidate[d] = 1;
          candidates.push(d);
        }
        total[d] += best[d] * (important ? 1 : 0.12);
        if (important && best[d] > 0) matched[d]++;
      }
    });
    // Entries that match only part of the query count for less.
    const base = best;
    for (const i of candidates) {
      const coverage = matched[i] / effective.length;
      base[i] = total[i] * (0.3 + 0.7 * coverage * coverage);
    }
    // The phrase boosts below cost the most, so entries are boosted from the best base score down,
    // and the walk stops once no entry left could be kept even with every boost: when it would fall
    // under the cut from the top score, or under the last of `limit` answers already sure to stay.
    candidates.sort((a, b) => base[b] - base[a] || a - b);
    const maxBoost = 2.4 * 1.25 * 1.2 * (1 + 1e-9);
    const keepAtLeast = Math.max(limit, 3);
    const sure = new MinHeap();
    let topScore = 0;
    for (const i of candidates) {
      const bound = base[i] * maxBoost;
      if (bound < topScore * 0.07 || (sure.size >= keepAtLeast && bound < sure.min)) break;
      if (total[i] <= 0) continue;
      const doc = docInfo(index, i);
      const coverage = matched[i] / effective.length;
      let score = base[i];
      if (qNorm.length > 2) {
        if (doc.phraseNorms.some((p) => p === qNorm)) score *= 2.4;
        else if (doc.phraseNorms.some((p) => (" " + p + " ").includes(" " + qNorm + " ") || (words.at(-1)?.last && p.startsWith(qNorm)))) score *= 1.5;
      }
      if (restLower.length >= 3 && doc.askLower.some((a) => a.startsWith(restLower))) score *= 1.25;
      // "Print to the console" is the answer to "print" more than "Custom printing with @display".
      if (doc.lead && effective.some((w) => w.lemma === doc.lead)) score *= 1.2;
      results.push({ entry: index.entries[i], doc: i, score, coverage });
      if (score > topScore) topScore = score;
      if (effective.length < 2 || coverage >= 0.5) sure.push(score, keepAtLeast);
    }
  }
  // Content order breaks ties.
  results.sort((a, b) => b.score - a.score || a.doc - b.doc);
  // Keep answers within reach of the best one. A phrase match can tower over the rest, so related
  // answers that cover most of the query stay even when their score is far below.
  const top = results[0]?.score ?? 0;
  const strong = results.filter((r) => r.score >= top * 0.07 && (effective.length < 2 || r.coverage >= 0.5));
  const kept = (strong.length >= 3 ? strong : results.filter((r) => r.score >= top * 0.07)).slice(0, limit);
  // The terms each kept answer matched, to mark in its text. Only meaningful words are marked;
  // "do" and "i" would light up everywhere.
  for (const r of kept) {
    r.hits = new Set();
    for (const w of words) {
      if (w.stop && meaningful.length) continue;
      for (const [term] of w.variants) if (holds(index, term, r.doc)) r.hits.add(term);
    }
  }

  const corrected = corrections.length
    ? corrections.reduce((s, c) => s.replace(new RegExp(`\\b${c.from}\\b`, "i"), c.to), q)
    : null;

  return {
    query: q,
    opener,
    rest,
    words,
    results: kept,
    total: kept.length,
    corrected,
    ghost: ghostFor(index, q, kept),
    cards: cardsFor(index, words, kept),
    ms: performance.now() - started,
  };
}

// The rest of the phrase the person is most likely typing, shown greyed out after the cursor.
function ghostFor(index, query, results) {
  if (!query || /\s{2,}$/.test(query)) return "";
  const lower = query.toLowerCase();
  const { opener, rest } = splitQuestion(query, index.lexicon);
  const restLower = rest.toLowerCase();
  // "ho" or "how d" completes to the opener and a favourite question.
  const how = "how do i ";
  if (!opener && how.startsWith(lower) && lower.length >= 2) {
    return how.slice(lower.length) + index.lexicon.examples[0].slice(how.length);
  }
  if (restLower.trim().length < 2) return "";
  // Ask phrases are written as tasks ("slice an array"), so they complete "how do I ..." well and
  // "what is a ..." badly.
  if (/^(what|which|why|where|when)\b/i.test(opener)) return "";
  const rank = new Map(results.map((r, i) => [r.entry.id, i]));
  const { phrases } = index;
  let best = null;
  let bestKey = Infinity;
  for (let i = lowerBound(phrases, restLower, (p) => p.text); i < phrases.length && phrases[i].text.startsWith(restLower); i++) {
    const p = phrases[i];
    if (p.text.length <= restLower.length) continue;
    // Finish words and add words; don't glue symbols onto a finished word ("sleep" + "_ms").
    const next = p.text[restLower.length];
    if (!/[a-z0-9 ]/.test(next)) continue;
    const r = rank.get(index.entries[p.entry].id) ?? 500;
    const key = r * 1000 + (p.primary ? 0 : 100) + p.text.length;
    if (key < bestKey || (key === bestKey && p.pos < best.pos)) {
      bestKey = key;
      best = p;
    }
  }
  return best ? best.text.slice(restLower.length) : "";
}

// Quick-reference cards for a word of the query that names a builtin or keyword.
function cardsFor(index, words, results) {
  const meaningful = words.filter((w) => !w.stop);
  const topIdents = new Set((results[0]?.entry.idents ?? []).map((s) => s.toLowerCase()));
  // A card shows when its name is unmistakable (parse_int), is nearly the whole query ("print",
  // "for loop"), or appears in the top answer's code. "loop through an array" is answered with
  // `for`, so the `loop` keyword card would mislead there.
  // Names that are also everyday English ("check if", "write a method") need more than presence:
  // the word alone, or a word that shows it is meant as code.
  const codeWord = /^(keyword|statement|builtin|syntax|loop|block|operator|bits?|clause|expression)$/;
  const codeish = (w) => {
    const i = words.indexOf(w);
    return codeWord.test(words[i - 1]?.raw ?? "") || codeWord.test(words[i + 1]?.raw ?? "");
  };
  const candidates = meaningful.filter((w) => {
    if (!index.cards.has(w.raw)) return false;
    if (index.lexicon.everydayNames.has(w.raw)) return meaningful.length === 1 || codeish(w);
    return w.raw.includes("_") || meaningful.length <= 2 || topIdents.has(w.raw);
  });
  if (!candidates.length) return null;
  // Prefer an exact, complete name (parse_int over "int"), then one the top result uses.
  candidates.sort((a, b) => {
    const score = (w) => (w.raw.includes("_") ? 4 : 0) + (topIdents.has(w.raw) ? 2 : 0) + (w.last ? 0 : 1) + w.raw.length / 100;
    return score(b) - score(a);
  });
  const name = candidates[0].raw;
  const list = [...index.cards.get(name)];
  const rank = (c) => (c.kind === "keyword" ? 0 : c.area === "Lists, slices and arrays" ? 1 : 2);
  list.sort((a, b) => rank(a) - rank(b));
  return { name, cards: list };
}

// Whether a word of displayed text or code was one the query matched, for highlighting.
export function matcherFor(index, result, words) {
  const hits = result?.hits ?? new Set();
  const raw = new Set(words.filter((w) => !w.stop).map((w) => w.raw));
  const prefixes = words.filter((w) => w.last && !w.stop && w.raw.length >= 2).map((w) => w.raw);
  return (word) => {
    const lower = word.toLowerCase();
    if (raw.has(lower) || hits.has(lower)) return true;
    const l = index.lemma(lower);
    if (hits.has(l)) return true;
    return prefixes.some((p) => lower.startsWith(p) && lower.length > p.length);
  };
}
