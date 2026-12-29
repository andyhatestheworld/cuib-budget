// lib/dialog.js
// Dialoguri in interfata (nu window.confirm/alert): overlay propriu, tema-aware,
// imperativ (se poate chema din orice modul) si intoarce o promisiune.
//   confirmDialog('Sigur?')            -> Promise<boolean>
//   alertDialog('Ceva n-a mers.')      -> Promise<void>

import { h } from './dom.js';
import { ignoreNextClick } from './ghost-click.js';
import { t } from '../i18n.js';

export function confirmDialog(message, { okLabel = t.common.yes, cancelLabel = t.common.no, danger = false, title } = {}) {
  return openDialog({ message, title, okLabel, cancelLabel, danger, showCancel: true });
}

export function alertDialog(message, { okLabel = t.common.ok, title } = {}) {
  return openDialog({ message, title, okLabel, showCancel: false }).then(() => undefined);
}

// Partea comuna: afiseaza cardul peste pagina, tine focusul in el si il da inapoi la final.
// Esc sau un click in afara inchid cu `dismissValue`. Enter NU e tratat aici: butonul
// focalizat il primeste oricum, iar un Enter pe "Nu" trebuie sa insemne "Nu".
function present(card, { label, focus, dismissValue, resolve }) {
  const opener = document.activeElement;
  ignoreNextClick();
  const onKey = (e) => {
    if (e.key === 'Escape') { close(dismissValue); return; }
    if (e.key !== 'Tab') return;
    const buttons = [...card.querySelectorAll('button')];
    const i = buttons.indexOf(document.activeElement);
    const next = buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length];
    e.preventDefault();
    next.focus();
  };
  const close = (result) => {
    document.removeEventListener('keydown', onKey);
    ignoreNextClick();
    backdrop.remove();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    resolve(result);
  };
  const backdrop = h('div', {
    class: 'dlg-backdrop',
    onClick: (e) => { if (e.target === backdrop) close(dismissValue); },
  }, card);

  if (label) card.setAttribute('aria-label', label);
  document.body.appendChild(backdrop);
  document.addEventListener('keydown', onKey);
  card.querySelector(focus).focus();
  return close;
}

// Meniu de alegere: intoarce valoarea optiunii alese, sau null la anulare.
// options: [{ label, desc, hint, value, danger }] sau 'sep' pentru o linie despartitoare.
// `compact`: randuri simple, ca intr-un meniu, cu `hint` in dreapta (valoarea de acum).
export function chooseDialog({ title, message, options, compact = false, cancel = true }) {
  return new Promise((resolve) => {
    const card = h('div', { class: 'dlg-card', role: 'dialog', 'aria-modal': 'true' },
      title ? h('div', { class: 'dlg-title' }, title) : null,
      message ? h('div', { class: 'dlg-msg' }, message) : null,
      h('div', { class: `dlg-choices ${compact ? 'dlg-choices--compact' : ''}`.trim() },
        ...options.map((o) => o === 'sep' ? h('div', { class: 'dlg-sep' }) : h('button', {
          class: `dlg-choice ${o.danger ? 'dlg-choice--danger' : ''}`.trim(), type: 'button',
          onClick: () => close(o.value),
        },
          h('span', { class: 'dlg-choice-label' }, o.label),
          o.desc ? h('span', { class: 'dlg-choice-desc' }, o.desc) : null,
          o.hint ? h('span', { class: 'dlg-choice-hint' }, o.hint) : null,
        )),
      ),
      cancel ? h('div', { class: 'dlg-actions' },
        h('button', { class: 'dlg-btn dlg-btn--ghost', type: 'button', onClick: () => close(null) }, t.common.cancel),
      ) : null,
    );

    const close = present(card, { label: title, focus: '.dlg-choice', dismissValue: null, resolve });
  });
}

function openDialog({ message, title, okLabel, cancelLabel, danger, showCancel }) {
  return new Promise((resolve) => {
    const okBtn = h('button', {
      class: `dlg-btn dlg-ok ${danger ? 'dlg-btn--danger' : 'dlg-btn--primary'}`,
      type: 'button', onClick: () => close(true),
    }, okLabel);

    const card = h('div', { class: 'dlg-card', role: 'dialog', 'aria-modal': 'true' },
      title ? h('div', { class: 'dlg-title' }, title) : null,
      h('div', { class: 'dlg-msg' }, message),
      h('div', { class: 'dlg-actions' },
        showCancel
          ? h('button', { class: 'dlg-btn dlg-btn--ghost', type: 'button', onClick: () => close(false) }, cancelLabel)
          : null,
        okBtn,
      ),
    );

    const close = present(card, { label: title, focus: '.dlg-ok', dismissValue: false, resolve });
  });
}
