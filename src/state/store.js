// state/store.js
// Instanta concreta a store-ului aplicatiei + toate actiunile care modifica starea.
// Interfata (views) apeleaza doar aceste actiuni, nu atinge starea direct.
//
// Starea: { active, months: [{ id, month, date?, currency, people, expenses }], demo? }
// Lunile sunt in ordine; `active` e id-ul celei deschise. Aproape toate actiunile lucreaza
// pe luna deschisa, prin edit(). `demo` exista cat timp aratam exemplul: tine minte cum
// arata fiecare rand la inceput, ca sa stim ce a schimbat omul.

import { createStore } from '../lib/store.js';
import { freshSeed, PERSON_COLORS } from '../data/seed.js';
import { clipIcon, MAX_AMOUNT } from '../core/format.js';
import { nextMonth, monthDate, monthName, dateKey } from '../core/month.js';
import { t } from '../i18n.js';

// Ordinea de ciclare a categoriilor unei cheltuieli
const CATEGORY_CYCLE = ['need', 'want', 'save'];

// Culoarea ajunge in stilul paginii: acceptam doar coduri hex, ca un fisier importat
// sa nu poata strecura altceva (ex: url(...) catre un server strain).
const HEX_COLOR = /^#[0-9a-f]{3,8}$/i;
const SAFE_ID = /^[a-z0-9][\w-]{0,39}$/i;

/**
 * Valideaza si repara starea incarcata din localStorage sau dintr-un fisier. Intoarce o
 * stare curata sau null (daca nu contine nicio luna utilizabila). Accepta si formatul
 * vechi, cu o singura luna direct la radacina.
 */
function sanitizeState(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const seen = new Set();
  const months = (Array.isArray(raw.months) ? raw.months : [raw])
    .map((m) => {
      const clean = sanitizeMonth(m);
      if (!clean) return null;
      const id = typeof m.id === 'string' && SAFE_ID.test(m.id) && !seen.has(m.id) ? m.id : uid('m');
      seen.add(id);
      return { id, ...clean };
    })
    .filter(Boolean);
  if (!months.length) return null;

  const active = months.some((m) => m.id === raw.active) ? raw.active : months.at(-1).id;
  const demo = raw.demo && typeof raw.demo === 'object' && !Array.isArray(raw.demo) ? { demo: raw.demo } : {};
  return { active, months, ...demo };
}

function sanitizeMonth(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (!Array.isArray(raw.people) || !Array.isArray(raw.expenses)) return null;

  // Id-urile trebuie sa fie unice: doua cheltuieli cu acelasi id s-ar sterge impreuna.
  const seen = new Set();
  const cleanId = (id, prefix) => {
    const ok = typeof id === 'string' && SAFE_ID.test(id) && !seen.has(id);
    const clean = ok ? id : uid(prefix);
    seen.add(clean);
    return clean;
  };

  const people = raw.people
    .filter((p) => p && typeof p === 'object')
    .map((p, i) => {
      const person = {
        id: cleanId(p.id, 'p'),
        name: String(p.name ?? t.defaults.person).trim() || t.defaults.person,
        amount: toAmount(p.amount),
        color: HEX_COLOR.test(p.color) ? p.color : PERSON_COLORS[i % PERSON_COLORS.length],
      };
      // Mai multe venituri ale aceleiasi persoane; suma ei e totalul lor
      const incomes = (Array.isArray(p.incomes) ? p.incomes : [])
        .filter((x) => x && typeof x === 'object')
        .map((x) => ({ id: cleanId(x.id, 'v'), name: String(x.name ?? '').trim() || t.defaults.income, amount: toAmount(x.amount) }));
      if (incomes.length > 1) {
        person.incomes = incomes;
        syncAmount(person, incomes);
      }
      return person;
    });
  if (people.length === 0) return null; // avem nevoie de cel putin o persoana

  const peopleIds = new Set(people.map((p) => p.id));
  const cleanOwner = (id) => (typeof id === 'string' && peopleIds.has(id) ? id : null);

  const expenses = raw.expenses
    .filter((e) => e && typeof e === 'object')
    .map((e) => {
      const items = Array.isArray(e.items)
        ? e.items
            .filter((it) => it && typeof it === 'object')
            .map((it) => ({
              id: cleanId(it.id, 'i'),
              name: String(it.name ?? t.defaults.part).trim() || t.defaults.part,
              amount: toAmount(it.amount),
              personId: cleanOwner(it.personId),
              ...(it.rest === true ? { rest: true } : {}),
            }))
        : null;
      const base = {
        id: cleanId(e.id, 'e'),
        icon: (typeof e.icon === 'string' && clipIcon(e.icon)) || '💸',
        name: String(e.name ?? t.defaults.expense).trim() || t.defaults.expense,
        category: CATEGORY_CYCLE.includes(e.category) ? e.category : 'need',
        personId: cleanOwner(e.personId),
      };
      if (items && items.length > 0) {
        base.items = items;
        base.amount = items.reduce((sum, it) => sum + it.amount, 0);
        if (Number.isFinite(e.base)) base.base = toAmount(e.base);
      } else {
        base.amount = toAmount(e.amount);
      }
      return base;
    });

  return {
    currency: (typeof raw.currency === 'string' && raw.currency.trim().slice(0, 8)) || 'RON',
    month: String(raw.month ?? '').trim().slice(0, 60) || monthName(new Date(), t.dateLocale),
    ...(/^\d{4}-(0[1-9]|1[0-2])$/.test(raw.date) ? { date: raw.date } : {}),
    people,
    expenses,
  };
}

