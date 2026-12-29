// lib/render-bus.js
// Programeaza re-randarile. Orice schimbare re-construieste ecranul intreg, deci CAND se
// intampla conteaza:
//  - nu imediat, ci dupa evenimentul curent: la Tab, browserul muta intai focusul, apoi
//    randam si il punem la loc pe campul nou;
//  - nu cat timp butonul mouse-ului e apasat: altfel butonul pe care apesi ar fi inlocuit
//    intre apasare si eliberare, iar click-ul s-ar pierde;
//  - cat timp scrii intr-un camp, ecranul se actualizeaza IN JURUL lui (vezi whileTyping):
//    campul nu e inlocuit, deci cursorul si tastatura telefonului raman la locul lor.
// Focusul se tine minte prin atributul data-key al elementelor interactive.

let renderer = () => {};
let timer = null;
let dirty = null;      // null | 'live' | 'full'
let pressed = false;
let typing = false;
let rendering = false;
let nextFocus = null;
let nextSelect = false;

/** `fn(live)`: live = pastreaza campul in care se scrie si actualizeaza doar restul */
export function setRenderer(fn) {
  renderer = fn;
}

/** True in timpul randarii: un `blur` primit atunci vine de la noi, nu de la utilizator. */
export function isRendering() {
  return rendering;
}

/** Schimbarile facute in `fn` vin din tastare: ecranul se actualizeaza in jurul campului. */
export function whileTyping(fn) {
  typing = true;
  try { fn(); } finally { typing = false; }
}

/**
 * Cere o re-randare. `focusKey` (optional): data-key-ul elementului care primeste focusul
 * dupa; cu `select`, si textul din el e selectat, gata de inlocuit.
 */
export function requestRender(focusKey, { select = false } = {}) {
  if (dirty !== 'full') dirty = typing ? 'live' : 'full';
  if (typeof focusKey === 'string') { nextFocus = focusKey; nextSelect = select; }
  if (timer === null && !pressed) timer = setTimeout(flush, 0);
}

/**
 * Randeaza acum, nu dupa evenimentul curent. Pentru butoanele care muta cursorul intr-un camp:
 * ce scrii imediat dupa apasare ajunge acolo, iar iPhone-ul deschide tastatura (o face doar
 * daca focusul vine direct din atingere).
 */
export function renderNow() {
  if (!pressed) flush();
}

function flush() {
  clearTimeout(timer);
  timer = null;
  if (!dirty || pressed) return;
  const live = dirty === 'live' && !nextFocus;
  dirty = null;
  const wanted = nextFocus;
  const select = nextSelect;
  nextFocus = null;
  nextSelect = false;
  const restore = wanted
    ? () => { const el = focusKeyed(wanted); if (select) el?.select?.(); }
    : live ? () => {} : rememberFocus();
  rendering = true;
  try { renderer(live); } finally { rendering = false; }
  restore();
}

// Tine minte elementul focalizat (cu pozitia cursorului si textul inca necomis).
function rememberFocus() {
  const el = document.activeElement;
  const key = el?.dataset?.key;
  if (!key) return () => {};
  const isText = el.tagName === 'INPUT';
  const { value, defaultValue, selectionStart, selectionEnd } = el;
  return () => {
    const next = focusKeyed(key);
    if (!next || !isText) return;
    if (value !== defaultValue) next.value = value;
    if (next.value === value) next.setSelectionRange(selectionStart, selectionEnd);
  };
}

function focusKeyed(key) {
  const el = document.querySelector(`[data-key="${CSS.escape(key)}"]`);
  if (el) el.focus({ preventScroll: true });
  return el;
}

if (typeof document !== 'undefined') {
  const release = () => {
    if (!pressed) return;
    pressed = false;
    if (dirty && timer === null) timer = setTimeout(flush, 0);
  };
  document.addEventListener('mousedown', (e) => { if (e.button === 0) pressed = true; }, true);
  // Lista unui <select> poate inghiti mouseup-ul, de aceea eliberam si la change / tastatura.
  for (const type of ['mouseup', 'dragend', 'keydown', 'change']) {
    document.addEventListener(type, (e) => {
      if (type !== 'change' || e.target.tagName === 'SELECT') release();
    }, true);
  }
  window.addEventListener('blur', release);
}
