// views/home.js - ecranul Buget: luna, veniturile, cine cat plateste, cheltuielile pe tipuri
// si, mereu la vedere, cat a ramas.
import { h, svgFromString } from '../lib/dom.js';
import { requestRender, renderNow } from '../lib/render-bus.js';
import { confirmDialog, chooseDialog } from '../lib/dialog.js';
import { money } from '../components/ui.js';
import { numberInput, textInput } from '../components/fields.js';
import { formatMoney, formatNumber, formatPercent } from '../core/format.js';
import { computeBudget, paymentSplit, expenseAmount, expenseOwnerId } from '../core/budget.js';
import { t } from '../i18n.js';
import * as actions from '../state/store.js';
import { popup, openPopup, closePopup, sheet } from './popup.js';
import { tipsSheet } from './tips.js';
import { openNewExpense, openExpense, newExpenseSheet, expenseSheet, iconClass, withUndo } from './expense-sheet.js';

const GROUPS = [
  { cat: 'need', bucket: 'needs', sum: 'needs' },
  { cat: 'want', bucket: 'wants', sum: 'wants' },
  { cat: 'save', bucket: 'savings', sum: 'saved' },
];
const arrow = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const LEFT_SVG = arrow('m15 6-6 6 6 6');
const RIGHT_SVG = arrow('m9 6 6 6-6 6');
const DOWN_SVG = arrow('m6 9 6 6 6-6');
const PLUS_SVG = arrow('M12 5v14M5 12h14');

export function home(state) {
  const b = computeBudget(state);
  const cur = state.currency;
  // Pe telefon totul curge pe o coloana. Pe calculator: banii in stanga, cheltuielile in dreapta.
  return h('section', { class: 'screen screen--cols' },
    h('div', { class: 'col-side' },
      monthNav(),
      actions.store.get().demo ? demoNote() : null,
      incomeHero(state, b),
      state.people.length > 1 ? splitCard(paymentSplit(state), cur) : null,
    ),
    h('div', { class: 'col-main' }, ...GROUPS.map((g) => group(g, state, b))),
    leftBar(b, cur),
    popupLayer(state),
  );
}

// Fereastra deschisa se randeaza la nivelul ecranului, nu in interiorul unui card.
function popupLayer(state) {
  const p = popup();
  if (p?.type === 'new') return newExpenseSheet(state);
  if (p?.type === 'expense') return expenseSheet(state, p.id);
  if (p?.type === 'months') return monthsSheet();
  if (p?.type === 'tips') return tipsSheet();
  return null;
}

/* ---------- Exemplul de la prima vizita ---------- */
function demoNote() {
  return h('div', { class: 'demo-note' },
    h('span', { class: 'demo-text' }, t.home.demoNote),
    h('button', { class: 'btn btn--primary', type: 'button', onClick: () => {
      withUndo(t.toast.emptied, actions.startEmpty);
      requestRender('p-amount:p1'); // direct la primul lucru de completat
      renderNow();
    } }, t.home.demoStart),
    h('button', { class: 'icon-btn', type: 'button', title: t.home.demoHide, 'aria-label': t.home.demoHide,
      onClick: () => actions.hideDemoNote() }, '×'),
  );
}

/* ---------- Luna: sageti intre luni, lista la apasarea numelui ---------- */
function monthNav() {
  const { active, months } = actions.store.get();
  const i = months.findIndex((m) => m.id === active);
  const step = (to, svg, label, key) => h('button', {
    class: 'month-step', type: 'button', 'aria-label': label, title: label, disabled: !months[to], dataset: { key },
    onClick: () => actions.openMonth(months[to].id),
  }, svgFromString(svg));
  const several = months.length > 1; // cu o singura luna, sagetile n-ar duce nicaieri
  return h('div', { class: `month-nav ${several ? '' : 'month-nav--single'}`.trim() },
    several ? step(i - 1, LEFT_SVG, t.home.monthPrev, 'month-prev') : null,
    h('button', { class: 'month-name', type: 'button', title: t.home.months, dataset: { key: 'months' },
      onClick: () => openPopup({ type: 'months' }, { from: 'months' }) },
      h('span', { class: 'month-name-text' }, months[i].month), svgFromString(DOWN_SVG)),
    several ? step(i + 1, RIGHT_SVG, t.home.monthNext, 'month-next') : null,
  );
}

