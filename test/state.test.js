import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as s from '../src/state/store.js';

const base = () => ({
  currency: 'EUR', month: 'May 2026',
  people: [{ id: 'p1', name: 'Ana', amount: 5000, color: '#2f76d6' }, { id: 'p2', name: 'Dan', amount: 3000, color: '#e0447a' }],
  expenses: [{ id: 'e1', icon: '🏠', name: 'Rent', amount: 1000, category: 'need', personId: 'p2' }],
});
const get = () => s.store.get();
beforeEach(() => assert.equal(s.importState(base()), true));

test('what is exported can be imported back unchanged', () => {
  s.addSubItem('e1', { name: 'Parking', amount: 50, personId: 'p1' });
  const before = structuredClone(get());
  const file = JSON.parse(JSON.stringify(s.exportState()));
  assert.equal(file.version, 1);
  s.resetAll();
  assert.equal(s.importState(file), true);
  assert.deepEqual(get(), before);
});

test('files that are not Cuib data are refused and change nothing', () => {
  const before = structuredClone(get());
  for (const bad of [null, 1, 'x', [], {}, { people: [] }, { people: [], expenses: [] }, { people: [null], expenses: [] }, { people: {}, expenses: {} }]) {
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

test('splitting an expense into parts keeps its amount and its owner', () => {
  s.addSubItem('e1', { name: 'Parking', amount: 50 });
  const [e] = get().expenses;
  assert.equal(e.amount, 1050);
  assert.deepEqual(e.items.map((i) => [i.amount, i.personId]), [[1000, 'p2'], [50, null]]);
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

test('amounts are whole and never negative', () => {
  s.setPersonAmount('p1', 10.6); assert.equal(get().people[0].amount, 11);
  s.setPersonAmount('p1', -3); assert.equal(get().people[0].amount, 0);
  s.setPersonAmount('p1', NaN); assert.equal(get().people[0].amount, 0);
});
