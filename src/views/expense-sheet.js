// views/expense-sheet.js
// Aceeasi fereastra pentru o cheltuiala noua si pentru una existenta: nume, suma, tip, cine
// plateste. La una existenta schimbarile se salveaza pe loc si apar si partile + actiunile.

import { h, fragment } from '../lib/dom.js';
import { requestRender, renderNow } from '../lib/render-bus.js';
import { showToast } from '../lib/toast.js';
import { numberInput, textInput, amountDraft, takeAmount, noted, setNote, reject } from '../components/fields.js';
import { formatMoney, readAmount, visibleLength } from '../core/format.js';
import { expenseAmount } from '../core/budget.js';
import { EMOJIS } from '../data/emojis.js';
import { suggestIcon } from '../data/icon-hints.js';
import { t } from '../i18n.js';
import * as actions from '../state/store.js';
import { sheet, openPopup, closePopup } from './popup.js';

const CATEGORIES = ['need', 'want', 'save'];
const BUCKET = { need: 'needs', want: 'wants', save: 'savings' };
const DEFAULT_ICON = '💸';

// Ciorna cheltuielii noi. Ramane daca inchizi fereastra din greseala.
const emptyDraft = () => ({ name: '', amount: '', category: 'need', icon: null, personId: null });
let draft = emptyDraft();
let iconsOpen = false;
let partsOpen = false;
let partDraft = { name: '', amount: '', personId: null };

export function openNewExpense(category, from) {
  iconsOpen = false;
  if (category) draft.category = category;
  openPopup({ type: 'new' }, { from, focus: 'new-name' });
}

export function openExpense(id, from) {
  iconsOpen = false;
  partsOpen = false;
  partDraft = { name: '', amount: '', personId: null };
  openPopup({ type: 'expense', id, onClose: () => savePendingPart(id) }, { from });
}

/** Face o stergere / duplicare si ofera "Anuleaza" in mesajul de jos. */
export function withUndo(message, action) {
  action();
  showToast(message, { label: t.toast.undo, onClick: actions.undo });
}

/* ---------- Cheltuiala noua ---------- */
export function newExpenseSheet(state) {
  const d = draft;
  const icon = () => d.icon ?? suggestIcon(d.name) ?? DEFAULT_ICON;
  const iconEl = iconButton(icon());
  const name = h('input', { class: 'field', id: 'new-name', type: 'text', value: d.name, placeholder: t.sheet.namePlaceholder, autocomplete: 'off', dataset: { key: 'new-name' } });
  name.addEventListener('input', () => {
    d.name = name.value;
    setNote(name);
    if (!d.icon) setIcon(iconEl, icon());
  });
  const amountEl = amountDraft(d.amount, (v) => { d.amount = v; }, { id: 'new-amount', dataset: { key: 'new-amount' } });
  const amount = amountEl.querySelector('input');

  const submit = (again) => {
    if (!d.name.trim()) { reject(name, t.errors.noName); return; }
    const value = takeAmount(amount);
    if (value === null) return;
    const added = d.name.trim();
    const owner = state.people.some((p) => p.id === d.personId) ? d.personId : null;
    actions.addExpense({ name: added, amount: value, category: d.category, icon: icon(), personId: owner });
    draft = { ...emptyDraft(), category: again ? d.category : 'need', personId: again ? owner : null };
    iconsOpen = false;
    if (again) { requestRender('new-name'); renderNow(); } else closePopup();
    showToast(t.toast.added(added), { label: t.toast.undo, onClick: actions.undo });
  };
  // preventDefault: altfel acelasi Enter ar apasa si butonul care primeste focusul
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); amount.focus(); } });
  amount.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(false); } });

  return sheet(t.sheet.newTitle,
    fragment(
      nameAndAmount(iconEl, noted(name), h('div', { class: 'amount-field' }, amountEl, h('span', { class: 'unit' }, state.currency)), 'new-name', 'new-amount'),
      iconsOpen ? iconGrid((em) => { d.icon = em; }) : null,
      typePicker(d.category, (c) => { d.category = c; requestRender(`type:${c}`); }),
      state.people.length > 1 ? ownerPicker(state.people, d.personId, (id) => { d.personId = id; requestRender(`owner:${id ?? ''}`); }) : null,
    ),
    fragment(
      h('button', { class: 'btn btn--ghost', type: 'button', onClick: () => submit(true) }, t.sheet.addAnother),
      h('button', { class: 'btn btn--primary', type: 'button', onClick: () => submit(false) }, t.sheet.add),
    ),
  );
}

