import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evalExpression, formatNumber, clipIcon, visibleLength } from '../src/core/format.js';

const cases = [
  // plain numbers and empty field
  ['', 0], ['  ', 0], ['0', 0], ['2500', 2500], ['-5', -5], ['.5', 0.5],
  // thousands separators, the way the app itself shows amounts
  ['12.500', 12500], ['12,500', 12500], ['1.500', 1500], ['1.250.000', 1250000], ['12 500', 12500], ['12\u00a0500', 12500],
  // decimals, Romanian and English
  ['12,50', 12.5], ['12.5', 12.5], ['0.125', 0.125], ['1.234,56', 1234.56], ['1,234.56', 1234.56],
  // arithmetic
  ['50+30+12', 92], ['3*15', 45], ['2+3*4', 14], ['100-10-5', 85], ['100/4', 25], ['1.500+200', 1700],
  ['-5+10', 5], ['3*-2', -6], ['10 - -5', 15],
];
for (const [input, expected] of cases) {
  test(`evalExpression(${JSON.stringify(input)}) = ${expected}`, () => assert.equal(evalExpression(input), expected));
}

for (const bad of ['abc', '5+', '*5', '5**2', '2(3)', '1/0', '0/0', '1.2.3', '12.50.000', '1,2,3', '1e5', '5 6', '--5', 'alert(1)', '.', '-']) {
  test(`evalExpression(${JSON.stringify(bad)}) is rejected`, () => assert.ok(Number.isNaN(evalExpression(bad))));
}

test('formatNumber groups thousands, and what it prints can be typed back', () => {
  assert.equal(formatNumber(12500, '.'), '12.500');
  assert.equal(formatNumber(1250000, ','), '1,250,000');
  assert.equal(formatNumber(-1500, '.'), '-1.500');
  assert.equal(formatNumber(999, '.'), '999');
  for (const n of [0, 7, 999, 1000, 12500, 100000, 1250000, 1e12]) {
    for (const sep of ['.', ',']) assert.equal(evalExpression(formatNumber(n, sep)), n);
  }
});

test('clipIcon counts visible characters and never cuts an emoji in half', () => {
  assert.equal(clipIcon('ABCDEF'), 'ABCD');
  assert.equal(clipIcon('👨‍👩‍👧'), '👨‍👩‍👧');
  assert.equal(clipIcon('🏋️🏋️🏋️🏋️🏋️'), '🏋️🏋️🏋️🏋️');
  assert.equal(clipIcon('   '), '');
  assert.equal(visibleLength('👨‍👩‍👧'), 1);
});
