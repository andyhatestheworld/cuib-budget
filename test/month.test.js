import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthName, nextMonth } from '../src/core/month.js';

const next = (names, locale, today) => nextMonth(names.map((x) => (typeof x === 'string' ? { month: x } : x)), locale, today).name;

test('month names start with a capital letter in both languages', () => {
  assert.equal(monthName(new Date(2026, 11, 1), 'ro-RO'), 'Decembrie 2026');
  assert.equal(monthName(new Date(2026, 11, 1), 'en-GB'), 'December 2026');
});

test('the next month is understood in both languages, over the end of the year too', () => {
  assert.equal(next(['Decembrie 2026'], 'ro-RO'), 'Ianuarie 2027');
  assert.equal(next(['decembrie 2026'], 'en-GB'), 'January 2027');
  assert.equal(next([' January 2026 '], 'ro-RO'), 'Februarie 2026');
  assert.equal(next(['August 2026'], 'ro-RO'), 'Septembrie 2026');
});

test('a name that is not a month is followed by the month after today', () => {
  for (const name of ['Vacanță', '2026', 'December', 'Holiday 2026']) {
    assert.equal(next([name], 'en-GB', new Date(2026, 4, 31)), 'June 2026');
  }
});

test('a renamed month still knows which one it is', () => {
  assert.equal(next([{ month: 'Ianuarie cu cadouri', date: '2027-01' }], 'ro-RO'), 'Februarie 2027');
  assert.equal(next(['Decembrie 2026', 'Vacanță'], 'ro-RO'), 'Februarie 2027');
  assert.equal(next([{ month: 'Martie 2027', date: '2027-01' }], 'ro-RO'), 'Aprilie 2027', 'a clear name wins');
  assert.equal(next([{ month: 'x', date: 'nonsense' }], 'en-GB', new Date(2026, 11, 1)), 'January 2027');
});
