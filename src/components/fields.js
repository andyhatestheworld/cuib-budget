// components/fields.js
// Campurile in care scrii. Cele legate de un lucru existent se salveaza pe masura ce scrii:
// totalurile se schimba pe loc si nu se pierde nimic daca inchizi pagina. Tot ce ai scris
// intr-un camp, pana iesi din el, e un singur pas de undo.

import { h } from '../lib/dom.js';
import { isRendering, requestRender, whileTyping } from '../lib/render-bus.js';
import { showToast } from '../lib/toast.js';
import { formatNumber, formatExact, readAmount } from '../core/format.js';
import { endEdit, revertEdit } from '../state/store.js';
import { t } from '../i18n.js';

/** Camp cu loc de mesaj sub el (vezi setNote). `wrapClass`: clasa invelisului. */
export function noted(input, wrapClass = '') {
  return h('span', { class: `noted ${wrapClass}`.trim() }, input, h('output', { class: 'note' }));
}

export function setNote(input, text = '', isError = false) {
  const note = input.parentElement?.querySelector('.note');
  if (note) {
    note.textContent = text;
    note.classList.toggle('is-error', isError);
  }
  if (isError) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

/** Arata eroarea si duce cursorul in camp */
export function reject(input, text) {
  setNote(input, text, true);
  input.focus();
  input.select();
}

// "= 80" pentru un calcul, "rotunjit la 1.251", sau ce e gresit. Cat timp expresia
// e neterminata ("50+") nu spunem nimic.
function describeAmount(input) {
  const r = readAmount(input.value);
  if (r.unfinished) setNote(input);
  else if (r.error) setNote(input, t.errors[r.error], true);
  else {
    const notes = [];
    if (r.isMath) notes.push(`= ${r.isRounded ? formatExact(r.exact) : formatNumber(r.value)}`);
    if (r.isRounded) notes.push(t.errors.rounded(formatNumber(r.value)));
    setNote(input, notes.join(', '));
  }
  return r;
}

// Escape renunta la ce ai scris in camp. Abia al doilea Escape inchide fereastra.
function onEscape(input, key, restore) {
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || input.value === input.defaultValue) return;
    e.stopPropagation();
    e.preventDefault();
    whileTyping(() => revertEdit(key));
    setNote(input);
    restore();
  });
}

/** Camp de suma pentru ceva inca neadaugat: `onInput` primeste textul, asa cum e scris. */
export function amountDraft(text, onInput, { wrapClass, ...props } = {}) {
  const input = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: '0', ...props, class: `field field--num ${props.class ?? ''}`.trim(), value: text });
  input.addEventListener('input', () => { onInput(input.value); describeAmount(input); });
  return noted(input, wrapClass);
}

/** Valoarea unui amountDraft, sau null daca nu e buna (atunci arata si de ce). */
export function takeAmount(input) {
  const r = readAmount(input.value);
  if (r.error) { reject(input, t.errors[r.error]); return null; }
  return r.value;
}

/**
 * Suma unui lucru existent. In repaus arata "6.000"; cand intri in ea, arata 6000 si e
 * selectata, deci scrii direct peste. `commit(valoare, optiuni)` e actiunea din store.
 */
export function numberInput(value, commit, { ariaLabel, key, id, className = '', wrapClass } = {}) {
  let current = value;
  let before = value; // la intrarea in camp, pentru Escape
  let justFocused = false;
  const raw = () => (current ? String(current) : '');
  const input = h('input', {
    class: `field field--num ${className}`.trim(), id,
    // type=text (nu number) ca sa poti scrie si expresii gen "50+30"
    type: 'text', inputmode: 'decimal', autocomplete: 'off',
    value: value ? formatNumber(value) : '', placeholder: '0',
    'aria-label': ariaLabel, dataset: key ? { key } : null,
  });

  const showRaw = () => {
    input.value = raw();
    input.defaultValue = input.value;
    input.select();
  };
  input.addEventListener('focus', () => { justFocused = true; before = current; showRaw(); });
  onEscape(input, key, () => { current = before; showRaw(); });
  // Apasarea pune cursorul undeva in numar, dupa focus: prima data selectam tot, din nou.
  input.addEventListener('click', () => {
    if (justFocused && input.selectionStart === input.selectionEnd) input.select();
    justFocused = false;
  });
  input.addEventListener('input', () => {
    justFocused = false;
    const r = describeAmount(input);
    if (r.error) return;
    current = r.value;
    whileTyping(() => commit(r.value, { merge: key }));
  });
  input.addEventListener('blur', () => {
    if (isRendering()) return;
    const r = readAmount(input.value);
    if (r.error) showToast(`${t.errors[r.error]}. ${t.errors.kept(formatNumber(current))}`);
    endEdit();
    requestRender();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (matchMedia('(pointer: coarse)').matches) { input.blur(); return; } // inchide tastatura
    if (readAmount(input.value).error) return;
    endEdit();
    before = current;
    setNote(input);
    showRaw();
  });
  return noted(input, wrapClass);
}

/** Numele unui lucru existent. Gol inseamna "lasa-l cum era" (sau numele implicit). */
export function textInput(value, commit, { key, ...props } = {}) {
  const input = h('input', { type: 'text', autocomplete: 'off', ...props, value, dataset: { key } });
  input.addEventListener('input', () => {
    if (input.value.trim()) whileTyping(() => commit(input.value, { merge: key }));
  });
  onEscape(input, key, () => { input.value = input.defaultValue; });
  input.addEventListener('blur', () => {
    if (isRendering()) return;
    commit(input.value, { merge: key });
    endEdit();
    requestRender();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && matchMedia('(pointer: coarse)').matches) input.blur();
  });
  return input;
}
