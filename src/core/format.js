// core/format.js
// Functii pure de formatare si citire a sumelor. Fara DOM, ca sa fie usor de testat separat.
// Din i18n vine doar separatorul de mii al limbii active.

import { t } from '../i18n.js';

/** Formateaza un numar intreg cu separator de mii: 12500 -> "12.500" (ro) sau "12,500" (en) */
export function formatNumber(value, separator = t.thousands) {
  const n = Math.round(Number(value) || 0);
  const sign = n < 0 ? '-' : '';
  return sign + Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

/** Formateaza o suma cu moneda: formatMoney(12500, "RON") -> "12.500 RON" */
export function formatMoney(value, currency) {
  return `${formatNumber(value)} ${currency}`;
}

/** Cu zecimale, pentru rezultatul unui calcul: 47.5 -> "47,50" (ro) sau "47.50" (en) */
export function formatExact(value, separator = t.thousands) {
  const cents = Math.round(Math.abs(value) * 100);
  return `${formatNumber(Math.floor(cents / 100), separator)}${separator === '.' ? ',' : '.'}${String(cents % 100).padStart(2, '0')}`;
}

/** Procent intreg dintr-un raport: formatPercent(0.234) -> "23%"; peste 999% nu mai spune nimic util */
export function formatPercent(ratio) {
  if (Math.abs(Number(ratio)) > 9.99) return ratio > 0 ? '>999%' : '<-999%';
  return `${Math.round((Number(ratio) || 0) * 100)}%`;
}

/** Limiteaza o valoare intre min si max */
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/** Primele `max` caractere asa cum le vede omul: un emoji compus (👨‍👩‍👧) e unul singur, nu se taie. */
export function clipIcon(text, max = 4) {
  return graphemes(String(text).trim()).slice(0, max).join('');
}

/** Cate caractere vede omul in text */
export function visibleLength(text) {
  return graphemes(String(text)).length;
}

function graphemes(text) {
  if (typeof Intl === 'undefined' || !Intl.Segmenter) return Array.from(text);
  return Array.from(new Intl.Segmenter().segment(text), (s) => s.segment);
}

/**
 * Citeste un numar scris de mana, in stil romanesc sau englezesc:
 *   "12.500", "12,500" -> 12500   (grupuri de exact 3 cifre = separator de mii)
 *   "12,5", "12.5"     -> 12.5
 *   "1.234,56"         -> 1234.56 (cand apar ambele, ultimul e cel zecimal)
 * Sumele sunt intregi, deci "1.500" inseamna mereu o mie cinci sute, nu unu si jumatate.
 */
function parseNumber(token) {
  if (/^\d+$/.test(token)) return Number(token);
  if (/^[1-9]\d{0,2}(?:(?:\.\d{3})+|(?:,\d{3})+)$/.test(token)) return Number(token.replace(/[.,]/g, ''));
  // Cel mult doua zecimale dupa un numar intreg: "6.0000" e o suma stricata la editare, nu 6.
  if (/^\d*[.,]\d{1,2}$|^0?[.,]\d+$/.test(token)) return Number(token.replace(',', '.'));
  if (/^[1-9]\d{0,2}(?:\.\d{3})+,\d+$/.test(token)) return Number(token.replace(/\./g, '').replace(',', '.'));
  if (/^[1-9]\d{0,2}(?:,\d{3})+\.\d+$/.test(token)) return Number(token.replace(/,/g, ''));
  return NaN;
}

/**
 * Evalueaza o expresie aritmetica simpla (+ - * /) IN SIGURANTA, fara eval/Function.
 * Ex: "50+30" -> 80, "3*15" -> 45, "-5+10" -> 5, "1.500+200" -> 1700.
 * Camp gol -> 0. Intoarce NaN daca expresia e invalida (apelantul decide ce face atunci).
 */
export function evalExpression(input) {
  const s = String(input).trim().replace(/(\d)\s(?=\d{3}(?!\d))/g, '$1'); // "12 500" -> "12500"
  if (s === '') return 0;
  const tokens = s.match(/[\d.,]+|[^\s\d.,]/g) ?? [];
  let pos = 0;

  // numar, cu semn optional in fata
  const factor = () => {
    let sign = 1;
    if (tokens[pos] === '-' || tokens[pos] === '+') sign = tokens[pos++] === '-' ? -1 : 1;
    return sign * parseNumber(tokens[pos++] ?? '');
  };
  // * si / (precedenta mai mare)
  const term = () => {
    let value = factor();
    while (tokens[pos] === '*' || tokens[pos] === '/') {
      value = tokens[pos++] === '*' ? value * factor() : value / factor();
    }
    return value;
  };

  // + si -, de la stanga la dreapta
  let result = term();
  while (tokens[pos] === '+' || tokens[pos] === '-') {
    result = tokens[pos++] === '+' ? result + term() : result - term();
  }
  return pos === tokens.length && Number.isFinite(result) ? result : NaN;
}

export const MAX_AMOUNT = 1e12; // peste atat, numerele nu mai incap nicaieri si isi pierd precizia

/**
 * Citeste o suma scrisa intr-un camp: { value } intreg, sau { error }:
 * 'notNumber' | 'negative' | 'tooBig'. `unfinished`: inca se scrie ("50+", "-").
 */
export function readAmount(text) {
  const s = String(text).trim();
  const n = evalExpression(s);
  if (Number.isNaN(n)) return { error: 'notNumber', unfinished: /^-?$|[+*/.,-]$/.test(s) };
  if (n < 0) return { error: 'negative' };
  if (n > MAX_AMOUNT) return { error: 'tooBig' };
  const value = Math.round(n);
  return { value, exact: n, isMath: /\d\s*[+*/-]/.test(s), isRounded: value !== n };
}
