import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIPS, HELP, CHECKED_ON } from '../src/data/tips.js';
import * as i18n from '../src/i18n.js';

// Only the publishers' own sites: a new tip needs an official source, not a blog.
const OFFICIAL = ['bnr.ro', 'edutime.ro', 'fgdb.ro', 'csalb.ro', 'anpc.ro', 'europa.eu', 'consumerfinance.gov', 'fdic.gov', 'canada.ca', 'ccpc.ie'];
const isOfficial = (url) => {
  const { protocol, hostname } = new URL(url);
  return protocol === 'https:' && OFFICIAL.some((d) => hostname === d || hostname.endsWith(`.${d}`));
};

test('every tip has a text in both languages and an official source', () => {
  for (const lang of ['ro', 'en']) {
    i18n.setLocale(lang);
    assert.deepEqual(Object.keys(i18n.t.tips.items).sort(), TIPS.map((x) => x.id).sort());
    assert.deepEqual(Object.keys(i18n.t.tips.help).sort(), HELP.map((x) => x.id).sort());
    for (const { title, text } of Object.values(i18n.t.tips.items)) assert.ok(title && text && text.length < 130, title);
    for (const { lang: page } of [...TIPS.flatMap((x) => x.sources), ...HELP]) assert.ok(i18n.t.tips.pageIn[page]);
  }
  for (const { id, sources } of TIPS) assert.ok(sources.length > 0 && sources.every((x) => isOfficial(x.url)), id);
  assert.ok(HELP.every((x) => isOfficial(x.url)));
});

test('the date of the last check is a real one', () => {
  assert.match(CHECKED_ON, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(!Number.isNaN(Date.parse(CHECKED_ON)));
});
