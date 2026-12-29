// lib/ghost-click.js
// Un dublu-click pe un buton care deschide sau inchide o fereastra: al doilea click ar cadea
// pe ce a aparut intre timp sub cursor, asa ca il ignoram. Sistemul ne spune ca e dublu-click
// (detail > 1) si cat de lent poate fi; pe telefoanele care nu o spun, ne luam dupa timp.

const DOUBLE_CLICK_MS = 1000;
const TAP_MS = 250;
let changedAt = -Infinity;

export function ignoreNextClick() {
  changedAt = performance.now();
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const since = performance.now() - changedAt;
    if (!e.isTrusted || since > (e.detail > 1 ? DOUBLE_CLICK_MS : TAP_MS)) return;
    e.stopPropagation();
    e.preventDefault();
  }, true);
}