function monthsSheet() {
  const { active, months } = actions.store.get();
  const upcoming = actions.upcomingMonth();
  const current = months.find((m) => m.id === active);

  const row = (m) => {
    const left = computeBudget(m).unallocated;
    const isActive = m.id === active;
    return h('button', {
      class: `month-item ${isActive ? 'is-active' : ''}`.trim(), type: 'button', 'aria-current': isActive ? 'true' : null,
      onClick: () => { closePopup(); actions.openMonth(m.id); },
    },
      h('span', { class: 'month-item-name' }, m.month),
      h('span', { class: `month-item-left ${left < 0 ? 'is-over' : ''}`.trim() },
        left < 0 ? t.home.monthOver(formatMoney(-left, m.currency)) : t.home.monthLeft(formatMoney(left, m.currency))),
    );
  };

  const start = async () => {
    closePopup();
    const upcoming = actions.upcomingMonth(); // numele se poate schimba cat e deschisa fereastra
    const choice = await chooseDialog({
      title: t.home.monthStart(upcoming),
      options: [
        { label: t.home.nextAll, desc: t.home.nextAllDesc(months.at(-1).month), value: 'all' },
        { label: t.home.nextIncome, desc: t.home.nextIncomeDesc, value: 'income' },
      ],
    });
    if (choice) withUndo(t.toast.monthStarted(upcoming), () => actions.startNextMonth({ withExpenses: choice === 'all' }));
  };

  const askDelete = async () => {
    closePopup();
    const ok = await confirmDialog(t.home.monthDeleteConfirm(current.month), { title: t.home.monthDelete(current.month), okLabel: t.common.delete, cancelLabel: t.common.cancel, danger: true });
    if (ok) withUndo(t.toast.deleted(current.month), () => actions.removeMonth(current.id));
  };

  return sheet(t.home.months, [
    h('div', { class: 'month-list' }, ...[...months].reverse().map(row)), // cea mai noua sus
    h('div', { class: 'form-col' },
      h('label', { class: 'form-label', for: 'month-rename' }, t.home.monthRename),
      textInput(current.month, actions.setMonth, { class: 'field', id: 'month-rename', key: 'month' })),
    months.length > 1
      ? h('div', { class: 'quiet-row' }, h('button', { class: 'quiet-btn quiet-btn--danger', type: 'button', onClick: askDelete }, t.home.monthDelete(current.month)))
      : null,
  ], h('button', { class: 'btn btn--primary', type: 'button', onClick: start }, t.home.monthStart(upcoming)));
}

/* ---------- Venituri ---------- */
function incomeHero(state, b) {
  return h('div', { class: 'card hero' },
    h('span', { class: 'hero-label' }, t.home.heroLabel),
    money(b.income, state.currency, { big: true }),
    h('div', { class: 'people' },
      ...state.people.map((p) => personBox(p, state)),
      h('button', { class: 'person-add', type: 'button', dataset: { key: 'p-add' },
        onClick: () => addIncomeOrPerson(state) }, t.home.addIncome),
    ),
  );
}

// "Alt venit" si "alta persoana" inseamna lucruri diferite: cheltuielile se impart intre
// persoane, nu intre salariul si bursa aceluiasi om. Deci intrebam.
async function addIncomeOrPerson({ people }) {
  const single = people.length === 1;
  const choice = await chooseDialog({
    title: t.home.addWhat,
    options: [
      ...people.map((p) => ({ label: single ? t.home.moreIncome : t.home.moreIncomeFor(p.name), desc: single ? t.home.moreIncomeDesc : null, value: p.id })),
      { label: t.home.newPerson, desc: t.home.newPersonDesc, value: 'person' },
    ],
  });
  if (!choice) return;
  const key = choice === 'person' ? `p-name:${actions.addPerson()}` : `v-name:${actions.addIncome(choice)}`;
  requestRender(key, { select: true });
  renderNow();
}

