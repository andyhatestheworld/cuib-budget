// lib/render-bus.js
// Programeaza re-randarile. Orice schimbare re-construieste ecranul intreg, deci CAND se
// intampla conteaza:
//  - nu imediat, ci dupa evenimentul curent: la Tab, browserul muta intai focusul, apoi
//    randam si il punem la loc pe campul nou;
//  - nu cat timp butonul mouse-ului e apasat: altfel butonul pe care apesi ar fi inlocuit
//    intre apasare si eliberare, iar click-ul s-ar pierde.
// Focusul se tine minte prin atributul data-key al elementelor interactive.

let renderer = () => {};
let timer = null;
let dirty = false;
let pressed = false;
let nextFocus = null;

export function setRenderer(fn) {
  renderer = fn;
}

/** Cere o re-randare. `focusKey` (optional): data-key-ul elementului care primeste focusul dupa. */
export function requestRender(focusKey) {
  dirty = true;
  if (typeof focusKey === 'string') nextFocus = focusKey;
  if (timer === null && !pressed) timer = setTimeout(flush, 0);
}

function flush() {
  timer = null;
  if (!dirty || pressed) return;
  dirty = false;
  const wanted = nextFocus;
  nextFocus = null;
  const restore = wanted ? () => focusKeyed(wanted) : rememberFocus();
  renderer();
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
  // Ce a fost comis prin `change` nu mai e text in lucru (vezi rememberFocus).
  document.addEventListener('change', (e) => {
    if (e.target.tagName === 'INPUT') e.target.defaultValue = e.target.value;
  }, true);
}
