// Snoogle in the browser: the search box, live results, ghost completion, routing and views.

import * as lexicon from "./lexicon.js";
import { createIndex, search, matcherFor } from "./search.js";
import { resultHtml, entryHtml, topicHtml, cardsHtml, topicCardHtml, topicsHtml, footHtml, builtinsHtml, codeBlock, previewBlock, href, esc } from "./render.js";
import { installTips } from "./tips.js";

document.documentElement.classList.add("js");

const $ = (sel, root = document) => root.querySelector(sel);
const main = $("#main");
const input = $("#q");
const ghostTyped = $(".ghost-typed");
const ghostRest = $(".ghost-rest");
const clearButton = $(".clear");
const PAGE_SIZE = 8;

let index = null;
let data = null;
let current = null; // the last search: { query, res, shown, active }
let urlTimer = 0;
let tips = null;

const lookup = (id) => (index ? index.entries[index.byId.get(id)] : null);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- Data ------------------------------------------------------------------------------------

const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200));
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// The index comes first: searching waits on it. The previews follow it.
async function load() {
  const r = await fetch("/data/index.json");
  if (!r.ok) throw new Error(`could not load answers (${r.status})`);
  data = await r.json();
  index = createIndex(data, lexicon);
  loadPreviews();
}

// The program every result shows, in one file fetched just after the index, so results draw whole
// as you type. A preview cut from an older body than the index names (a cached copy from the last
// build) is not used; that result fetches its body instead.
let previews = null;
let previewsPending = null;
function loadPreviews() {
  previewsPending ??= fetch("/data/previews.json")
    .then((r) => {
      if (!r.ok) throw new Error(`could not load the previews (${r.status})`);
      return r.json();
    })
    .then(
      (x) => {
        previews = x;
        settlePreviews();
      },
      () => {
        previews = {};
        settlePreviews();
      },
    );
  return previewsPending;
}

function previewOf(id) {
  const body = bodies.get(id);
  if (body) return previewBlock(body.blocks);
  const p = previews?.[id];
  return p && index && p.v === lookup(id)?.v ? p.block : null;
}

// Entry bodies (prose, programs, outputs) arrive one entry at a time, when a result or an entry
// shows it, and stay for the visit.
const bodies = new Map();
const pending = new Map();
function fetchBody(id) {
  if (bodies.has(id)) return Promise.resolve(bodies.get(id));
  if (pending.has(id)) return pending.get(id);
  const e = lookup(id);
  const p = fetch(`/data/e/${encodeURIComponent(id)}.json${e?.v ? `?v=${e.v}` : ""}`)
    .then((r) => {
      if (!r.ok) throw new Error(`could not load this answer (${r.status})`);
      return r.json();
    })
    .then((body) => {
      bodies.set(id, body);
      return body;
    })
    .finally(() => pending.delete(id));
  pending.set(id, p);
  return p;
}

// Every builtin's example program, for the quick-reference cards and the Builtins A to Z page.
let examples = null;
let examplesPending = null;
function loadExamples() {
  if (examples) return Promise.resolve(examples);
  examplesPending ??= fetch(`/data/builtins.json${data?.built ? `?v=${data.built}` : ""}`)
    .then((r) => {
      if (!r.ok) throw new Error(`could not load the examples (${r.status})`);
      return r.json();
    })
    .then((x) => (examples = x))
    .finally(() => (examplesPending = null));
  return examplesPending;
}

// ---- Routing ---------------------------------------------------------------------------------

function route() {
  const url = new URL(location.href);
  const m = /^\/(e|t)\/([a-z0-9-]+)\/?$/.exec(url.pathname);
  if (m) return { view: m[1] === "e" ? "entry" : "topic", id: m[2] };
  if (/^\/builtins\/?$/.test(url.pathname)) return { view: "builtins" };
  const q = url.searchParams.get("q");
  if (q && q.trim()) return { view: "search", q };
  return { view: "home" };
}

// Settles the address of the search being typed, so history holds the whole query, not "?q=h".
function flushUrl() {
  if (!urlTimer) return;
  clearTimeout(urlTimer);
  urlTimer = 0;
  if (document.body.classList.contains("mode-search") && input.value.trim()) history.replaceState(null, "", href.search(input.value.trim()));
}

