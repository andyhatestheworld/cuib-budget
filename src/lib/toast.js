// lib/toast.js
// Mesaj scurt in josul ecranului, cu un buton optional ("Sters: Chirie  [Anuleaza]").
// Unul singur o data. Dispare dupa cateva secunde, dar nu cat timp e sub mouse sau in focus.

import { h } from './dom.js';

const DURATION = 7000;
let current = null;

export function showToast(message, { label, onClick } = {}) {
  hideToast();
  let timer = null;
  const start = () => { clearTimeout(timer); timer = setTimeout(hideToast, DURATION); };
  const pause = () => clearTimeout(timer);

  const el = h('div', {
    class: 'toast', role: 'status',
    onMouseenter: pause, onMouseleave: start, onFocusin: pause, onFocusout: start,
  },
    h('span', { class: 'toast-text' }, message),
    label ? h('button', { class: 'toast-btn', type: 'button', onClick: () => { hideToast(); onClick(); } }, label) : null,
  );
  current = { el, stop: pause };
  document.body.appendChild(el);
  start();
}

export function hideToast() {
  if (!current) return;
  current.stop();
  current.el.remove();
  current = null;
}