function personBox(p, state) {
  const multi = state.people.length > 1;
  const del = (key, name, onClick) => h('button', { class: 'person-del', type: 'button', title: t.home.delPersonTitle(name), 'aria-label': t.home.delPersonTitle(name), dataset: { key }, onClick }, '×');
  // Suma si × stau impreuna: cand numele e lung, coboara amandoua pe randul urmator
  const amount = (content, remove = null) => h('div', { class: 'partner-amount' }, content, h('span', { class: 'unit' }, state.currency), remove);
  return h('div', { class: 'person' },
    h('div', { class: 'person-row' },
      // Culoarea conteaza doar cand sunt mai multi
      multi ? h('button', {
        class: 'swatch', type: 'button', title: t.home.colorTitle, 'aria-label': `${t.home.colorTitle}: ${p.name}`, style: { background: p.color }, dataset: { key: `p-color:${p.id}` },
        onClick: () => actions.cyclePersonColor(p.id),
      }) : null,
      textInput(p.name, (v, o) => actions.setPersonName(p.id, v, o), { class: 'person-name', 'aria-label': t.home.personNameAria, key: `p-name:${p.id}` }),
      amount(p.incomes
        ? h('span', { class: 'person-total' }, formatNumber(p.amount))
        : numberInput(p.amount, (v, o) => actions.setPersonAmount(p.id, v, o), { ariaLabel: t.home.incomeAria(p.name), key: `p-amount:${p.id}`, className: 'partner-input' }),
      multi ? del(`p-del:${p.id}`, p.name, () => withUndo(t.toast.deleted(p.name), () => actions.removePerson(p.id))) : null),
    ),
    ...(p.incomes ?? []).map((x) => h('div', { class: 'person-row person-row--income' },
      textInput(x.name, (v, o) => actions.setIncomeName(p.id, x.id, v, o), { class: 'person-name', 'aria-label': t.home.incomeNameAria, key: `v-name:${x.id}` }),
      amount(numberInput(x.amount, (v, o) => actions.setIncomeAmount(p.id, x.id, v, o), { ariaLabel: t.home.incomeAria(x.name), key: `v-amount:${x.id}`, className: 'partner-input' }),
      del(`v-del:${x.id}`, x.name, () => withUndo(t.toast.deleted(x.name), () => actions.removeIncome(p.id, x.id)))),
    )),
  );
}

/* ---------- Cine cat plateste ---------- */
function splitCard(split, cur) {
  const personal = split.some((s) => s.personal > 0);
  return h('div', { class: 'card split' },
    h('h2', { class: 'split-title' }, t.home.splitTitle),
    ...split.map((s) => h('div', { class: 'split-item' },
      h('span', { class: 'dot', style: { background: s.color } }),
      h('span', { class: 'split-name' }, s.name),
      h('span', { class: `split-amount ${s.over > 0 ? 'is-over' : ''}`.trim() }, formatMoney(s.total, cur)),
    )),
    h('div', { class: 'split-bar', 'aria-hidden': 'true' },
      ...split.map((s) => h('div', { class: 'split-seg', style: { flex: `${s.total} 1 0px`, background: s.color } }))),
    h('p', { class: 'split-hint' }, personal ? t.home.splitHintPersonal : t.home.splitHint),
    ...split.filter((s) => s.over > 0).map((s) => h('div', { class: 'split-warn' }, t.home.splitWarn(s.name, formatMoney(s.over, cur)))),
  );
}

