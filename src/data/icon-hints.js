// data/icon-hints.js - iconita potrivita pentru numele unei cheltuieli noi ("Chirie" -> 🏠).
// Doar o sugestie: dispare imediat ce alegi tu alta. Cuvintele sunt fara diacritice.

const HINTS = [
  ['🏠', 'chirie casa apartament rata ipoteca rent home house mortgage'],
  ['🛒', 'mancare cumparaturi alimente piata supermarket food groceries'],
  ['🍽️', 'restaurant pranz cina lunch dinner'],
  ['☕', 'cafea coffee'],
  ['🧾', 'facturi factura intretinere utilitati bills bill utilities'],
  ['💡', 'curent lumina electricitate energie electricity power'],
  ['🔥', 'gaz gaze caldura incalzire gas heating'],
  ['💧', 'apa water'],
  ['📱', 'telefon abonament abonamente phone subscription subscriptions'],
  ['💻', 'internet laptop calculator computer'],
  ['📺', 'netflix hbo disney tv televizor'],
  ['🚗', 'masina auto rca service car'],
  ['⛽', 'benzina motorina combustibil fuel petrol'],
  ['🚌', 'transport autobuz metrou bus metro tren train'],
  ['💊', 'medicamente farmacie sanatate medicine pharmacy health'],
  ['🏋️', 'sala fitness gym sport'],
  ['👕', 'haine imbracaminte clothes'],
  ['👶', 'copil copii gradinita cresa kids child'],
  ['🐶', 'caine pisica animale dog cat pet pets'],
  ['🎓', 'scoala facultate curs cursuri school course'],
  ['🎁', 'cadou cadouri gift gifts'],
  ['✈️', 'vacanta concediu excursie holiday vacation travel'],
  ['✨', 'iesiri distractie fun'],
  ['🏦', 'economii fond urgenta savings emergency fund'],
  ['📈', 'investitii etf actiuni pensie investments stocks pension'],
];

const BY_WORD = new Map(HINTS.flatMap(([icon, words]) => words.split(' ').map((w) => [w, icon])));

export function suggestIcon(name) {
  const words = String(name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z]+/);
  for (const w of words) if (BY_WORD.has(w)) return BY_WORD.get(w);
  return null;
}