function go(url, { replace = false } = {}) {
  flushUrl();
  if (url === location.pathname + location.search + location.hash) replace = true;
  history[replace ? "replaceState" : "pushState"](null, "", url);
  render(route());
}

function setMode(mode) {
  document.body.classList.remove("mode-home", "mode-search", "mode-page");
  document.body.classList.add(`mode-${mode}`);
}

// An entry whose body is on its way gets a moment to arrive, so the page draws once, whole, rather
// than its title first and the rest after. A body fetched on hover is usually here already.
const HOLD_MS = 220;
let navSeq = 0;

function render(r, opts = {}) {
  const seq = ++navSeq;
  document.body.classList.remove("is-navigating");
  const showing = main.dataset.view === "entry" && main.dataset.id === r.id;
  if (r.view === "entry" && index && lookup(r.id) && !bodies.has(r.id) && !showing) {
    document.body.classList.add("is-navigating");
    Promise.race([fetchBody(r.id).catch(() => {}), wait(HOLD_MS)]).then(() => {
      if (seq !== navSeq) return;
      document.body.classList.remove("is-navigating");
      paint(r, opts);
    });
    return;
  }
  paint(r, opts);
}

function paint(r, { fromInput = false } = {}) {
  if (r.view === "home") {
    current = null;
    setMode("home");
    if (!fromInput) setInput("");
    renderHome();
    document.title = "Snoogle: search Snail, learn as you type";
    return;
  }
  if (r.view === "search") {
    setMode("search");
    if (!fromInput) setInput(r.q);
    runSearch(r.q);
    return;
  }
  setMode("page");
  if (!fromInput) setInput("");
  current = null;
  if (r.view === "entry") showEntry(r.id);
  else if (r.view === "builtins") showBuiltins();
  else showTopic(r.id);
}

// ---- Home ------------------------------------------------------------------------------------

let homeHtml = null;
function renderHome() {
  if (main.dataset.view === "home" && $(".home", main)) return;
  if (homeHtml) main.innerHTML = homeHtml;
  main.dataset.view = "home";
}

// ---- Search ----------------------------------------------------------------------------------

function setInput(value) {
  input.value = value;
  updateChrome("");
}

function updateChrome(ghost) {
  const v = input.value;
  clearButton.hidden = v.length === 0;
  // The ghost text lines up with the typed text only while it all fits in the box.
  const fits = input.scrollWidth <= input.clientWidth + 1;
  const show = ghost && document.activeElement === input && input.selectionStart === v.length && fits;
  ghostTyped.textContent = show ? v : "";
  ghostRest.textContent = show ? ghost : "";
  input.dataset.ghost = show ? ghost : "";
}

function runSearch(query) {
  if (!index) return;
  // Typing wins over a page still waiting to draw.
  navSeq++;
  document.body.classList.remove("is-navigating");
  const res = search(index, query);
  current = { query, res, shown: PAGE_SIZE, active: -1 };
  renderResults();
  updateChrome(res.ghost);
  document.title = `${query.trim()} - Snoogle`;
}

function renderResults() {
  const { res, shown, active } = current;
  const words = res.words;
  if (!res.results.length) {
    main.innerHTML = emptyHtml(res.query);
    main.dataset.view = "search";
    return;
  }
  const list = res.results.slice(0, shown);
  const items = list
    .map((r, i) => resultHtml(r, { isHit: matcherFor(index, r, words), lookup, data, rank: i, active: i === active, preview: previewOf(r.entry.id) }))
    .join("");
  const ms = res.ms < 1 ? res.ms.toFixed(2) : res.ms.toFixed(1);
  const count = res.results.length;
  const meta = res.corrected
    ? `<p class="serp-meta">Showing answers for <a href="${href.search(res.corrected)}" data-search="${esc(res.corrected)}">${esc(res.corrected)}</a></p>`
    : `<p class="serp-meta">${count} ${count === 1 ? "answer" : "answers"} in ${ms} ms. Quick, for a snail.</p>`;
  const shownIds = new Set(list.slice(0, 4).map((r) => r.entry.id));
  const topCat = data.categories.find((c) => c.id === list[0].entry.category);
  const panel = res.cards ? cardsHtml(res.cards, { lookup, examples, data }) : topCat ? topicCardHtml(topCat, data, shownIds) : "";
  const more = count > shown ? `<button type="button" class="btn btn-more" data-action="more">Show ${Math.min(PAGE_SIZE, count - shown)} more</button>` : "";
  main.innerHTML = `<div class="serp">${meta}<div class="serp-grid"><ol class="results" aria-label="Answers">${items}</ol><aside class="panel" aria-label="Quick reference">${panel}</aside></div>${more}</div>`;
  main.dataset.view = "search";
  // A card's example arrives with the other examples, the first time a card needs one.
  if (res.cards && !examples && res.cards.cards.some((c) => c.ex)) {
    const shownCards = res.cards;
    loadExamples().then(
      () => {
        const panelEl = main.querySelector(".panel");
        if (panelEl && current?.res.cards === shownCards) panelEl.innerHTML = cardsHtml(shownCards, { lookup, examples, data });
      },
      () => main.querySelector(".card-ex.is-loading")?.remove(),
    );
  }
  settlePreviews();
  clearTimeout(warmTimer);
  warmTimer = setTimeout(warmResults, 300);
}

