// views/popup.js
// Fereastra care se ridica din josul ecranului (adauga / editeaza / luni). Una singura o data.
// Se randeaza cu ecranul, deci continutul ei se actualizeaza la fiecare schimbare.

import { h, fragment, svgFromString } from '../lib/dom.js';
import { requestRender, renderNow } from '../lib/render-bus.js';
import { ignoreNextClick } from '../lib/ghost-click.js';
import { t } from '../i18n.js';

export const POPUP_KEY = 'popup';
const X_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

let current = null;    // { type, onClose?, ...date } sau null
let isNew = false;     // animatia de intrare ruleaza o data, nu la fiecare re-randare
let returnKey = null;  // data-key-ul elementului care primeste focusul la inchidere

export function popup() {
  return current;
}

export function openPopup(next, { from = null, focus = POPUP_KEY } = {}) {
  current = next;
  isNew = true;
  returnKey = from;
  ignoreNextClick();
  requestRender(focus);
  renderNow();
}

export function closePopup() {
  if (!current) return;
  document.activeElement?.blur?.(); // incheie campul in care inca se scrie
  ignoreNextClick();
  const { onClose } = current;
  current = null;
  onClose?.();
  requestRender(returnKey ?? undefined);
  renderNow();
}

export function sheet(title, body, footer) {
  const entering = isNew;
  isNew = false;
  return fragment(
    h('div', { class: 'sheet-backdrop', onClick: closePopup }),
    h('div', { class: `sheet ${entering ? 'is-entering' : ''}`.trim(), role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('div', { class: 'sheet-head' },
        h('h2', { class: 'sheet-title', tabindex: '-1', dataset: { key: POPUP_KEY } }, title),
        h('button', { class: 'sheet-close', type: 'button', 'aria-label': t.common.close, onClick: closePopup }, svgFromString(X_SVG)),
      ),
      h('div', { class: 'sheet-body' }, body),
      footer ? h('div', { class: 'sheet-foot' }, footer) : null,
    ),
  );
}

// Esc inchide; Tab ramane in fereastra. Dialogurile (lib/dialog.js) au propriile reguli.
if (typeof document !== 'undefined') {
  // Pe calculator fereastra umple doar coloana aplicatiei: si un click langa ea inchide.
  document.addEventListener('click', (e) => {
    if (current && e.target.isConnected && !e.target.closest('.app, .dlg-backdrop, .toast')) closePopup();
  });
  document.addEventListener('keydown', (e) => {
    if (!current || document.querySelector('.dlg-backdrop')) return;
    if (e.key === 'Escape') { closePopup(); return; }
    if (e.key !== 'Tab') return;
    const all = [...document.querySelectorAll('.sheet button, .sheet input, .sheet select, .sheet a')].filter((el) => !el.disabled);
    const i = all.indexOf(document.activeElement);
    const edge = e.shiftKey ? i <= 0 : i === all.length - 1;
    if (!edge) return;
    e.preventDefault();
    all.at(e.shiftKey ? -1 : 0).focus();
  });
}