function demoState() {
  const seed = freshSeed();
  const demo = Object.fromEntries([...seed.people, ...seed.expenses].map((x) => [x.id, fingerprint(x)]));
  return { active: 'm1', demo, months: [{ id: 'm1', ...seed }] };
}

// Cum arata un rand, doar cu ce vede omul: difera de cel din exemplu daca l-a schimbat.
function fingerprint({ name, amount, category, icon, items, incomes }) {
  const rows = (items ?? incomes ?? []).map((x) => [x.name, x.amount]);
  return JSON.stringify([name, amount, category, icon, rows]);
}

// v8: mai multe luni. v7 (o singura luna) se citeste o data, la trecere.
export const store = createStore(demoState(), {
  persistKey: 'cuib.state.v8', legacyKey: 'cuib.state.v7', sanitize: sanitizeState,
});
export const { undo, redo, canUndo } = store;

/** Bugetul lunii deschise: { id, month, currency, people, expenses } */
export function budget(root = store.get()) {
  return root.months.find((m) => m.id === root.active);
}

function edit(mutator, options) {
  store.update((root) => mutator(budget(root)), options);
}

/** Escape: campul `key` revine la ce era cand ai intrat in el. */
export function revertEdit(key) {
  return store.revertMerge(key);
}

/** S-a terminat de scris intr-un camp: ce urmeaza e alt pas de undo. */
export function endEdit() {
  store.endMerge();
}

// --- Luni ---
export function openMonth(id) {
  store.update((root) => {
    if (root.months.some((m) => m.id === id)) root.active = id;
  }, { record: false });
}

/** Numele lunii pe care ar crea-o startNextMonth() */
export function upcomingMonth() {
  return nextMonth(store.get().months, t.dateLocale).name;
}

// Adauga luna urmatoare la capat si o deschide. Porneste de la ultima luna: cu veniturile
// ei si, daca `withExpenses`, si cu toate cheltuielile.
export function startNextMonth({ withExpenses }) {
  const { name, date } = nextMonth(store.get().months, t.dateLocale);
  store.update((root) => {
    const last = structuredClone(root.months.at(-1));
    const next = { ...last, id: uid('m'), month: name, date, expenses: withExpenses ? last.expenses : [] };
    root.months.push(next);
    root.active = next.id;
    delete root.demo;
  });
}

// Sterge o luna; ultima ramasa nu se poate sterge.
export function removeMonth(id) {
  store.update((root) => {
    const i = root.months.findIndex((m) => m.id === id);
    if (i < 0 || root.months.length === 1) return;
    root.months.splice(i, 1);
    if (root.active === id) root.active = root.months[Math.max(0, i - 1)].id;
  });
}

