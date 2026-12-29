// components/ui.js
// Componente vizuale mici si reutilizabile, construite peste h().
// Toate returneaza noduri DOM reale.

import { h } from '../lib/dom.js';
import { formatMoney, formatPercent } from '../core/format.js';
import { t } from '../i18n.js';

/** Bara de progres. variant: 'need' | 'want' | 'savings' | 'brand' | 'over' */
export function meter(ratio, variant = 'brand') {
  return h(
    'div',
    { class: `meter meter--${variant}` },
    h('div', { class: 'meter-fill', style: { width: formatPercent(ratio) } })
  );
}

/** Suma formatata, optional mare (display) */
export function money(value, currency, { big = false } = {}) {
  return h('span', { class: big ? 'money money--big' : 'money' }, formatMoney(value, currency));
}

/** Verdictul unei categorii (vezi bucketVerdict) ca text, acelasi pe ecran si in raport */
export function verdictText({ ok, exact, gap }, goodWhenUnder, currency) {
  if (exact) return goodWhenUnder ? t.rule.statusExact : t.rule.statusSaveExact;
  const amount = formatMoney(gap, currency);
  if (goodWhenUnder) return ok ? t.rule.statusUnder(amount) : t.rule.statusOver(amount);
  return ok ? t.rule.statusSaveOk(amount) : t.rule.statusSaveUnder(amount);
}

/** Eticheta mica de sectiune (uppercase) */
export function eyebrow(text) {
  return h('p', { class: 'eyebrow' }, text);
}
