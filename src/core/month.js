// core/month.js
// Lunile. Numele e un text liber ("Decembrie 2026", dar si "Vacanta"), asa ca fiecare luna
// tine minte si a cata e: `date`, "2026-12". Cand numele spune clar o luna, el are prioritate.

/** "Decembrie 2026" / "December 2026" */
export function monthName(date, locale) {
  const m = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(date);
  return m.charAt(0).toUpperCase() + m.slice(1);
}

/** Luna de dupa ultima din `months`: { name, date } */
export function nextMonth(months, locale, today = new Date()) {
  const last = monthDate(months, months.length - 1, today);
  const next = new Date(last.getFullYear(), last.getMonth() + 1, 1);
  return { name: monthName(next, locale), date: dateKey(next) };
}

/** A cata e luna `months[i]`: din nume, din `date`, din luna dinaintea ei, sau cea de azi. */
export function monthDate(months, i, today = new Date()) {
  const found = parseName(months[i].month) ?? parseKey(months[i].date);
  if (found) return found;
  if (i === 0) return new Date(today.getFullYear(), today.getMonth(), 1);
  const before = monthDate(months, i - 1, today);
  return new Date(before.getFullYear(), before.getMonth() + 1, 1);
}

export function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function parseKey(key) {
  const match = String(key ?? '').match(/^(\d{4})-(0[1-9]|1[0-2])$/);
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, 1) : null;
}

function parseName(name) {
  const match = plain(name).match(/^([a-z]+)\s+(\d{4})$/);
  if (!match) return null;
  for (const locale of ['ro-RO', 'en-GB']) {
    for (let month = 0; month < 12; month++) {
      const long = new Intl.DateTimeFormat(locale, { month: 'long' }).format(new Date(2026, month, 1));
      if (plain(long) === match[1]) return new Date(Number(match[2]), month, 1);
    }
  }
  return null;
}

function plain(text) {
  return String(text).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