// --- Venituri / persoane ---
export function addPerson() {
  const id = uid('p');
  edit((s) => {
    const used = s.people.map((p) => p.color);
    const color = PERSON_COLORS.find((c) => !used.includes(c)) || PERSON_COLORS[s.people.length % PERSON_COLORS.length];
    s.people.push({ id, name: `${t.defaults.person} ${s.people.length + 1}`, amount: 0, color });
  });
  return id;
}

export function removePerson(id) {
  edit((s) => {
    if (s.people.length <= 1) return; // pastram cel putin o persoana
    s.people = s.people.filter((p) => p.id !== id);
    for (const e of s.expenses) {
      if (e.personId === id) e.personId = null;
      if (Array.isArray(e.items)) {
        for (const it of e.items) if (it.personId === id) it.personId = null;
      }
    }
  });
}

export function setPersonName(id, name, options) {
  edit((s) => {
    const p = s.people.find((x) => x.id === id);
    if (p) p.name = String(name).trim() || t.defaults.person;
  }, options);
}

export function setPersonAmount(id, amount, options) {
  edit((s) => {
    const p = s.people.find((x) => x.id === id);
    if (p) p.amount = toAmount(amount);
  }, options);
}

// Alt venit al aceleiasi persoane. Primul devine si el un rand cu nume. Intoarce id-ul celui nou.
export function addIncome(personId) {
  const id = uid('v');
  edit((s) => {
    const p = s.people.find((x) => x.id === personId);
    if (!p) return;
    p.incomes ??= [{ id: uid('v'), name: t.defaults.mainIncome, amount: p.amount }];
    p.incomes.push({ id, name: t.defaults.income, amount: 0 });
  });
  return id;
}

export function setIncomeName(personId, incomeId, name, options) {
  edit((s) => {
    const x = s.people.find((p) => p.id === personId)?.incomes?.find((y) => y.id === incomeId);
    if (x) x.name = String(name).trim() || x.name;
  }, options);
}

export function setIncomeAmount(personId, incomeId, amount, options) {
  edit((s) => {
    const p = s.people.find((x) => x.id === personId);
    const x = p?.incomes?.find((y) => y.id === incomeId);
    if (!x) return;
    x.amount = toAmount(amount);
    syncAmount(p, p.incomes);
  }, options);
}

// Cand ramane un singur venit, persoana revine la o suma simpla.
export function removeIncome(personId, incomeId) {
  edit((s) => {
    const p = s.people.find((x) => x.id === personId);
    if (!p?.incomes) return;
    p.incomes = p.incomes.filter((y) => y.id !== incomeId);
    syncAmount(p, p.incomes);
    if (p.incomes.length < 2) delete p.incomes;
  });
}

export function cyclePersonColor(id) {
  edit((s) => {
    const p = s.people.find((x) => x.id === id);
    if (!p) return;
    const i = PERSON_COLORS.indexOf(p.color);
    p.color = PERSON_COLORS[(i + 1) % PERSON_COLORS.length];
  });
}

// Cui apartine o cheltuiala (personId sau null = comun)
export function setExpenseOwner(expenseId, personId) {
  edit((s) => {
    const e = s.expenses.find((x) => x.id === expenseId);
    if (e) e.personId = personId || null;
  });
}

// Cui apartine o sub-cheltuiala (parte)
export function setSubItemOwner(expenseId, itemId, personId) {
  edit((s) => {
    const e = s.expenses.find((x) => x.id === expenseId);
    const it = e && e.items && e.items.find((y) => y.id === itemId);
    if (it) it.personId = personId || null;
  });
}

// --- Cheltuieli ---
export function addExpense({ name, amount, category = 'need', icon = '💸', personId = null }) {
  edit((s) => {
    s.expenses.push({
      id: uid('e'),
      icon,
      name: String(name).trim() || t.defaults.expense,
      amount: toAmount(amount),
      category: CATEGORY_CYCLE.includes(category) ? category : 'need',
      personId: personId || null,
    });
  });
}

export function setExpenseAmount(id, amount, options) {
  edit((s) => {
    const e = s.expenses.find((x) => x.id === id);
    if (e) e.amount = toAmount(amount);
  }, options);
}