/* ---------- Cheltuielile, grupate pe tipuri ---------- */
function group({ cat, bucket, sum }, state, b) {
  const items = state.expenses.filter((e) => e.category === cat);
  const name = t.catPlural[cat];
  return h('section', { class: 'group' },
    h('div', { class: 'group-head' },
      h('span', { class: `dot dot--${cat}` }),
      h('h2', { class: 'group-name' }, name),
      h('span', { class: 'group-sum' }, formatMoney(b[sum], state.currency)),
      h('button', { class: 'group-add', type: 'button', title: t.home.addTo(name), 'aria-label': t.home.addTo(name), dataset: { key: `add:${cat}` },
        onClick: () => openNewExpense(cat, `add:${cat}`) }, svgFromString(PLUS_SVG)),
    ),
    items.length
      ? h('ul', { class: 'stack' }, ...items.map((e) => expenseRow(e, state)))
      : h('p', { class: 'group-empty' }, t.home.groupEmpty(t.rule.buckets[bucket].desc)),
  );
}

// Un rand: apasi oriunde ca sa-l deschizi; suma se poate schimba direct, fara sa-l deschizi.
function expenseRow(e, state) {
  const parts = e.items?.length ?? 0;
  const key = `e:${e.id}`;
  const icon = e.icon || '•';
  return h('li', { class: 'row-wrap' },
    h('div', { class: 'row-head', onClick: () => openExpense(e.id, key) },
      h('span', { class: `icon-box icon-box--md ${iconClass(icon)}`.trim(), 'aria-hidden': 'true' }, icon),
      h('div', { class: 'row-main' },
        h('span', { class: 'row-name' }, e.name),
        rowDetails(e, state, parts),
      ),
      parts
        ? h('span', { class: 'amount-sum', title: t.sheet.sumOfParts }, formatNumber(expenseAmount(e)))
        : h('span', { class: 'row-amount', onClick: (ev) => ev.stopPropagation() },
            numberInput(e.amount, (v, o) => actions.setExpenseAmount(e.id, v, o), { ariaLabel: t.home.amountAria(e.name), key: `e-amount:${e.id}`, className: 'amount-input' })),
      h('button', { class: 'chev', type: 'button', 'aria-label': t.home.editAria(e.name), dataset: { key } }, svgFromString(RIGHT_SVG)),
    ),
  );
}

function rowDetails(e, state, parts) {
  const bits = [];
  if (state.people.length > 1) {
    const owner = state.people.find((p) => p.id === expenseOwnerId(e));
    const mixed = !owner && parts > 0 && e.items.some((it) => it.personId);
    if (owner) bits.push(h('span', { class: 'dot', style: { background: owner.color } }), owner.name);
    else bits.push(mixed ? t.home.ownerMixed : t.common.common);
  }
  if (parts) bits.push(bits.length ? ` · ${t.home.partsCount(parts)}` : t.home.partsCount(parts));
  return bits.length ? h('span', { class: 'row-sub' }, ...bits) : null;
}

/* ---------- Cat a ramas ---------- */
// E raspunsul pe care il cauti, deci sta lipit de marginea de jos cat timp derulezi, cu
// butonul de adaugare langa el.
function leftBar(b, cur) {
  const over = b.unallocated < 0;
  return h('div', { class: `left-bar ${over ? 'is-negative' : ''}`.trim() },
    h('div', { class: 'left-text' },
      h('span', { class: 'left-label' }, over ? t.home.overBudget : t.home.left),
      h('span', { class: 'left-value' }, formatMoney(Math.abs(b.unallocated), cur)),
      b.income > 0
        ? h('span', { class: 'left-sub' }, over
            ? t.home.overSub(formatNumber(b.totalOut), formatMoney(b.income, cur))
            : t.home.ofIncome(formatPercent(b.unallocatedRate), formatMoney(b.income, cur)))
        : null,
    ),
    h('button', { class: 'btn btn--primary', type: 'button', dataset: { key: 'add' }, onClick: () => openNewExpense(null, 'add') }, t.home.addExpense),
  );
}
