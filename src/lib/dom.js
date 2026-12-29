// lib/dom.js
// Un mic "hyperscript": construieste noduri DOM reale, fara framework si fara innerHTML.
// Textul intra prin createTextNode, deci nu exista risc de injectie (XSS).
//
//   h('div', { class: 'card', onClick: fn }, 'text', h('span', null, 'x'))
//
// Props speciale: class, style (obiect), dataset (obiect), onEvent (functie),
// atribute booleene (true => prezent, false/null => absent).

export function h(tag, props, ...children) {
  const el = document.createElement(tag);

  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value == null || value === false) continue;

      if (key === 'class') {
        el.className = value;
      } else if (key === 'style' && typeof value === 'object') {
        Object.assign(el.style, value);
      } else if (key === 'dataset' && typeof value === 'object') {
        Object.assign(el.dataset, value);
      } else if (key.startsWith('on') && typeof value === 'function') {
        el.addEventListener(key.slice(2).toLowerCase(), value);
      } else if (value === true) {
        el.setAttribute(key, '');
      } else {
        el.setAttribute(key, String(value));
      }
    }
  }

  appendChildren(el, children);
  return el;
}

function appendChildren(el, children) {
  for (const child of children) {
    if (child == null || child === false) continue;
    if (Array.isArray(child)) {
      appendChildren(el, child);
    } else if (child instanceof Node) {
      el.appendChild(child);
    } else {
      el.appendChild(document.createTextNode(String(child)));
    }
  }
}

/** Inlocuieste continutul unui container cu un singur nod */
export function mount(container, node) {
  container.replaceChildren(node);
}

/** Fragment: grupeaza mai multe noduri fara un parinte in plus */
export function fragment(...children) {
  const frag = document.createDocumentFragment();
  appendChildren(frag, children);
  return frag;
}

/**
 * Construieste un nod SVG dintr-un sir de markup. De folosit doar cu markup
 * static, controlat de noi (fara date de la utilizator).
 */
export function svgFromString(markup) {
  const wrap = document.createElement('div');
  wrap.innerHTML = markup.trim();
  return wrap.firstElementChild;
}

/**
 * Aduce continutul lui `container` la forma lui `next`, schimband doar ce difera. Campul in
 * care se scrie acum (cu mesajul de sub el) nu e atins.
 */
export function patch(container, next) {
  const olds = [...container.childNodes];
  const news = [...next.childNodes];
  news.forEach((n, i) => {
    const o = olds[i];
    if (!o) container.appendChild(n);
    else if (!sameKind(o, n)) o.replaceWith(n);
    else if (o.nodeType === Node.TEXT_NODE) { if (o.data !== n.data) o.data = n.data; }
    else if (!isBeingEdited(o)) {
      for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name);
      for (const { name, value } of n.attributes) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
      if (o.tagName === 'INPUT') o.value = n.value;
      patch(o, n);
    }
  });
  for (const o of olds.slice(news.length)) o.remove();
}

function sameKind(a, b) {
  return a.nodeType === b.nodeType && a.nodeName === b.nodeName && a.dataset?.key === b.dataset?.key;
}

function isBeingEdited(el) {
  const active = document.activeElement;
  return el === active || (el === active?.parentElement && el.classList.contains('noted'));
}
