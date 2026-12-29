import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggestIcon } from '../src/data/icon-hints.js';

test('an icon is suggested from the name, in both languages and without diacritics', () => {
  assert.equal(suggestIcon('Chirie'), '🏠');
  assert.equal(suggestIcon('Mâncare și casă'), '🛒');
  assert.equal(suggestIcon('Car insurance'), '🚗');
  assert.equal(suggestIcon('MAȘINĂ'), '🚗');
});

test('no guess when nothing matches, or when a word only contains another', () => {
  for (const name of ['', 'Diverse', 'Carte', '123']) assert.equal(suggestIcon(name), null);
});