/* ---------- Cheltuiala existenta ---------- */
export function expenseSheet(state, id) {
  const e = state.expenses.find((x) => x.id === id);
  if (!e) return null;
  // "Gata" cu o parte scrisa pe jumatate: o adauga, sau arata ce lipseste. Nu o arunca.
  const done = () => { if (checkPendingPart()) closePopup(); };
  const hasParts = Boolean(e.items?.length);
  const multi = state.people.length > 1;
  const same = state.expenses.filter((x) => x.category === e.category);
  const at = same.indexOf(e);

  const name = textInput(e.name, (v, o) => actions.setExpenseName(id, v, o), { class: 'field', id: 'edit-name', key: 'edit-name' });
  const amount = hasParts
    ? h('div', { class: 'amount-total', title: t.sheet.sumOfParts }, formatMoney(expenseAmount(e), state.currency))
    : h('div', { class: 'amount-field' },
        numberInput(e.amount, (v, o) => actions.setExpenseAmount(id, v, o), { id: 'edit-amount', ariaLabel: t.home.amountAria(e.name), key: 'edit-amount' }),
        h('span', { class: 'unit' }, state.currency));
  amount.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); done(); } });

  const quiet = (label, onClick, { danger, disabled } = {}) => h('button', {
    class: `quiet-btn ${danger ? 'quiet-btn--danger' : ''}`.trim(), type: 'button', disabled: Boolean(disabled), onClick,
  }, label);

  return sheet(t.sheet.editTitle,
    fragment(
      nameAndAmount(iconButton(e.icon || DEFAULT_ICON), name, amount, 'edit-name', hasParts ? null : 'edit-amount'),
      iconsOpen ? iconGrid((em) => actions.setExpenseIcon(id, em)) : null,
      typePicker(e.category, (c) => actions.setExpenseCategory(id, c)),
      multi && !hasParts ? ownerPicker(state.people, e.personId ?? null, (pid) => actions.setExpenseOwner(id, pid)) : null,
      hasParts || partsOpen
        ? partsSection(e, state)
        : h('button', { class: 'link-btn', type: 'button', dataset: { key: 'parts-open' }, onClick: () => { partsOpen = true; requestRender('part-name'); } }, t.sheet.splitInParts),
      h('div', { class: 'quiet-row' },
        same.length > 1 ? quiet(t.sheet.up, () => actions.moveExpense(id, -1), { disabled: at === 0 }) : null,
        same.length > 1 ? quiet(t.sheet.down, () => actions.moveExpense(id, 1), { disabled: at === same.length - 1 }) : null,
        quiet(t.sheet.duplicate, () => { closePopup(); withUndo(t.toast.duplicated(e.name), () => actions.duplicateExpense(id)); }),
        quiet(t.common.delete, () => { closePopup(); withUndo(t.toast.deleted(e.name), () => actions.removeExpense(id)); }, { danger: true }),
      ),
    ),
    h('button', { class: 'btn btn--primary', type: 'button', onClick: done }, t.sheet.done),
  );
}

/* ---------- Bucati comune ---------- */
function nameAndAmount(iconEl, name, amount, nameId, amountId) {
  return h('div', { class: 'form-row' },
    h('div', { class: 'form-col form-col--icon' }, h('span', { class: 'form-label', 'aria-hidden': 'true' }, t.sheet.icon), iconEl),
    h('div', { class: 'form-col form-col--name' }, h('label', { class: 'form-label', for: nameId }, t.sheet.name), name),
    h('div', { class: 'form-col form-col--amount' }, h(amountId ? 'label' : 'span', { class: 'form-label', for: amountId }, t.sheet.amount), amount),
  );
}

// Mai multe caractere (ex: "ETF") sau o litera se micsoreaza ca sa incapa in patratel.
export function iconClass(icon) {
  const n = visibleLength(icon);
  return n > 1 || /^[\x20-\x7E]$/.test(icon) ? `icon-box--text len-${Math.min(n, 4)}` : '';
}
function setIcon(el, icon) {
  el.textContent = icon;
  el.className = `icon-box icon-pick ${iconClass(icon)}`.trim();
}
function iconButton(icon) {
  const el = h('button', { type: 'button', title: t.home.iconTitle, 'aria-label': t.home.iconTitle, 'aria-expanded': String(iconsOpen), dataset: { key: 'icon' },
    onClick: () => { iconsOpen = !iconsOpen; requestRender('icon'); } });
  setIcon(el, icon);
  return el;
}
function iconGrid(onPick) {
  const pick = (em) => { iconsOpen = false; onPick(em); requestRender('icon'); };
  const free = h('input', { class: 'field', type: 'text', placeholder: t.home.emojiPlaceholder, 'aria-label': t.home.emojiAria });
  const useFree = () => { if (free.value.trim()) pick(free.value.trim()); };
  free.addEventListener('keydown', (e) => { if (e.key === 'Enter') useFree(); });
  return h('div', { class: 'icon-panel' },
    h('div', { class: 'emoji-grid' }, ...EMOJIS.map((em) => h('button', { class: 'emoji-cell', type: 'button', onClick: () => pick(em) }, em))),
    h('div', { class: 'emoji-free-row' }, free, h('button', { class: 'btn btn--ghost', type: 'button', onClick: useFree }, t.home.emojiOk)),
  );
}

// Tipul, cu o explicatie scurta sub el: "nevoie" sau "dorinta" nu e evident pentru toata lumea.
function typePicker(active, onPick) {
  return h('div', { class: 'form-col' },
    h('span', { class: 'form-label' }, t.sheet.type),
    h('div', { class: 'cat-select', role: 'group', 'aria-label': t.sheet.type },
      ...CATEGORIES.map((c) => h('button', {
        class: `cat-opt cat-opt--${c} ${c === active ? 'is-active' : ''}`.trim(), type: 'button',
        'aria-pressed': String(c === active), dataset: { key: `type:${c}` }, onClick: () => onPick(c),
      }, t.cat[c]))),
    h('p', { class: 'form-hint' }, t.rule.buckets[BUCKET[active]].desc),
  );
}

