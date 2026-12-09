/* Mini moteur des widgets pour téléphone : lit le gabarit <x-dc> et la classe Component,
   puis affiche et met à jour la page à chaque changement d'état. */
(function () {
  'use strict';
  const WIDGET = location.pathname.split('/').pop().replace(/\.html$/, '') || 'widget';
  const KEY = 'tia-state-' + WIDGET;
  const THEME_KEY = 'tia-theme';
  const NO_HOVER = window.matchMedia && matchMedia('(hover: none)').matches;
  const EVT = { onclick: 'click', onmouseenter: 'mouseenter', onmouseleave: 'mouseleave', onchange: 'input', oninput: 'input',
    ondoubleclick: 'dblclick', onpointerdown: 'pointerdown', onpointermove: 'pointermove', onpointerup: 'pointerup', onpointercancel: 'pointercancel' };
  const KEEP = ['tab', 'theme', 'opacity', 'compact', 'bars', 'layout', 'sites', 'weights', 'bigImg', 'freq', 'collapsed'];

  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sans stockage */ } }
  };

  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState(patch) {
      const p = typeof patch === 'function' ? patch(this.state) : patch;
      this.state = Object.assign({}, this.state, p);
      if (p && 'theme' in p && p.theme) { store.set(THEME_KEY, p.theme); try { parent.postMessage({ tiaTheme: p.theme }, '*'); } catch (e) {} }
      schedule();
    }
  }
  window.DCLogic = DCLogic;

  let comp, tpl, root, queued = false;

  function schedule() { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; render(); }); } }

  function lookup(path, scope) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    const parts = path.split('.');
    let v;
    for (let i = scope.length - 1; i >= 0; i--) { if (scope[i] && parts[0] in scope[i]) { v = scope[i][parts[0]]; break; } }
    for (let j = 1; j < parts.length && v != null; j++) v = v[parts[j]];
    return v;
  }
  const ONE = /^\s*\{\{([^}]+)\}\}\s*$/;
  function interp(s, scope) {
    return s.replace(/\{\{([^}]+)\}\}/g, (_, p) => { const v = lookup(p, scope); return v == null ? '' : String(v); });
  }

  function build(node, scope, parentEl) {
    if (node.nodeType === 3) { parentEl.appendChild(document.createTextNode(node.nodeValue.includes('{{') ? interp(node.nodeValue, scope) : node.nodeValue)); return; }
    if (node.nodeType !== 1) return;
    const tag = node.tagName.toLowerCase();
    if (tag === 'sc-if') {
      const m = (node.getAttribute('value') || '').match(ONE);
      if (m && lookup(m[1], scope)) for (const c of node.childNodes) build(c, scope, parentEl);
      return;
    }
    if (tag === 'sc-for') {
      const m = (node.getAttribute('list') || '').match(ONE);
      const as = node.getAttribute('as') || 'item';
      const list = m ? lookup(m[1], scope) : null;
      if (Array.isArray(list)) list.forEach((item, idx) => { const s = scope.concat([{ [as]: item, index: idx }]); for (const c of node.childNodes) build(c, s, parentEl); });
      return;
    }
    const el = node.namespaceURI === 'http://www.w3.org/2000/svg' ? document.createElementNS(node.namespaceURI, node.tagName) : document.createElement(tag);
    el._h = {};
    for (const a of node.attributes) {
      const name = a.name, low = name.toLowerCase();
      if (low.startsWith('hint-')) continue;
      if (EVT[low]) {
        const m = a.value.match(ONE);
        const fn = m ? lookup(m[1], scope) : null;
        if (typeof fn === 'function' && !(NO_HOVER && (low === 'onmouseenter' || low === 'onmouseleave'))) el._h[EVT[low]] = fn;
        continue;
      }
      let v = a.value;
      if (v.includes('{{')) {
        const m = v.match(ONE);
        if (m) { const r = lookup(m[1], scope); if (r === false || r == null) { if (/^aria-|^data-/.test(low)) v = String(r === false ? 'false' : ''); else continue; } else v = String(r); }
        else v = interp(v, scope);
      }
      el.setAttribute(name, v);
    }
    for (const c of node.childNodes) build(c, scope, el);
    parentEl.appendChild(el);
  }

  function bind(el) {
    el._bound = el._bound || {};
    for (const type in el._h) {
      if (el._bound[type]) continue;
      el._bound[type] = true;
      el.addEventListener(type, (e) => { const f = el._h && el._h[type]; if (f) f(e); });
    }
  }

  function morph(live, next) {
    if (live.nodeType !== next.nodeType || live.nodeName !== next.nodeName) { live.replaceWith(next); walkBind(next); return; }
    if (live.nodeType === 3) { if (live.nodeValue !== next.nodeValue) live.nodeValue = next.nodeValue; return; }
    if (live.nodeType !== 1) return;
    for (const a of Array.from(live.attributes)) if (!next.hasAttribute(a.name)) live.removeAttribute(a.name);
    for (const a of next.attributes) if (live.getAttribute(a.name) !== a.value) live.setAttribute(a.name, a.value);
    if (live.tagName === 'INPUT' && next.hasAttribute('value') && live.value !== next.getAttribute('value')) live.value = next.getAttribute('value');
    live._h = next._h || {}; bind(live);
    const lc = Array.from(live.childNodes), nc = Array.from(next.childNodes);
    for (let i = 0; i < nc.length; i++) { if (i < lc.length) morph(lc[i], nc[i]); else { live.appendChild(nc[i]); walkBind(nc[i]); } }
    for (let i = nc.length; i < lc.length; i++) lc[i].remove();
  }
  function walkBind(n) { if (n.nodeType !== 1) return; if (n._h) bind(n); for (const c of n.children) walkBind(c); }

  function render() {
    comp.props = Object.assign({}, comp.props, sizeProps());
    const vals = comp.renderVals();
    const frag = document.createElement('div');
    for (const c of tpl.content.childNodes) build(c, [vals], frag);
    if (!root.firstChild) { while (frag.firstChild) root.appendChild(frag.firstChild); walkBind(root); }
    else {
      const lc = Array.from(root.childNodes), nc = Array.from(frag.childNodes);
      for (let i = 0; i < nc.length; i++) { if (i < lc.length) morph(lc[i], nc[i]); else { root.appendChild(nc[i]); walkBind(nc[i]); } }
      for (let i = nc.length; i < lc.length; i++) lc[i].remove();
    }
    save();
  }

  function sizeProps() { return { largeur: Math.round(window.innerWidth), hauteur: Math.round(window.innerHeight) }; }

  function save() {
    const s = {};
    for (const k of KEEP) if (k in comp.state) s[k] = comp.state[k];
    store.set(KEY, s);
  }

  function start() {
    const host = document.querySelector('x-dc');
    const script = document.querySelector('script[type="text/x-dc"]');
    if (!host || !script) return;
    const helmet = host.querySelector('helmet');
    if (helmet) { for (const c of Array.from(helmet.childNodes)) document.head.appendChild(c); helmet.remove(); }
    tpl = document.createElement('template');
    tpl.innerHTML = host.innerHTML;
    root = document.createElement('div');
    root.id = 'tia-root';
    host.replaceWith(root);

    let defs = {};
    try { defs = JSON.parse(script.getAttribute('data-props') || '{}'); } catch (e) {}
    const props = {};
    for (const k in defs) if (k[0] !== '$' && 'default' in defs[k]) props[k] = defs[k].default;
    if (WIDGET === 'actus') props.disposition = 'lignes';
    Object.assign(props, sizeProps());

    const Component = new Function('DCLogic', script.textContent + '\n;return Component;')(DCLogic);
    comp = new Component(props);
    const saved = store.get(KEY) || {};
    const shared = store.get(THEME_KEY);
    comp.state = Object.assign({}, comp.state, saved, shared ? { theme: shared } : {});
    render();

    addEventListener('resize', schedule);
    addEventListener('storage', (e) => { if (e.key === THEME_KEY) { const t = store.get(THEME_KEY); if (t && t !== comp.state.theme) { comp.state = Object.assign({}, comp.state, { theme: t }); schedule(); } } });
    addEventListener('message', (e) => { if (e.data && e.data.tiaSetTheme && e.data.tiaSetTheme !== comp.state.theme) { comp.state = Object.assign({}, comp.state, { theme: e.data.tiaSetTheme }); schedule(); } });
    try { parent.postMessage({ tiaTheme: comp.state.theme || props.theme || 'nuit' }, '*'); } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
