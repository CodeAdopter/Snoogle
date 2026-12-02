// Tooltips: one floating box, placed inside the window, for everything that explains itself on
// hover or focus:
//
//   [data-tip]        a chip or badge with a sentence of plain text (the "runs" chip, "new in")
//   .has-tip          a word in an answer with a tooltip written in its content: [word]{tip} or
//                     [word](#entry "tip"), whose .tip-body holds the tooltip's HTML
//   .t-bi, .t-kw      a builtin or keyword in code: its signature and what it does, from the
//                     quick-reference cards
//
// Without this module (no JavaScript), .has-tip still shows its .tip-body with CSS alone.

const DELAY = { tip: 120, code: 380 };

export function installTips({ cardsFor }) {
  const box = document.createElement("div");
  box.className = "tipbox";
  box.id = "tipbox";
  box.setAttribute("role", "tooltip");
  box.hidden = true;
  document.body.append(box);

  let target = null;
  let timer = 0;

  function contentFor(el) {
    if (el.dataset.tip) return escapeText(el.dataset.tip);
    const body = el.querySelector(":scope > .tip-body");
    if (body) return body.innerHTML;
    if (el.classList.contains("t-bi") || el.classList.contains("t-kw")) {
      const cards = cardsFor(el.textContent.trim());
      if (!cards?.length) return "";
      const c = cards[0];
      const kind = c.kind === "keyword" ? "keyword" : "builtin";
      const sig = c.sig ? `<code class="tipbox-sig">${escapeText(c.sig)}</code>` : "";
      const result = c.result ? ` <span class="tipbox-result">gives <code>${escapeText(c.result)}</code></span>` : "";
      const more = c.kind === "builtin" && c.ex ? `<span class="tipbox-more">Click for an example</span>` : "";
      return `<span class="tipbox-kind">${kind}</span>${sig}${result}<span class="tipbox-desc">${c.desc}</span>${more}`;
    }
    return "";
  }

  function show(el) {
    const html = contentFor(el);
    if (!html) return;
    target = el;
    box.innerHTML = html;
    box.classList.toggle("tipbox-code", el.matches(".t-bi, .t-kw"));
    box.hidden = false;
    place();
    el.setAttribute("aria-describedby", "tipbox");
  }

  function hide() {
    clearTimeout(timer);
    if (target) target.removeAttribute("aria-describedby");
    target = null;
    box.hidden = true;
  }

  // Above the element when there is room, otherwise below; never past the window's edges.
  function place() {
    if (!target) return;
    const r = target.getBoundingClientRect();
    box.style.left = "0px";
    box.style.top = "0px";
    const b = box.getBoundingClientRect();
    const margin = 8;
    let left = r.left + r.width / 2 - b.width / 2;
    left = Math.max(margin, Math.min(left, innerWidth - b.width - margin));
    const above = r.top - b.height - 8;
    const below = r.bottom + 8;
    const top = above >= margin ? above : below;
    box.dataset.side = above >= margin ? "above" : "below";
    box.style.left = `${Math.round(left + scrollX)}px`;
    box.style.top = `${Math.round(top + scrollY)}px`;
    box.style.setProperty("--arrow", `${Math.round(r.left + r.width / 2 - left)}px`);
  }

  const tipTarget = (node) => node?.closest?.("[data-tip], .has-tip, .code-body .t-bi, .code-body .t-kw");

  document.addEventListener("pointerover", (ev) => {
    if (ev.pointerType === "touch") return;
    const el = tipTarget(ev.target);
    if (el === target) return;
    clearTimeout(timer);
    if (!el) return hide();
    const wait = el.matches(".t-bi, .t-kw") ? DELAY.code : DELAY.tip;
    timer = setTimeout(() => show(el), target ? 0 : wait);
  });
  document.addEventListener("pointerout", (ev) => {
    const el = tipTarget(ev.target);
    if (el && !el.contains(ev.relatedTarget)) {
      clearTimeout(timer);
      timer = setTimeout(hide, 80);
    }
  });
  document.addEventListener("focusin", (ev) => {
    const el = tipTarget(ev.target);
    if (el) show(el);
    else hide();
  });
  document.addEventListener("focusout", (ev) => {
    if (tipTarget(ev.target) === target) hide();
  });
  // A tap shows a word's tooltip; another tap anywhere hides it.
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest?.(".has-tip:not(a), [data-tip]");
    if (el && el !== target) show(el);
    else if (!el && target && !box.contains(ev.target)) hide();
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && target) hide();
  });
  addEventListener("scroll", () => target && place(), { passive: true });
  addEventListener("resize", hide);
  return { hide };
}

function escapeText(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
