// main.js - punctul de intrare: construieste shell-ul, ruteaza si re-randeaza la schimbari
import { h, mount, patch, fragment, svgFromString } from './lib/dom.js';
import { setRenderer, requestRender } from './lib/render-bus.js';
import { confirmDialog, alertDialog, chooseDialog } from './lib/dialog.js';
import { showToast, hideToast } from './lib/toast.js';
import { popup } from './views/popup.js';
import { openTips } from './views/tips.js';
import { store, budget, undo, redo, canUndo, setCurrency, resetToDemo, startEmpty, hasOwnData, keepOwnData, hideDemoNote, exportState, importState } from './state/store.js';
import { home } from './views/home.js';
import { rule } from './views/rule.js';
import { saveReport } from './views/report.js';
import { t, setLocale, currentLocale } from './i18n.js';

// Link-ul catre codul sursa (repo-ul public).
const REPO_URL = 'https://github.com/andyhatestheworld/cuib-budget';
const ICON_GITHUB = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 .5A11.5 11.5 0 0 0 .5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.54-3.88-1.54-.53-1.34-1.3-1.7-1.3-1.7-1.06-.72.08-.71.08-.71 1.17.08 1.79 1.2 1.79 1.2 1.04 1.79 2.73 1.27 3.4.97.1-.75.4-1.27.73-1.56-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.26 5.69.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5Z"/></svg>';

const ICON_MENU = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
const ICON_UNDO = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5 4 9l4 4"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>';

const CURRENCIES = ['RON', 'EUR', 'USD', 'GBP', 'CHF'];

// --- Meniul: tot ce folosesti rar, cu nume, nu cu iconite de ghicit ---
async function openMenu() {
  const { currency } = budget();
  const dark = document.documentElement.dataset.theme === 'dark';
  const m = t.menu;
  const choice = await chooseDialog({
    title: m.title,
    message: m.dataNote,
    compact: true,
    options: [
      { label: m.report, value: () => saveReport(budget()) },
      { label: m.tips, value: () => openTips() },
      { label: m.save, value: downloadJson },
      { label: m.load, value: doImport },
      'sep',
      { label: m.currency, hint: currency, value: chooseCurrency },
      { label: m.theme, hint: dark ? m.dark : m.light, value: toggleTheme },
      { label: m.language, hint: m.languageName, value: () => { setLocale(currentLocale() === 'ro' ? 'en' : 'ro'); location.reload(); } },
      'sep',
      { label: m.reset, value: doReset, danger: true },
    ],
  });
  if (choice) choice();
}

async function chooseCurrency() {
  const { currency } = budget();
  const all = CURRENCIES.includes(currency) ? CURRENCIES : [currency, ...CURRENCIES];
  const picked = await chooseDialog({
    title: t.menu.currency, message: t.menu.currencyNote, compact: true,
    options: all.map((c) => ({ label: c, hint: c === currency ? '✓' : null, value: c })),
  });
  if (picked) setCurrency(picked);
}

// --- Exemplul ---
// Cine incepe sa scrie direct peste exemplu ramane cu cheltuieli care nu sunt ale lui. Il
// intrebam o singura data, intr-un moment linistit: nu cat scrie si nu peste alta fereastra.
let demoTimer = null;
function askAboutDemoSoon() {
  clearTimeout(demoTimer);
  if (hasOwnData()) demoTimer = setTimeout(askAboutDemo, 900);
}

async function askAboutDemo() {
  const busy = popup() || document.querySelector('.dlg-backdrop') || document.activeElement?.matches('input, select');
  if (busy) { askAboutDemoSoon(); return; }
  if (!hasOwnData()) return;
  const choice = await chooseDialog({
    title: t.demoAsk.title,
    message: t.demoAsk.message,
    cancel: false,
    options: [
      { label: t.demoAsk.clear, desc: t.demoAsk.clearDesc, value: 'clear' },
      { label: t.demoAsk.keep, value: 'keep' },
    ],
  });
  if (choice === 'clear') {
    keepOwnData();
    showToast(t.toast.exampleCleared, { label: t.toast.undo, onClick: undo });
  } else {
    hideDemoNote();
  }
}

function undoLast() {
  if (undo()) showToast(t.toast.undone, { label: t.toast.redo, onClick: redo });
}