export function setExpenseCategory(id, category) {
  edit((s) => {
    const e = s.expenses.find((x) => x.id === id);
    if (e && CATEGORY_CYCLE.includes(category)) e.category = category;
  });
}

export function setExpenseName(id, name, options) {
  edit((s) => {
    const e = s.expenses.find((x) => x.id === id);
    if (e) e.name = String(name).trim() || e.name;
  }, options);
}

export function setExpenseIcon(id, icon) {
  edit((s) => {
    const e = s.expenses.find((x) => x.id === id);
    const clean = clipIcon(icon);
    if (e && clean) e.icon = clean;
  });
}

export function removeExpense(id) {
  edit((s) => {
    s.expenses = s.expenses.filter((x) => x.id !== id);
  });
}

// Muta o cheltuiala in sus (dir=-1) sau in jos (dir=+1), printre cele de acelasi tip:
// pe ecran sunt grupate, deci vecina ei e urmatoarea din grup, nu din lista intreaga.
export function moveExpense(id, dir) {
  edit((s) => {
    const i = s.expenses.findIndex((x) => x.id === id);
    if (i < 0) return;
    let j = i + dir;
    while (s.expenses[j] && s.expenses[j].category !== s.expenses[i].category) j += dir;
    if (!s.expenses[j]) return;
    [s.expenses[i], s.expenses[j]] = [s.expenses[j], s.expenses[i]];
  });
}

// Duplica o cheltuiala (cu id-uri noi) si o insereaza imediat dupa original.
export function duplicateExpense(id) {
  edit((s) => {
    const i = s.expenses.findIndex((x) => x.id === id);
    if (i < 0) return;
    const src = s.expenses[i];
    const copy = {
      ...src,
      id: uid('e'),
      name: `${src.name} (${t.home.copySuffix})`,
      items: Array.isArray(src.items)
        ? src.items.map((it) => ({ ...it, id: uid('i') }))
        : undefined,
    };
    if (!copy.items) delete copy.items;
    s.expenses.splice(i + 1, 0, copy);
  });
}

// --- Sub-cheltuieli (parti ale unei cheltuieli) ---
// O cheltuiala impartita tine minte de la ce suma a pornit (`base`). Ce nu acopera partile sta
// la "Restul" (partea cu `rest: true`), deci suma ramane aceeasi orice parte ai adauga sau ai
// sterge. Creste doar cat timp partile depasesc suma de pornire.
function balance(e) {
  const parts = e.items.filter((it) => !it.rest);
  if (Number.isFinite(e.base)) {
    const old = e.items.find((it) => it.rest);
    const left = e.base - parts.reduce((sum, it) => sum + it.amount, 0);
    // "Restul" sta mereu la sfarsit
    e.items = left > 0
      ? [...parts, { ...(old ?? { id: uid('i'), name: t.defaults.rest, personId: e.personId || null, rest: true }), amount: left }]
      : parts;
  }
  syncAmount(e, e.items);
}

export function addSubItem(expenseId, { name, amount, personId = null }) {
  edit((s) => {
    const e = s.expenses.find((x) => x.id === expenseId);
    if (!e) return;
    if (!e.items?.length) {
      e.base = toAmount(e.amount);
      e.items = [];
    }
    e.items.push({
      id: uid('i'),
      name: String(name).trim() || t.defaults.part,
      amount: toAmount(amount),
      personId: personId || null,
    });
    balance(e);
  });
}

export function setSubItemName(expenseId, itemId, name, options) {
  edit((s) => {
    const it = findItem(s, expenseId, itemId);
    if (!it) return;
    const clean = String(name).trim() || it.name;
    if (clean !== it.name) delete it.rest; // redenumita, e o parte ca oricare alta
    it.name = clean;
  }, options);
}

export function setSubItemAmount(expenseId, itemId, amount, options) {
  edit((s) => {
    const e = s.expenses.find((x) => x.id === expenseId);
    const it = e && e.items && e.items.find((y) => y.id === itemId);
    if (it) {
      // Corectezi o parte: se schimba si suma cheltuielii, nu se muta bani din "Restul"
      const value = toAmount(amount);
      if (Number.isFinite(e.base)) e.base = Math.max(0, e.base + value - it.amount);
      it.amount = value;
      syncAmount(e, e.items);
    }
  }, options);
}