// The results on screen once typing pauses are the ones that get opened: fetch their bodies, so a
// tap draws the whole answer at once. Their programs fill any placeholder on the way.
let warmTimer = 0;
function warmResults() {
  clearTimeout(warmTimer);
  if (!current || main.dataset.view !== "search") return;
  for (const r of current.res.results.slice(0, current.shown)) {
    const id = r.entry.id;
    // A failure here is settlePreviews' to report, if the previews can't fill in for it.
    if (!bodies.has(id)) fetchBody(id).then(() => fillPreview(id), () => {});
  }
}

// Fills the placeholders of results drawn before their programs were here: from the previews once
// they arrive, or, for a result the previews can't serve, from its body.
function settlePreviews() {
  if (!current || main.dataset.view !== "search" || !previews) return;
  for (const fig of main.querySelectorAll(".result .code.is-loading")) {
    const id = fig.closest(".result").dataset.id;
    if (previewOf(id)) fillPreview(id);
    else fetchBody(id).then(() => fillPreview(id), () => failPreview(id));
  }
}

// Puts a result's program in place of its placeholder, if the result is still on screen.
function fillPreview(id) {
  if (!current || main.dataset.view !== "search") return;
  const fig = main.querySelector(`.result[data-id="${id}"] .code.is-loading`);
  const r = current.res.results.find((x) => x.entry.id === id);
  const block = previewOf(id);
  if (!fig || !r || !block) return;
  fig.outerHTML = codeBlock(block, { isHit: matcherFor(index, r, current.res.words), data, compact: true, fresh: !reduceMotion });
}

function failPreview(id) {
  const fig = main.querySelector(`.result[data-id="${id}"] .code.is-loading`);
  if (fig) fig.outerHTML = `<p class="result-error">The example didn't load. <a href="${href.entry(id)}">Open the answer</a> to try again.</p>`;
}

function emptyHtml(query) {
  const tries = lexicon.examples.slice(0, 6);
  return `<div class="serp serp-empty">
<h2 class="empty-title">Nothing about “${esc(query.trim())}” yet</h2>
<p>Try fewer or simpler words, a builtin's name such as <a href="${href.search("parse_int")}" data-search="parse_int">parse_int</a>, or one of these:</p>
<ul class="empty-tries">${tries.map((t) => `<li><a href="${href.search(t)}" data-search="${esc(t)}">${esc(t)}</a></li>`).join("")}</ul>
<p>Or browse a topic: ${data.categories.map((c) => `<a href="${href.topic(c.id)}" data-topic="${esc(c.id)}">${esc(c.label)}</a>`).join(", ")}.</p>
</div>`;
}

function setActive(i) {
  if (!current || !current.res.results.length) return;
  const max = Math.min(current.shown, current.res.results.length) - 1;
  current.active = Math.max(-1, Math.min(max, i));
  for (const li of main.querySelectorAll(".result")) li.classList.remove("is-active");
  if (current.active >= 0) {
    const li = main.querySelectorAll(".result")[current.active];
    li?.classList.add("is-active");
    // Enter opens it next: start fetching it.
    if (li) fetchBody(li.dataset.id).catch(() => {});
    li?.scrollIntoView({ block: current.active === 0 ? "end" : "nearest", behavior: reduceMotion ? "auto" : "smooth" });
    input.setAttribute("aria-activedescendant", li?.id ?? "");
  } else input.removeAttribute("aria-activedescendant");
}

