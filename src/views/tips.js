// views/tips.js - fereastra cu sfaturi generale si sursele lor oficiale.
// Textul e in aplicatie, deci se citeste si fara internet; doar linkurile au nevoie de el.

import { h } from '../lib/dom.js';
import { TIPS, HELP, CHECKED_ON } from '../data/tips.js';
import { t, currentLocale } from '../i18n.js';
import { sheet, openPopup } from './popup.js';

export function openTips(from) {
  openPopup({ type: 'tips' }, { from });
}

/** Link catre sursa, cu limba paginii cand nu e cea a aplicatiei */
export function sourceLink({ name, country, url, lang }) {
  const who = country ? `${name} (${t.tips.country[country]})` : name;
  const label = lang === currentLocale() ? who : `${who}, ${t.tips.pageIn[lang]}`;
  return h('a', { class: 'tip-source', href: url, target: '_blank', rel: 'noopener noreferrer' }, `${label} ↗`);
}

export function tipSources(id) {
  return h('span', { class: 'tip-sources' }, `${t.tips.source}: `, ...TIPS.find((x) => x.id === id).sources.map(sourceLink));
}

export function tipsSheet() {
  const checked = new Date(`${CHECKED_ON}T12:00:00`).toLocaleDateString(t.dateLocale, { day: 'numeric', month: 'long', year: 'numeric' });
  return sheet(t.tips.title, [
    h('p', { class: 'form-hint' }, t.tips.intro),
    h('ul', { class: 'tips' }, ...TIPS.map(({ id }) => h('li', { class: 'tip' },
      h('strong', { class: 'tip-title' }, t.tips.items[id].title),
      h('span', { class: 'tip-text' }, t.tips.items[id].text),
      tipSources(id),
    ))),
    h('div', { class: 'tip-help' },
      h('strong', { class: 'tip-title' }, t.tips.helpTitle),
      ...HELP.map((x) => h('p', { class: 'tip-text' }, `${t.tips.help[x.id]} `, sourceLink(x))),
    ),
    h('p', { class: 'form-hint' }, t.tips.checked(checked)),
  ]);
}