// Ultima parte stearsa lasa cheltuiala cu suma ei, ca un numar simplu: stergi impartirea, nu
// banii. Daca stergi chiar "Restul", el dispare din suma.
export function removeSubItem(expenseId, itemId) {
  edit((s) => {
    const e = s.expenses.find((x) => x.id === expenseId);
    const it = e?.items?.find((y) => y.id === itemId);
    if (!it) return;
    e.items = e.items.filter((y) => y !== it);
    if (it.rest) e.base = Math.max(0, (e.base ?? 0) - it.amount);
    const last = e.items.length ? null : it;
    if (!last) balance(e);
    const only = last ?? (e.items.length === 1 && e.items[0].rest ? e.items[0] : null);
    if (only) {
      e.amount = e.base || only.amount;
      e.personId = only.personId || null;
      delete e.items;
      delete e.base;
    }
  });
}

function findItem(s, expenseId, itemId) {
  const e = s.expenses.find((x) => x.id === expenseId);
  return e && e.items ? e.items.find((y) => y.id === itemId) : null;
}

// Suma unei cheltuieli (sau a unei persoane) cu mai multe randuri e totalul lor
function syncAmount(owner, rows) {
  owner.amount = rows.reduce((sum, x) => sum + toAmount(x.amount), 0);
}

// --- Setari ---
export function setMonth(month, options) {
  store.update((root) => {
    const s = budget(root);
    // Un nume liber ("Vacanta") nu mai spune ce luna e, deci o tinem minte
    s.date ??= dateKey(monthDate(root.months, root.months.indexOf(s)));
    s.month = String(month).trim() || s.month;
  }, options);
}

export function setCurrency(currency) {
  edit((s) => {
    s.currency = String(currency).trim() || s.currency;
  });
}

// --- De la capat ---
/** Inapoi la exemplul de la prima vizita */
export function resetToDemo() {
  store.set(demoState());
}

/** A schimbat sau a adaugat omul ceva in exemplu? */
export function hasOwnData(root = store.get()) {
  const { demo } = root;
  if (!demo) return false;
  const { people, expenses } = budget(root);
  return [...people, ...expenses].some((x) => demo[x.id] !== fingerprint(x));
}

/** Goleste ce a ramas din exemplu si pastreaza ce a pus sau a schimbat omul */
export function keepOwnData() {
  store.update((root) => {
    const own = (x) => root.demo[x.id] !== fingerprint(x);
    const month = budget(root);
    month.expenses = month.expenses.filter(own);
    for (const p of month.people) if (!own(p)) p.amount = 0;
    delete root.demo;
  });
}

/** O singura luna goala, cu un singur venit de completat */
export function startEmpty() {
  const { currency } = budget();
  store.set({
    active: 'm1',
    months: [{
      id: 'm1', currency, month: monthName(new Date(), t.dateLocale), expenses: [],
      people: [{ id: 'p1', name: t.demo.me, amount: 0, color: PERSON_COLORS[0] }],
    }],
  });
}

export function hideDemoNote() {
  store.update((root) => { delete root.demo; }, { record: false });
}

// --- Backup ---
// Copie serializabila a tuturor lunilor (pentru export/download).
// Formatul: versiunea 1 avea o singura luna, direct la radacina; 2 are lista `months`.
export function exportState() {
  const { active, months } = structuredClone(store.get());
  return { app: 'cuib', version: 2, active, months };
}

// Incarca o stare din backup: o validam/reparam intai; daca e valida o aplicam.
// Intoarce true la succes, false daca fisierul nu contine o stare utilizabila.
export function importState(raw) {
  const clean = sanitizeState(raw);
  if (!clean) return false;
  delete clean.demo;
  store.set(clean);
  return true;
}

// --- ajutoare ---
function toNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

// Sumele sunt intregi si pozitive: rotunjim la introducere, ca sa nu existe jumatati de leu.
function toAmount(v) {
  return Math.min(MAX_AMOUNT, Math.max(0, Math.round(toNum(v))));
}

function uid(prefix) {
  return prefix + Math.random().toString(36).slice(2, 9);
}