function onInput() {
  const q = input.value;
  if (!q.trim()) {
    clearTimeout(urlTimer);
    urlTimer = 0;
    history.replaceState(null, "", "/");
    render({ view: "home" }, { fromInput: true });
    updateChrome("");
    return;
  }
  const wasSearching = document.body.classList.contains("mode-search");
  setMode("search");
  runSearch(q);
  // The address follows the query, without filling the history with every keystroke.
  clearTimeout(urlTimer);
  const url = href.search(q.trim());
  if (!wasSearching) history.pushState(null, "", url);
  else
    urlTimer = setTimeout(() => {
      urlTimer = 0;
      history.replaceState(null, "", url);
    }, 350);
}

function acceptGhost() {
  const g = input.dataset.ghost;
  if (!g) return false;
  input.value += g;
  input.setSelectionRange(input.value.length, input.value.length);
  onInput();
  return true;
}

// ---- Entry and topic views -------------------------------------------------------------------

function showEntry(id) {
  const e = lookup(id);
  if (!e) return notFound();
  document.title = `${e.title} - Snoogle`;
  if (main.dataset.view === "entry" && main.dataset.id === id && !main.querySelector(".entry[aria-busy]")) return watchSections();
  const body = bodies.get(id);
  main.innerHTML = entryHtml(e, body ?? null, { lookup, data });
  main.dataset.view = "entry";
  main.dataset.id = id;
  scrollTo(0, 0);
  if (body) return watchSections();
  // The title and summary show at once; the rest follows when the body arrives.
  const stillHere = () => main.dataset.view === "entry" && main.dataset.id === id;
  fetchBody(id).then(
    (b) => {
      if (!stillHere()) return;
      main.innerHTML = entryHtml(e, b, { lookup, data });
      watchSections();
    },
    (err) => {
      if (stillHere())
        main.querySelector(".entry-body")?.insertAdjacentHTML("beforeend", `<p class="result-error">The rest of this answer didn't load (${esc(err.message)}). <a href="${href.entry(id)}">Reload it</a>.</p>`);
    },
  );
}

// Marks the section being read in an entry's "On this page" list.
let sectionWatch = null;
function watchSections() {
  sectionWatch?.disconnect();
  sectionWatch = null;
  const links = [...main.querySelectorAll(".toc a[data-toc]")];
  if (!links.length || !("IntersectionObserver" in window)) return;
  const heads = links.map((a) => document.getElementById(a.dataset.toc)).filter(Boolean);
  const mark = () => {
    // The last section whose heading has scrolled above the middle of the window.
    let current = heads[0];
    for (const h of heads) if (h.getBoundingClientRect().top < innerHeight * 0.4) current = h;
    for (const a of links) a.classList.toggle("is-current", a.dataset.toc === current?.id);
  };
  sectionWatch = new IntersectionObserver(mark, { rootMargin: "0px 0px -50% 0px", threshold: [0, 1] });
  for (const h of heads) sectionWatch.observe(h);
  mark();
}

function showTopic(id) {
  const c = data.categories.find((x) => x.id === id);
  if (!c) return notFound();
  if (!(main.dataset.view === "topic" && main.dataset.id === id)) {
    main.innerHTML = topicHtml(c, data);
    main.dataset.view = "topic";
    main.dataset.id = id;
    scrollTo(0, 0);
  }
  document.title = `${c.label} - Snoogle`;
}