function ownerPicker(people, active, onPick) {
  const option = (id, label, color) => h('button', {
    class: `owner-opt ${id === active ? 'is-active' : ''}`.trim(), type: 'button',
    'aria-pressed': String(id === active), dataset: { key: `owner:${id ?? ''}` }, onClick: () => onPick(id),
  }, color ? h('span', { class: 'dot', style: { background: color } }) : null, label);
  return h('div', { class: 'form-col' },
    h('span', { class: 'form-label' }, t.sheet.whoPays),
    h('div', { class: 'owner-select', role: 'group', 'aria-label': t.sheet.whoPays },
      option(null, t.common.common), ...people.map((p) => option(p.id, p.name, p.color))),
    h('p', { class: 'form-hint' }, active ? t.sheet.personalHint : t.sheet.sharedHint),
  );
}

function ownerSelect(people, value, onPick, label, key) {
  return h('select', { class: 'field part-owner', 'aria-label': label, dataset: { key }, onChange: (e) => onPick(e.target.value || null) },
    h('option', { value: '', selected: !value }, t.common.common),
    ...people.map((p) => h('option', { value: p.id, selected: p.id === value }, p.name)));
}

function partsSection(e, state) {
  const multi = state.people.length > 1;
  const row = (it) => h('div', { class: 'part-row' },
    textInput(it.name, (v, o) => actions.setSubItemName(e.id, it.id, v, o), { class: 'field part-name', 'aria-label': t.home.partNameAria, key: `s-name:${it.id}` }),
    multi ? ownerSelect(state.people, it.personId, (pid) => actions.setSubItemOwner(e.id, it.id, pid), `${t.sheet.whoPays} ${it.name}`, `s-owner:${it.id}`) : null,
    numberInput(it.amount, (v, o) => actions.setSubItemAmount(e.id, it.id, v, o), { ariaLabel: t.home.partAmountAria(it.name), key: `s-amount:${it.id}`, wrapClass: 'part-amount' }),
    h('button', { class: 'icon-btn icon-btn--danger', type: 'button', 'aria-label': t.home.delPartAria(it.name),
      onClick: () => withUndo(t.toast.deleted(it.name), () => actions.removeSubItem(e.id, it.id)) }, '×'),
  );

  const d = partDraft;
  const name = h('input', { class: 'field part-name', type: 'text', value: d.name, placeholder: t.sheet.partPlaceholder, 'aria-label': t.home.addPartNameAria, autocomplete: 'off', dataset: { key: 'part-name' } });
  name.addEventListener('input', () => { d.name = name.value; name.removeAttribute('aria-invalid'); });
  const amountEl = amountDraft(d.amount, (v) => { d.amount = v; }, { wrapClass: 'part-amount', 'aria-label': t.home.addPartAmountAria, dataset: { key: 'part-amount' } });
  const amount = amountEl.querySelector('input');
  const submit = () => {
    if (!checkPendingPart({ required: true })) return;
    savePendingPart(e.id);
    requestRender('part-name');
    renderNow();
  };
  name.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); amount.focus(); } });
  amount.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); submit(); } });

  return h('div', { class: 'form-col parts' },
    h('span', { class: 'form-label' }, t.sheet.parts),
    ...(e.items ?? []).map(row),
    h('div', { class: 'part-row' },
      name,
      multi ? ownerSelect(state.people, d.personId, (pid) => { d.personId = pid; }, t.sheet.whoPays, 'part-owner') : null,
      amountEl,
      h('button', { class: 'part-add', type: 'button', title: t.home.addPart, 'aria-label': t.home.addPart, onClick: submit }, '+'),
    ),
    h('p', { class: 'form-hint' }, (e.items ?? []).some((it) => it.rest) || !e.items ? t.sheet.restHint : t.sheet.partsHint),
  );
}

/* Partea scrisa in randul gol, inca neadaugata */
const partField = (key) => document.querySelector(`[data-key="${key}"]`);

// True daca nu e nimic inceput sau daca ce e scris se poate adauga; altfel arata ce lipseste.
function checkPendingPart({ required = false } = {}) {
  const d = partDraft;
  const name = partField('part-name');
  if (!name || (!required && !d.name.trim() && !d.amount.trim())) return true;
  if (!d.name.trim()) { reject(name); return false; }
  const amount = partField('part-amount');
  if (!d.amount.trim()) { reject(amount, t.errors.noAmount); return false; }
  return takeAmount(amount) !== null;
}

function savePendingPart(expenseId) {
  const d = partDraft;
  const { value, error } = readAmount(d.amount);
  partDraft = { name: '', amount: '', personId: null };
  if (d.name.trim() && d.amount.trim() && !error) actions.addSubItem(expenseId, { name: d.name, amount: value, personId: d.personId });
}
