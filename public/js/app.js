// Snoogle in the browser: the search box, live results, ghost completion, routing and views.

import * as lexicon from "./lexicon.js";
import { createIndex, search, matcherFor } from "./search.js";
import { resultHtml, entryHtml, topicHtml, cardsHtml, topicCardHtml, topicsHtml, footHtml, href, esc } from "./render.js";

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

const lookup = (id) => (index ? index.entries[index.byId.get(id)] : null);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- Data ------------------------------------------------------------------------------------

async function load() {
  const r = await fetch("/data/snoogle.json");
  if (!r.ok) throw new Error(`could not load answers (${r.status})`);
  data = await r.json();
  index = createIndex(data, lexicon);
}

// ---- Routing ---------------------------------------------------------------------------------

function route() {
  const url = new URL(location.href);
  const m = /^\/(e|t)\/([a-z0-9-]+)\/?$/.exec(url.pathname);
  if (m) return { view: m[1] === "e" ? "entry" : "topic", id: m[2] };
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
  if (url === location.pathname + location.search) replace = true;
  history[replace ? "replaceState" : "pushState"](null, "", url);
  render(route());
}

function setMode(mode) {
  document.body.classList.remove("mode-home", "mode-search", "mode-page");
  document.body.classList.add(`mode-${mode}`);
}

function render(r, { fromInput = false } = {}) {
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
    .map((r, i) => resultHtml(r, { isHit: matcherFor(index, r, words), lookup, data, rank: i, active: i === active }))
    .join("");
  const ms = res.ms < 1 ? res.ms.toFixed(2) : res.ms.toFixed(1);
  const count = res.results.length;
  const meta = res.corrected
    ? `<p class="serp-meta">Showing answers for <a href="${href.search(res.corrected)}" data-search="${esc(res.corrected)}">${esc(res.corrected)}</a></p>`
    : `<p class="serp-meta">${count} ${count === 1 ? "answer" : "answers"} in ${ms} ms. Quick, for a snail.</p>`;
  const shownIds = new Set(list.slice(0, 4).map((r) => r.entry.id));
  const topCat = data.categories.find((c) => c.id === list[0].entry.category);
  const panel = res.cards ? cardsHtml(res.cards, { lookup }) : topCat ? topicCardHtml(topCat, data, shownIds) : "";
  const more = count > shown ? `<button type="button" class="btn btn-more" data-action="more">Show ${Math.min(PAGE_SIZE, count - shown)} more</button>` : "";
  main.innerHTML = `<div class="serp">${meta}<div class="serp-grid"><ol class="results" aria-label="Answers">${items}</ol><aside class="panel" aria-label="Quick reference">${panel}</aside></div>${more}</div>`;
  main.dataset.view = "search";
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
  if (!(main.dataset.view === "entry" && main.dataset.id === id)) {
    main.innerHTML = entryHtml(e, { lookup, data });
    main.dataset.view = "entry";
    main.dataset.id = id;
    scrollTo(0, 0);
  }
  document.title = `${e.title} - Snoogle`;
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
      const e = index.entries[Math.floor(Math.random() * index.entries.length)];
      go(href.entry(e.id));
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
  // Links inside the app navigate without reloading; modified clicks keep their usual meaning.
  const link = ev.target.closest("a[data-entry], a[data-topic], a[data-search], a[data-home], a.brand");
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
  // Prerendered entry and topic pages are already on screen; only the mode needs setting.
  if (r.view === "entry" || r.view === "topic") setMode("page");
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
  if (r.view === "home" && matchMedia("(min-width: 700px)").matches) input.focus();
  cyclePlaceholder();
}

function homeFromData() {
  return `<section class="home"><p class="tagline">Ask about Snail. Answers, with code that runs, appear while you type.</p><div class="home-actions"><button type="button" class="btn" data-action="search">Snoogle search</button><button type="button" class="btn" data-action="sluggish">I&rsquo;m feeling sluggish</button></div>${topicsHtml(data)}</section>`;
}

start();