// Builtins A to Z. The prerendered page is complete; arriving from another view renders it once
// the examples are here.
function showBuiltins() {
  document.title = "Builtins A to Z - Snoogle";
  const toHash = () => {
    const el = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    if (el) el.scrollIntoView({ block: "start" });
    else scrollTo(0, 0);
  };
  if (main.dataset.view === "builtins") return toHash();
  main.innerHTML = `<div class="serp"><p class="serp-meta">Gathering every builtin…</p></div>`;
  main.dataset.view = "builtins-loading";
  loadExamples().then(
    () => {
      if (route().view !== "builtins") return;
      main.innerHTML = builtinsHtml(data, examples, { lookup });
      main.dataset.view = "builtins";
      toHash();
    },
    (err) => {
      if (route().view === "builtins") main.innerHTML = `<div class="serp serp-empty"><h2 class="empty-title">The builtins didn't load</h2><p>${esc(err.message)}. Reload the page to try again.</p></div>`;
    },
  );
}

function notFound() {
  main.innerHTML = `<div class="serp serp-empty"><h2 class="empty-title">That page isn't here</h2><p>It may have moved. Search for what you need above, or <a href="/" data-home>start from the home page</a>.</p></div>`;
  main.dataset.view = "missing";
}

// ---- Events ----------------------------------------------------------------------------------

input.addEventListener("input", onInput);
input.addEventListener("focus", () => current && updateChrome(current.res.ghost));
input.addEventListener("blur", () => updateChrome(""));
input.addEventListener("keydown", (ev) => {
  const atEnd = input.selectionStart === input.value.length && input.selectionEnd === input.value.length;
  if ((ev.key === "Tab" && !ev.shiftKey) || (ev.key === "ArrowRight" && atEnd)) {
    if (acceptGhost()) ev.preventDefault();
  } else if (ev.key === "ArrowDown") {
    ev.preventDefault();
    setActive((current?.active ?? -1) + 1);
  } else if (ev.key === "ArrowUp") {
    if (current && current.active >= 0) {
      ev.preventDefault();
      setActive(current.active - 1);
    }
  } else if (ev.key === "Enter") {
    ev.preventDefault();
    if (current && current.active >= 0) {
      const r = current.res.results[current.active];
      go(href.entry(r.entry.id));
    } else if (input.value.trim()) {
      flushUrl();
      input.blur();
    }
  } else if (ev.key === "Escape") {
    if (current && current.active >= 0) setActive(-1);
    else if (input.value) {
      input.value = "";
      onInput();
    } else input.blur();
  }
});
document.addEventListener("selectionchange", () => {
  if (document.activeElement === input && current) updateChrome(current.res.ghost);
});

clearButton.addEventListener("click", () => {
  input.value = "";
  onInput();
  input.focus();
});

$(".search").addEventListener("submit", (ev) => ev.preventDefault());

document.addEventListener("keydown", (ev) => {
  if (ev.key === "/" && document.activeElement !== input && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName ?? "")) {
    ev.preventDefault();
    input.focus();
    input.select();
  }
});

document.addEventListener("click", async (ev) => {
  const copy = ev.target.closest(".copy");
  if (copy) {
    const code = copy.closest(".code")?.querySelector(".code-body code")?.textContent ?? "";
    try {
      await navigator.clipboard.writeText(code.replace(/\n$/, ""));
      copy.classList.add("is-done");
      copy.querySelector("span").textContent = "Copied";
      setTimeout(() => {
        copy.classList.remove("is-done");
        copy.querySelector("span").textContent = "Copy";
      }, 1400);
    } catch {
      copy.querySelector("span").textContent = "Select and copy";
    }
    return;
  }
  const action = ev.target.closest("[data-action]");
  if (action) {
    const a = action.dataset.action;
    if (a === "more" && current) {
      current.shown += PAGE_SIZE;
      renderResults();
    } else if (a === "sluggish" && index) {
      const id = nextSluggish ?? pickSluggish();
      nextSluggish = null;
      go(href.entry(id));
      idle(warmSluggish);
    } else if (a === "search") {
      if (input.value.trim()) onInput();
      else {
        input.focus();
        input.value = lexicon.examples[Math.floor(Math.random() * lexicon.examples.length)];
        onInput();
      }
    }
    return;
  }
  // A builtin in code opens its example on the Builtins A to Z page.
  const token = ev.target.closest(".code-body .t-bi");
  if (token && index && !ev.metaKey && !ev.ctrlKey && !getSelection()?.toString()) {
    const name = token.textContent.trim();
    if (index.cards.get(name.toLowerCase())?.some((c) => c.kind === "builtin")) {
      tips?.hide();
      go(href.builtin(name));
      return;
    }
  }
  // Links inside the app navigate without reloading; modified clicks keep their usual meaning.
  const link = ev.target.closest("a[data-entry], a[data-topic], a[data-search], a[data-home], a[data-builtins], a.brand");
  if (!link || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0 || !index) return;
  ev.preventDefault();
  if (link.dataset.search !== undefined) {
    input.value = link.dataset.search;
    onInput();
    input.focus();
    return;
  }
  go(link.getAttribute("href"));
});

