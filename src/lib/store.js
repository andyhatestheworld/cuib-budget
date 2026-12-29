// lib/store.js
// Un store reactiv minimal, generic si reutilizabil, cu istoric pentru undo / redo.
// - get()             citeste starea curenta
// - update(mutator)   modifica starea (primeste un draft mutabil)
// - set(next)         inlocuieste complet starea (apelantul raspunde de validare)
// - undo() / redo()   intorc true daca au avut ce face
// - subscribe(fn)     asculta schimbarile; returneaza functia de dezabonare
// Persistenta in localStorage este optionala (prin persistKey). `legacyKey` e cheia unei
// versiuni vechi, citita doar cand cea noua lipseste.
// `sanitize` (optional) valideaza/repara starea incarcata; daca intoarce null, se
// foloseste starea initiala (protectie la date corupte sau ramase de la alta versiune).

const HISTORY_LIMIT = 100;

export function createStore(initialState, { persistKey, legacyKey, sanitize } = {}) {
  let state = load(persistKey) ?? load(legacyKey) ?? structuredClone(initialState);
  let past = [];
  let future = [];
  let lastMerge = null;
  const listeners = new Set();

  function load(key) {
    if (!key) return null;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return sanitize ? sanitize(parsed) : parsed;
    } catch {
      return null;
    }
  }

  function apply(next) {
    state = next;
    if (persistKey) {
      try {
        localStorage.setItem(persistKey, JSON.stringify(state));
      } catch {
        /* stocare indisponibila (mod privat etc.) - ignoram */
      }
    }
    emit();
  }

  function emit() {
    for (const fn of listeners) fn(state);
  }

  // `record: false` pentru schimbari care nu merita un pas de undo (ex: ce luna e deschisa).
  // `merge`: schimbarile una dupa alta cu aceeasi cheie (literele scrise intr-un camp) fac un
  // singur pas de undo, pana la endMerge().
  function commit(next, { record = true, merge = null } = {}) {
    // Nimic nou: doar redesenam (ex: un camp cu text invalid revine la valoarea lui).
    if (JSON.stringify(next) === JSON.stringify(state)) { emit(); return; }
    if (record && !(merge && merge === lastMerge)) {
      past = [...past, state].slice(-HISTORY_LIMIT);
      future = [];
    }
    if (record) lastMerge = merge;
    apply(next);
  }

  // Aplicatia deschisa in doua taburi: preluam ce s-a salvat in celalalt, altfel prima
  // modificare de aici ar suprascrie tot ce s-a facut acolo. Istoricul nu mai e valabil:
  // un undo de aici ar sterge munca din celalalt tab.
  if (persistKey && typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key !== persistKey || !e.newValue) return;
      const next = load(persistKey);
      if (!next) return;
      state = next;
      past = [];
      future = [];
      emit();
    });
  }

  return {
    get: () => state,

    update(mutator, options) {
      const draft = structuredClone(state);
      mutator(draft);
      commit(draft, options);
    },

    set(next, options) {
      commit(structuredClone(next), options);
    },

    canUndo: () => past.length > 0,

    endMerge() { lastMerge = null; },

    /** Renunta la ce s-a scris de cand a inceput pasul `merge`, ca si cum n-ar fi fost. */
    revertMerge(merge) {
      if (!merge || merge !== lastMerge) return false;
      lastMerge = null;
      apply(past.pop());
      return true;
    },

    undo() {
      if (!past.length) return false;
      lastMerge = null;
      future.push(state);
      apply(past.pop());
      return true;
    },

    redo() {
      if (!future.length) return false;
      lastMerge = null;
      past.push(state);
      apply(future.pop());
      return true;
    },

    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
