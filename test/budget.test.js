import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeBudget, paymentSplit, expenseOwnerId, bucketVerdict } from '../src/core/budget.js';

const person = (id, amount) => ({ id, name: id, amount, color: '#000000' });
const need = (amount, extra) => ({ category: 'need', amount, ...extra });
const totals = (state) => paymentSplit(state).map((p) => p.total);

test('needs, wants, savings and what is left add up to the income', () => {
  const b = computeBudget({
    people: [person('a', 6000), person('b', 3000)],
    expenses: [need(2500), { category: 'want', amount: 700 }, { category: 'save', amount: 1200 }],
  });
  assert.equal(b.needs + b.wants + b.saved + b.unallocated, 9000);
  assert.deepEqual([b.rule.needs.target, b.rule.wants.target, b.rule.savings.target], [4500, 2700, 1800]);
});

test('an expense with parts is worth the sum of its parts', () => {
  assert.equal(computeBudget({ people: [person('a', 100)], expenses: [need(1, { items: [{ amount: 30 }, { amount: 12 }] })] }).needs, 42);
});

test('shared expenses follow income, personal ones are paid in full by their owner', () => {
  assert.deepEqual(totals({ people: [person('a', 6000), person('b', 3000)], expenses: [need(900)] }), [600, 300]);
  assert.deepEqual(totals({ people: [person('a', 6000), person('b', 3000)], expenses: [need(900), need(100, { personId: 'b' })] }), [600, 400]);
});

test('100 split three ways is still 100', () => {
  assert.deepEqual(totals({ people: [person('a', 1), person('b', 1), person('c', 1)], expenses: [need(100)] }), [34, 33, 33]);
});

test('the split adds up exactly for many random budgets', () => {
  let seed = 1;
  const rnd = (max) => (seed = (seed * 48271) % 2147483647) % max;
  for (let k = 0; k < 2000; k++) {
    const people = Array.from({ length: 1 + rnd(6) }, (_, i) => person(`p${i}`, rnd(4) ? rnd(20000) : 0));
    const expenses = Array.from({ length: rnd(8) }, () => need(rnd(9999), rnd(3) ? {} : { personId: `p${rnd(people.length)}` }));
    const sum = totals({ people, expenses }).reduce((a, b) => a + b, 0);
    assert.equal(sum, expenses.reduce((a, e) => a + e.amount, 0));
  }
});

test('with no income at all, shared expenses are split equally', () => {
  assert.deepEqual(totals({ people: [person('a', 0), person('b', 0)], expenses: [need(100)] }), [50, 50]);
});

test('someone who pays more than they earn is flagged', () => {
  const [a] = paymentSplit({ people: [person('a', 100), person('b', 900)], expenses: [need(250, { personId: 'a' })] });
  assert.equal(a.over, 150);
});

test('an expense belongs to a person only when all its parts do', () => {
  assert.equal(expenseOwnerId({ items: [{ personId: 'a' }, { personId: 'a' }] }), 'a');
  assert.equal(expenseOwnerId({ items: [{ personId: 'a' }, { personId: null }] }), null);
});

test('verdicts never say "you can still allocate" to someone over the cap', () => {
  assert.deepEqual(bucketVerdict({ actual: 501, target: 500 }, true), { ok: false, exact: false, gap: 1 });
  assert.deepEqual(bucketVerdict({ actual: 500, target: 500 }, true), { ok: true, exact: true, gap: 0 });
  assert.deepEqual(bucketVerdict({ actual: 499, target: 500 }, true), { ok: true, exact: false, gap: 1 });
  assert.deepEqual(bucketVerdict({ actual: 199, target: 200 }, false), { ok: false, exact: false, gap: 1 });
  assert.deepEqual(bucketVerdict({ actual: 200, target: 200.6 }, false), { ok: true, exact: true, gap: 0 });
  assert.equal(bucketVerdict({ actual: 1499, target: 1500 }, false).ok, false);
});
