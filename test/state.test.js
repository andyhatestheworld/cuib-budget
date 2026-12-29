import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as s from '../src/state/store.js';

const base = () => ({
  currency: 'EUR', month: 'May 2026',
  people: [{ id: 'p1', name: 'Ana', amount: 5000, color: '#2f76d6' }, { id: 'p2', name: 'Dan', amount: 3000, color: '#e0447a' }],
  expenses: [{ id: 'e1', icon: '🏠', name: 'Rent', amount: 1000, category: 'need', personId: 'p2' }],
});
const get = () => s.budget();
const root = () => s.store.get();
beforeEach(() => assert.equal(s.importState(base()), true));

test('what is exported can be imported back unchanged', () => {
  s.addSubItem('e1', { name: 'Parking', amount: 50, personId: 'p1' });
  s.startNextMonth({ withExpenses: true });
  const before = structuredClone(root());
  const file = JSON.parse(JSON.stringify(s.exportState()));
  assert.equal(file.version, 2);
  s.resetToDemo();
  assert.equal(s.importState(file), true);
  assert.deepEqual(root(), before);
});

test('files that are not Cuib data are refused and change nothing', () => {
  const before = structuredClone(get());
  for (const bad of [null, 1, 'x', [], {}, { people: [] }, { people: [], expenses: [] }, { people: [null], expenses: [] }, { people: {}, expenses: {} }, { months: [] }, { months: [null, {}] }, { months: 'x' }]) {
    assert.equal(s.importState(bad), false);
  }
  assert.deepEqual(get(), before);
});

test('wrong values in a file are repaired', () => {
  const raw = base();
  raw.people[0].amount = -5; raw.people[1].amount = 'abc'; raw.currency = '  ';
  raw.expenses = [null, { name: '', amount: 1e30, category: 'other', personId: 'nobody', icon: 5 }];
  assert.equal(s.importState(raw), true);
  assert.deepEqual(get().people.map((p) => p.amount), [0, 0]);
  assert.equal(get().currency, 'RON');
  const [e] = get().expenses;
  assert.equal(e.amount, 1e12);
  assert.deepEqual([e.category, e.personId, e.icon], ['need', null, '💸']);
});