// An answer someone points at is probably the next one they open: start fetching it.
for (const type of ["pointerover", "focusin"]) {
  document.addEventListener(type, (ev) => {
    const link = ev.target.closest?.("a[data-entry]");
    if (link && index && lookup(link.dataset.entry)) fetchBody(link.dataset.entry).catch(() => {});
    else if (ev.target.closest?.('[data-action="sluggish"]')) warmSluggish();
  });
}

// "I'm feeling sluggish" picks its answer ahead of time and fetches it, so the click opens it at
// once.
let nextSluggish = null;
function pickSluggish() {
  const here = main.dataset.view === "entry" ? main.dataset.id : null;
  let e;
  do e = index.entries[Math.floor(Math.random() * index.entries.length)];
  while (e.id === here && index.entries.length > 1);
  return e.id;
}
function warmSluggish() {
  if (!index) return;
  nextSluggish ??= pickSluggish();
  fetchBody(nextSluggish).catch(() => {});
}

window.addEventListener("popstate", () => {
  clearTimeout(urlTimer);
  urlTimer = 0;
  render(route());
});

$(".theme").addEventListener("click", () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = dark ? "light" : "dark";
  try {
    localStorage.setItem("snoogle-theme", root.dataset.theme);
  } catch {}
});

// The placeholder cycles through real questions, so an empty box still says what it is for.
function cyclePlaceholder() {
  let i = 0;
  setInterval(() => {
    if (document.hidden || input.value) return;
    i = (i + 1) % lexicon.examples.length;
    input.placeholder = lexicon.examples[i].replace(/^how do i/, "how do I") + "?";
  }, 3600);
}

// ---- Start -----------------------------------------------------------------------------------

async function start() {
  // Vercel's 404.html arrives at an unknown address; keep its message and wait for a search.
  if (main.dataset.view === "missing") {
    setMode("page");
    try {
      await load();
    } catch {}
    cyclePlaceholder();
    return;
  }
  const r = route();
  if (r.view === "home") homeHtml = main.innerHTML;
  // Prerendered entry, topic and builtins pages are already on screen; only the mode needs setting.
  if (r.view === "entry" || r.view === "topic" || r.view === "builtins") setMode("page");
  if (r.view === "search") {
    setMode("search");
    input.value = r.q;
    main.innerHTML = `<div class="serp"><p class="serp-meta">Looking…</p></div>`;
  }
  try {
    await load();
  } catch (e) {
    main.innerHTML = `<div class="serp serp-empty"><h2 class="empty-title">Answers didn't load</h2><p>${esc(e.message)}. Check your connection and reload the page.</p></div>`;
    return;
  }
  if (!homeHtml || !homeHtml.includes("home-topics")) homeHtml = homeFromData();
  const foot = $(".foot");
  if (foot && !foot.textContent.trim()) foot.innerHTML = footHtml(data);
  render(r);
  // A search opened from its address: its few bodies arrive sooner than every preview does.
  if (r.view === "search") warmResults();
  tips = installTips({ cardsFor: (name) => index.cards.get(name.toLowerCase()) });
  if (r.view === "home" && matchMedia("(min-width: 700px)").matches) input.focus();
  cyclePlaceholder();
  // Small, and soon wanted: the cards' examples, and the answer "I'm feeling sluggish" opens next.
  idle(() => {
    loadExamples().catch(() => {});
    warmSluggish();
  });
}

function homeFromData() {
  return `<section class="home"><p class="tagline">Ask about Snail. Answers, with code that runs, appear while you type.</p><div class="home-actions"><button type="button" class="btn" data-action="search">Snoogle search</button><button type="button" class="btn" data-action="sluggish">I&rsquo;m feeling sluggish</button></div>${topicsHtml(data)}</section>`;
}

start();
