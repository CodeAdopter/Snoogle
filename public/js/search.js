// Snoogle's search engine. It runs entirely in the browser, on every keystroke.
//
// Each entry is indexed by field (title, ask phrases, tags, prose, code names), and a query is
// scored per word: the word itself, its synonyms, and, for the word still being typed, every
// indexed word it is the start of. Words that match nothing are corrected to the nearest indexed
// word. Entries that match every word of the query, or contain it as a phrase, rank first.
//
// Nothing here knows about Snail: the vocabulary comes from lexicon.js and the content.

const FIELD_WEIGHTS = { title: 5, ask: 4.5, tags: 3.5, summary: 2, cat: 1.2, idents: 1.5, text: 0.8 };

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

// Damerau-Levenshtein distance, giving up once it must exceed `max`.
function editDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const rows = [];
  for (let i = 0; i <= a.length; i++) {
    rows.push(new Array(b.length + 1).fill(0));
    rows[i][0] = i;
  }
  for (let j = 0; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, rows[i - 2][j - 2] + 1);
      rows[i][j] = v;
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
  }
  return rows[a.length][b.length];
}

// ---- Index ---------------------------------------------------------------------------------

export function createIndex(data, lexicon) {
  const entries = data.entries;
  const rawVocab = new Set();
  const fieldTokens = entries.map((e) => {
    const f = {
      title: tokenize(e.title),
      ask: e.ask.flatMap(tokenize),
      tags: e.tags.flatMap(tokenize),
      summary: tokenize(e.summaryText),
      cat: tokenize(e.categoryLabel),
      idents: e.idents.map((s) => s.toLowerCase().replace(/^@/, "")),
      text: tokenize(e.text),
    };
    for (const list of Object.values(f)) for (const t of list) rawVocab.add(t);
    return f;
  });
  for (const w of lexicon.stopwords) rawVocab.add(w);
  const lemma = makeLemmatizer(rawVocab);

  const df = new Map();
  const docs = fieldTokens.map((f, i) => {
    const weights = new Map();
    for (const [field, tokens] of Object.entries(f)) {
      const tf = new Map();
      for (const t of tokens) {
        const l = lemma(t);
        tf.set(l, (tf.get(l) ?? 0) + 1);
        // parse_int also answers to "parse" and "int", more weakly.
        if (t.includes("_")) for (const part of t.split("_")) if (part.length > 1) tf.set(lemma(part), (tf.get(lemma(part)) ?? 0) + 0.4);
      }
      for (const [term, n] of tf) {
        const sat = Math.min(n, 1) * (1 + 0.2 * Math.log(Math.max(n, 1)));
        weights.set(term, (weights.get(term) ?? 0) + FIELD_WEIGHTS[field] * sat);
      }
    }
    for (const term of weights.keys()) df.set(term, (df.get(term) ?? 0) + 1);
    const e = entries[i];
    const norm = (s) => tokenize(s).filter((t) => !lexicon.stopwords.has(t)).map((t) => lexicon.canonical(lemma(t))).join(" ");
    // The title's subject: "Define a struct" is about struct, not about define.
    const lead = tokenize(e.title).find((t) => !lexicon.stopwords.has(t) && !lexicon.genericVerbs.has(t));
    return { weights, phraseNorms: [e.title, ...e.ask].map(norm).filter(Boolean), lead: lead ? lemma(lead) : "" };
  });

  const N = entries.length;
  const idf = new Map();
  for (const [term, n] of df) idf.set(term, Math.log(1 + (N - n + 0.5) / (n + 0.5)));
  const terms = [...df.keys()].sort();

  // Phrases offered as ghost completions: every ask phrase and title, lower case.
  const phrases = [];
  entries.forEach((e, i) => {
    const seen = new Set();
    for (const p of [...e.ask, e.title]) {
      const lower = p.toLowerCase().replace(/[?.]+$/, "").trim();
      if (!seen.has(lower)) phrases.push({ text: lower, entry: i, primary: seen.size === 0 });
      seen.add(lower);
    }
  });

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
    docs,
    df,
    idf,
    terms,
    lemma,
    lexicon,
    phrases,
    cards,
    byId: new Map(entries.map((e, i) => [e.id, i])),
  };
}