test('a color from a file can only be a hex color', () => {
  const raw = base();
  raw.people[0].color = 'url(https://example.com/track.png)';
  s.importState(raw);
  assert.match(get().people[0].color, /^#[0-9a-f]{6}$/);
});

test('duplicate or odd ids in a file are replaced', () => {
  const raw = base();
  raw.expenses = ['e1', 'e1', '__proto__', '__new__'].map((id) => ({ id, name: 'x', amount: 1, category: 'need' }));
  s.importState(raw);
  const ids = get().expenses.map((e) => e.id);
  assert.equal(new Set(ids).size, 4);
  assert.ok(ids.every((id) => !id.startsWith('__')));
  s.removeExpense('e1');
  assert.equal(get().expenses.length, 3);
});

test('parts are taken out of the amount, and the rest keeps the owner', () => {
  const parts = () => get().expenses[0].items?.map((i) => [i.amount, i.personId]);
  s.addSubItem('e1', { name: 'Parking', amount: 400 });
  assert.equal(get().expenses[0].amount, 1000);
  assert.deepEqual(parts(), [[400, null], [600, 'p2']]);
  s.addSubItem('e1', { name: 'Garden', amount: 600, personId: 'p1' });
  assert.equal(get().expenses[0].amount, 1000);
  assert.deepEqual(parts(), [[400, null], [600, 'p1']], 'nothing is left, so there is no rest');
  s.addSubItem('e1', { name: 'Extra', amount: 50 });
  assert.equal(get().expenses[0].amount, 1050);
});

test('a part bigger than the amount raises it', () => {
  s.addSubItem('e1', { name: 'All', amount: 1500 });
  assert.deepEqual([get().expenses[0].amount, get().expenses[0].items.length], [1500, 1]);
});

test('a part that was too big can be deleted, and the amount comes back', () => {
  s.setExpenseAmount('e1', 700);
  s.addSubItem('e1', { name: 'Water', amount: 200 });
  s.addSubItem('e1', { name: 'Gas', amount: 600 });
  assert.equal(get().expenses[0].amount, 800);
  s.removeSubItem('e1', get().expenses[0].items[1].id);
  const [e] = get().expenses;
  assert.deepEqual([e.amount, e.items.map((i) => i.amount)], [700, [200, 500]]);
  assert.equal(e.items[1].personId, 'p2', 'the rest goes back to the owner');
});

test('the only part, too big, can be deleted too', () => {
  s.addSubItem('e1', { name: 'All', amount: 1500 });
  s.removeSubItem('e1', get().expenses[0].items[0].id);
  assert.deepEqual([get().expenses[0].amount, get().expenses[0].items], [1000, undefined]);
});

test('any order of adding and deleting parts keeps the amount', () => {
  let seed = 7;
  const rnd = (max) => (seed = (seed * 48271) % 2147483647) % max;
  s.addSubItem('e1', { name: 'first', amount: 10 });
  for (let k = 0; k < 400; k++) {
    const parts = (get().expenses[0].items ?? []).filter((i) => !i.rest);
    if (parts.length > 1 && rnd(2)) s.removeSubItem('e1', parts[rnd(parts.length)].id);
    else if (parts.length < 6) s.addSubItem('e1', { name: 'x', amount: rnd(700) });
    const { amount, items } = get().expenses[0];
    const sum = items.filter((i) => !i.rest).reduce((a, i) => a + i.amount, 0);
    assert.equal(amount, Math.max(1000, sum));
  }
});

test('correcting a part changes the amount by the same difference', () => {
  s.addSubItem('e1', { name: 'Market', amount: 400 });
  s.setSubItemAmount('e1', get().expenses[0].items[0].id, 550);
  assert.deepEqual([get().expenses[0].amount, get().expenses[0].items.map((i) => i.amount)], [1150, [550, 600]]);
});

test('only what the user changed survives clearing the example', () => {
  s.resetToDemo();
  assert.equal(s.hasOwnData(), false);
  s.setPersonAmount('p1', 4200);
  s.setExpenseAmount('e1', 1300);
  s.addExpense({ name: 'Gym', amount: 100, category: 'want' });
  assert.equal(s.hasOwnData(), true);
  assert.equal(s.importState(JSON.parse(JSON.stringify(root()))), true, 'a saved file is not an example any more');
  s.undo();
  s.keepOwnData();
  assert.deepEqual([get().people[0].amount, get().expenses.map((e) => e.amount), root().demo], [4200, [1300, 100], undefined]);
});

test('an income left as in the example is emptied, not kept', () => {
  s.resetToDemo();
  s.addExpense({ name: 'Gym', amount: 100 });
  s.keepOwnData();
  assert.deepEqual([get().people[0].amount, get().expenses.length], [0, 1]);
});

test('Escape gives up what was typed, without leaving an undo step', () => {
  s.setPersonAmount('p1', 1);
  const before = structuredClone(root());
  for (const v of [2, 25]) s.setPersonAmount('p1', v, { merge: 'x' });
  assert.equal(s.revertEdit('x'), true);
  assert.deepEqual(root(), before);
  assert.equal(s.revertEdit('x'), false);
  s.undo();
  assert.equal(get().people[0].amount, 5000);
});

test('deleting parts never deletes money', () => {
  s.addSubItem('e1', { name: 'Parking', amount: 400 });
  s.addSubItem('e1', { name: 'Garden', amount: 100 });
  s.removeSubItem('e1', get().expenses[0].items[0].id);
  assert.equal(get().expenses[0].amount, 1000);
  s.removeSubItem('e1', get().expenses[0].items[0].id);
  const [e] = get().expenses;
  assert.deepEqual([e.amount, e.items, e.personId], [1000, undefined, 'p2']);
});

test('several incomes of one person count as one person', () => {
  const id = s.addIncome('p1');
  s.setIncomeAmount('p1', id, 900);
  assert.equal(get().people.length, 2);
  assert.deepEqual([get().people[0].amount, get().people[0].incomes.map((x) => x.amount)], [5900, [5000, 900]]);
  const saved = JSON.parse(JSON.stringify(s.exportState()));
  s.resetToDemo();
  s.importState(saved);
  assert.equal(get().people[0].incomes[1].amount, 900);
  s.removeIncome('p1', get().people[0].incomes[0].id);
  assert.deepEqual([get().people[0].amount, get().people[0].incomes], [900, undefined]);
});

test('what is typed in one field is one undo step', () => {
  const before = structuredClone(root());
  for (const v of [6, 60, 600]) s.setPersonAmount('p1', v, { merge: 'x' });
  s.endEdit();
  s.setPersonAmount('p1', 7, { merge: 'x' });
  s.undo();
  assert.equal(get().people[0].amount, 600);
  s.undo();
  assert.deepEqual(root(), before);
});

test('deleting a person makes their expenses shared, and the last person stays', () => {
  s.addSubItem('e1', { name: 'Parking', amount: 50, personId: 'p2' });
  s.removePerson('p2');
  const [e] = get().expenses;
  assert.equal(e.personId, null);
  assert.ok(e.items.every((i) => i.personId === null));
  s.removePerson('p1');
  assert.equal(get().people.length, 1);
});

test('a duplicate has its own ids and sits right after the original', () => {
  s.addSubItem('e1', { name: 'Parking', amount: 50 });
  s.addExpense({ name: 'Food', amount: 10 });
  s.duplicateExpense('e1');
  const [a, b, c] = get().expenses;
  assert.equal(c.name, 'Food');
  assert.notEqual(a.id, b.id);
  assert.ok(a.items.every((i, k) => i.id !== b.items[k].id));
});

test('moving an expense skips the ones of another type, as they are shown in groups', () => {
  s.addExpense({ name: 'Cinema', amount: 50, category: 'want' });
  s.addExpense({ name: 'Food', amount: 10, category: 'need' });
  s.moveExpense(get().expenses[2].id, -1);
  assert.deepEqual(get().expenses.map((e) => e.name), ['Food', 'Cinema', 'Rent']);
  s.moveExpense(get().expenses[0].id, -1);
  assert.equal(get().expenses[0].name, 'Food');
});

test('a new expense keeps its owner, and a new person can be found by id', () => {
  const id = s.addPerson();
  s.addExpense({ name: 'Gym', amount: 100, category: 'want', personId: id });
  assert.equal(get().people.at(-1).id, id);
  assert.equal(get().expenses.at(-1).personId, id);
});

test('amounts are whole and never negative', () => {
  s.setPersonAmount('p1', 10.6); assert.equal(get().people[0].amount, 11);
  s.setPersonAmount('p1', -3); assert.equal(get().people[0].amount, 0);
  s.setPersonAmount('p1', NaN); assert.equal(get().people[0].amount, 0);
});

test('a file with a single month, from before version 2, still loads', () => {
  assert.equal(root().months.length, 1);
  assert.equal(get().month, 'May 2026');
  assert.equal(s.importState({ app: 'cuib', version: 1, ...base() }), true);
  assert.equal(get().people[0].name, 'Ana');
});

test('broken months are dropped and an unknown open month falls back to the last', () => {
  const m = (id, month) => ({ ...base(), id, month });
  assert.equal(s.importState({ active: 'nope', months: [m('a', 'May 2026'), null, m('a', 'June 2026')] }), true);
  assert.equal(root().months.length, 2);
  assert.notEqual(root().months[0].id, root().months[1].id);
  assert.equal(get().month, 'June 2026');
});

test('the next month copies the last one, and the two are independent', () => {
  s.startNextMonth({ withExpenses: true });
  assert.match(get().month, /^(June|Iunie) 2026$/);
  assert.equal(get().expenses[0].amount, 1000);
  s.setExpenseAmount('e1', 1200);
  assert.deepEqual(root().months.map((x) => x.expenses[0].amount), [1000, 1200]);
  s.startNextMonth({ withExpenses: false });
  assert.deepEqual([get().expenses, get().people.length], [[], 2]);
});

test('deleting the open month opens the one before it, and one always stays', () => {
  s.startNextMonth({ withExpenses: true });
  s.removeMonth(root().active);
  assert.equal(get().month, 'May 2026');
  s.removeMonth(root().active);
  assert.equal(root().months.length, 1);
});

test('undo and redo cover edits, resets and loaded files', () => {
  const start = structuredClone(root());
  s.removeExpense('e1');
  s.startEmpty();
  assert.deepEqual([get().people[0].amount, get().expenses.length, get().currency], [0, 0, 'EUR']);
  assert.ok(s.undo() && s.undo());
  assert.deepEqual(root(), start);
  assert.ok(s.redo());
  assert.equal(get().expenses.length, 0);
  s.undo();
  s.setPersonAmount('p1', 1);
  assert.equal(s.redo(), false, 'a new change drops what could be redone');
});

test('a change that changes nothing, or only opening a month, is not an undo step', () => {
  s.startNextMonth({ withExpenses: true });
  s.setPersonAmount('p1', 5000);
  s.openMonth(root().months[0].id);
  s.undo();
  assert.equal(root().months.length, 1, 'undo went straight to the new month');
});