function downloadJson() {
  const blob = new Blob([JSON.stringify(exportState(), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const now = new Date(); // data locala: toISOString ar da ziua de ieri dupa miezul noptii
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  a.download = `cuib-${day}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000); // Safari citeste fisierul dupa click
}

async function doImport() {
  const ok = await confirmDialog(t.dialogs.importMsg, { title: t.dialogs.importTitle, okLabel: t.dialogs.importOk, danger: true });
  if (!ok) return;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json,.json';
  input.addEventListener('change', () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      let raw;
      try { raw = JSON.parse(reader.result); } catch { alertDialog(t.dialogs.importInvalidFile, { title: t.dialogs.importFailTitle }); return; }
      if (!importState(raw)) { alertDialog(t.dialogs.importInvalidData, { title: t.dialogs.importFailTitle }); return; }
      showToast(t.toast.imported, { label: t.toast.undo, onClick: undo });
    };
    reader.readAsText(file);
  });
  input.click();
}

// --- Reset: de la zero sau inapoi la exemplu ---
async function doReset() {
  const choice = await chooseDialog({
    title: t.dialogs.resetTitle,
    message: t.dialogs.resetMsg,
    options: [
      { label: t.dialogs.resetEmpty, desc: t.dialogs.resetEmptyDesc, value: 'empty', danger: true },
      { label: t.dialogs.resetDemo, desc: t.dialogs.resetDemoDesc, value: 'demo', danger: true },
    ],
  });
  if (!choice) return;
  if (choice === 'empty') startEmpty();
  else resetToDemo();
  showToast(choice === 'empty' ? t.toast.emptied : t.toast.demoLoaded, { label: t.toast.undo, onClick: undo });
}

// --- Undo / redo din tastatura ---
// Cat timp scrii intr-un camp, Ctrl+Z ramane al campului.
document.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const key = e.key.toLowerCase();
  const isRedo = key === 'y' || (key === 'z' && e.shiftKey);
  if (!isRedo && key !== 'z') return;
  const el = document.activeElement;
  if (el?.tagName === 'INPUT' && el.value !== el.defaultValue) return;
  if (document.querySelector('.dlg-backdrop')) return;
  e.preventDefault();
  if (isRedo) redo();
  else undoLast();
});

// --- Tema (light / dark) ---
// Preferinta e separata de datele bugetului, in propria cheie de localStorage. Tema de
// pornire o pune scriptul din <head>-ul paginii, inainte de prima desenare, ca sa nu palpaie.
const THEME_KEY = 'cuib.theme';

function toggleTheme() {
  const mode = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = mode;
  try { localStorage.setItem(THEME_KEY, mode); } catch { /* stocare indisponibila */ }
}

// Titlul tab-ului si limba declarata a paginii urmeaza limba activa
document.title = t.docTitle;
document.documentElement.lang = currentLocale();

const routes = [
  { path: 'home', label: t.nav.home, view: home },
  { path: 'rule', label: t.nav.rule, view: rule },
];
const DEFAULT = 'home';

function currentPath() {
  const p = (location.hash || '').replace(/^#\/?/, '');
  return routes.some((r) => r.path === p) ? p : DEFAULT;
}

// Container in care se randeaza ecranul curent
const viewSlot = h('main', { class: 'view' });

// Navigatie segmentata (sus), refolosita intre randari
const navButtons = routes.map((r) =>
  h('a', { class: 'nav-tab', href: `#/${r.path}`, dataset: { path: r.path } }, r.label)
);

let lastPath = null;
const SCROLLERS = ['.sheet-body', '.col-side', '.col-main'];

function render(live = false) {
  const path = currentPath();
  const route = routes.find((r) => r.path === path);
  const switching = path !== lastPath;

  if (live) {
    patch(viewSlot, fragment(route.view(budget()), sourceFooter()));
    return;
  }

  // Ecranul se reconstruieste, dar fereastra deschisa si coloanele raman derulate unde erau.
  const scrolled = SCROLLERS.map((sel) => document.querySelector(sel)?.scrollTop ?? 0);
  mount(viewSlot, fragment(route.view(budget()), sourceFooter()));
  SCROLLERS.forEach((sel, k) => {
    const el = document.querySelector(sel);
    if (el && !(switching && sel !== '.sheet-body')) el.scrollTop = scrolled[k];
  });
  for (const btn of navButtons) {
    const active = btn.dataset.path === path;
    btn.classList.toggle('is-active', active);
    if (active) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  }

  if (switching) {
    viewSlot.classList.add('is-switching');
    viewSlot.scrollTop = 0;
    setTimeout(() => viewSlot.classList.remove('is-switching'), 260);
    lastPath = path;
  }
}

const undoBtn = h('button', { class: 'head-btn head-btn--icon', type: 'button', title: t.menu.undo, 'aria-label': t.menu.undo, onClick: undoLast }, svgFromString(ICON_UNDO));

function shell() {
  return h('div', { class: 'app' },
    h('header', { class: 'app-header' },
      h('div', { class: 'brand' },
        h('img', { class: 'brand-mark', src: './icon.svg', width: 32, height: 32, alt: t.appName }),
        h('span', { class: 'brand-name', 'aria-hidden': 'true' }, t.appName),
      ),
      h('div', { class: 'header-actions' },
        undoBtn,
        h('button', { class: 'head-btn', type: 'button', 'aria-haspopup': 'dialog', onClick: openMenu }, svgFromString(ICON_MENU), h('span', null, t.menu.title)),
      ),
    ),
    h('nav', { class: 'nav' }, ...navButtons),
    viewSlot,
  );
}

// Footer cu link catre codul sursa, randat in interiorul zonei derulabile (jos de tot,
// se vede doar cand derulezi pana la capat - nu e lipit permanent).
function sourceFooter() {
  return h('footer', { class: 'app-footer' },
    h('a', { class: 'source-link', href: REPO_URL, target: '_blank', rel: 'noopener noreferrer' },
      svgFromString(ICON_GITHUB),
      h('span', null, t.sourceCode),
    ),
  );
}

// Montare initiala
const root = document.getElementById('app');
mount(root, shell());

// Instalabila si utilizabila fara internet (doar in build; vezi src/sw.js)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* ex: mod privat - merge si fara */ });
}

// Dupa prima schimbare rugam browserul sa nu stearga datele cand ramane fara spatiu.
// Nu la deschidere: cine doar se uita la exemplu nu are ce pierde, iar Firefox intreaba omul.
const stopAsking = store.subscribe(() => {
  stopAsking();
  navigator.storage?.persist?.().catch(() => { /* refuzat: ramane ca pana acum */ });
});

setRenderer(render);
store.subscribe(() => {
  hideToast(); // "Anuleaza" din mesaj se refera la ultima schimbare; dupa alta, ar anula altceva
  undoBtn.disabled = !canUndo();
  requestRender();
  askAboutDemoSoon();
});
askAboutDemoSoon();
undoBtn.disabled = !canUndo();
window.addEventListener('hashchange', () => render());
render();