function prefixTerms(index, prefix, limit) {
  // Binary search for the first term >= prefix, then walk while terms start with it.
  const { terms } = index;
  let lo = 0;
  let hi = terms.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (terms[mid] < prefix) lo = mid + 1;
    else hi = mid;
  }
  const out = [];
  for (let i = lo; i < terms.length && terms[i].startsWith(prefix); i++) if (terms[i] !== prefix) out.push(terms[i]);
  out.sort((a, b) => a.length - b.length || (index.df.get(b) ?? 0) - (index.df.get(a) ?? 0));
  return out.slice(0, limit);
}

function fuzzyTerms(index, word) {
  const max = word.length >= 7 ? 2 : 1;
  const found = [];
  for (const t of index.terms) {
    if (Math.abs(t.length - word.length) > max || !/^[a-z]/.test(t)) continue;
    const d = editDistance(word, t, max);
    if (d <= max) found.push({ term: t, d });
  }
  found.sort((a, b) => a.d - b.d || (index.df.get(b.term) ?? 0) - (index.df.get(a.term) ?? 0));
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
  const { lemma, lexicon, df } = index;
  const partial = query.length > 0 && !/\s$/.test(query);
  const tokens = tokenize(query);
  const corrections = [];
  const words = tokens.map((t, i) => {
    const last = partial && i === tokens.length - 1;
    const stop = lexicon.stopwords.has(t);
    const variants = new Map();
    const add = (term, w) => {
      if (df.has(term) && (variants.get(term) ?? 0) < w) variants.set(term, w);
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
      const complete = df.has(l) || df.has(t);
      for (const term of prefixTerms(index, t, 14)) {
        add(term, (complete ? 0.55 : 0.9) * Math.sqrt(t.length / term.length));
        prefixed = true;
      }
    }
    if (!stop && !df.has(l) && !df.has(t) && !prefixed && t.length >= 4 && /^[a-z]+$/.test(t)) {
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
    index.docs.forEach((doc, i) => {
      let total = 0;
      let matched = 0;
      const hits = new Set();
      for (const w of words) {
        let best = 0;
        let bestTerm = null;
        for (const [term, weight] of w.variants) {
          const s = (doc.weights.get(term) ?? 0) * weight * index.idf.get(term);
          if (s > best) {
            best = s;
            bestTerm = term;
          }
        }
        const important = !w.stop || !meaningful.length;
        // Only meaningful words are marked in the text; "do" and "i" would light up everywhere.
        if (best > 0 && important) {
          hits.add(bestTerm);
          for (const [term] of w.variants) if (doc.weights.has(term)) hits.add(term);
        }
        total += best * (important ? 1 : 0.12);
        if (important && best > 0) matched++;
      }
      if (total <= 0) return;
      const coverage = matched / effective.length;
      total *= 0.3 + 0.7 * coverage * coverage;
      if (qNorm.length > 2) {
        if (doc.phraseNorms.some((p) => p === qNorm)) total *= 2.4;
        else if (doc.phraseNorms.some((p) => (" " + p + " ").includes(" " + qNorm + " ") || (words.at(-1)?.last && p.startsWith(qNorm)))) total *= 1.5;
      }
      if (restLower.length >= 3 && index.entries[i].ask.some((a) => a.toLowerCase().startsWith(restLower))) total *= 1.25;
      // "Print to the console" is the answer to "print" more than "Custom printing with @display".
      if (doc.lead && effective.some((w) => w.lemma === doc.lead)) total *= 1.2;
      results.push({ entry: index.entries[i], score: total, hits, coverage });
    });
  }
  results.sort((a, b) => b.score - a.score);
  // Keep answers within reach of the best one. A phrase match can tower over the rest, so related
  // answers that cover most of the query stay even when their score is far below.
  const top = results[0]?.score ?? 0;
  const strong = results.filter((r) => r.score >= top * 0.07 && (effective.length < 2 || r.coverage >= 0.5));
  const kept = (strong.length >= 3 ? strong : results.filter((r) => r.score >= top * 0.07)).slice(0, limit);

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
  let best = null;
  let bestKey = Infinity;
  for (const p of index.phrases) {
    if (p.text.length <= restLower.length || !p.text.startsWith(restLower)) continue;
    // Finish words and add words; don't glue symbols onto a finished word ("sleep" + "_ms").
    const next = p.text[restLower.length];
    if (!/[a-z0-9 ]/.test(next)) continue;
    const r = rank.get(index.entries[p.entry].id) ?? 500;
    const key = r * 1000 + (p.primary ? 0 : 100) + p.text.length;
    if (key < bestKey) {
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
