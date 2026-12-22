/* =========================================================
   i18n.js – wybór języka (PL / EN). Źródłem są teksty angielskie w kodzie; w trybie PL
   tłumaczy je warstwa na poziomie DOM (słownik GI.i18n.add + wzorce GI.i18n.addX).
   Logika gry, klucze zapisu i nazwy akcji są nietknięte. Nazwy walut (SCRAP, EMBERS, $CORIUM) zostają po angielsku.
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const I = (GI.i18n = {});
  const D = Object.create(null), X = [];
  I.lang = () => (GI.S && GI.S.set && GI.S.set.lang) || 'pl';
  const DL = Object.create(null);
  I.add = (o) => { for (const k in o) { const kk = k.replace(/\s+/g, ' ').trim(); D[kk] = o[k]; DL[kk.toLowerCase()] = o[k]; } };
  I.addX = (a) => { a.forEach((p) => X.push(p)); };
  I.has = (k) => D[k.replace(/\s+/g, ' ').trim()] !== undefined;
  const tr = (s) => {
    if (!/[A-Za-z]{2}/.test(s)) return null;
    const k = s.replace(/\s+/g, ' ').trim();
    if (D[k] !== undefined) return D[k];
    if (k === k.toUpperCase() && DL[k.toLowerCase()] !== undefined) return DL[k.toLowerCase()].toLocaleUpperCase('pl');
    for (let i = 0; i < X.length; i++) { const m = X[i][0].exec(k); if (m) return typeof X[i][1] === 'function' ? X[i][1].apply(null, m) : k.replace(X[i][0], X[i][1]); }
    return null;
  };
  I.tr = tr;
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1 };
  const text = (n) => {
    const v = n.nodeValue;
    if (n.__t === v) return;
    const p = n.parentNode;
    if (!p || SKIP[p.nodeName] || (p.closest && p.closest('[data-no-i18n]'))) return;
    const t = tr(v);
    if (t === null || t === v.trim()) return;
    const out = v.match(/^\s*/)[0] + t + v.match(/\s*$/)[0];
    n.__t = out; n.nodeValue = out;
  };
  const ATTR = ['title', 'aria-label', 'placeholder'];
  const attr = (el, a) => { const v = el.getAttribute(a); if (!v) return; const t = tr(v); if (t !== null && t !== v) el.setAttribute(a, t); };
  /* bloki z wstawkami inline (<b>, <small>...): tłumaczone w całości jako HTML bez atrybutów; atrybuty oryginału wracają do tagów po kolei */
  const INL = { B: 1, I: 1, EM: 1, STRONG: 1, SMALL: 1, SPAN: 1, BR: 1, U: 1, CODE: 1 };
  const stripH = (h) => h.replace(/<(\/?)([a-z]+)(?:\s[^>]*)?(\/?)>/gi, '<$1$2$3>');
  const isBlock = (el) => {
    if (!el.firstElementChild || SKIP[el.nodeName] || INL_ONLY(el)) return false;
    for (const c of el.querySelectorAll('*')) { if (!INL[c.nodeName]) return false; }
    let d = ''; for (const n of el.childNodes) if (n.nodeType === 3) d += n.nodeValue;
    return /[A-Za-z]{3,}.*[A-Za-z]{3,}/.test(d.trim());
  };
  const INL_ONLY = (el) => !!(el.closest && el.closest('[data-no-i18n]'));
  I.blockKey = (el) => stripH(el.innerHTML).replace(/\s+/g, ' ').trim();
  I.isBlock = isBlock;
  const blocks = (root) => {
    const list = root.nodeType === 1 ? [root].concat([...root.querySelectorAll('*')]) : [];
    for (const el of list) {
      if (el.__b || !isBlock(el)) continue;
      const key = I.blockKey(el), t = tr(key);
      if (t === null || t === key) continue;
      const orig = {}; const re = /<([a-z]+)(\s[^>]*)?>/gi; let m;
      while ((m = re.exec(el.innerHTML))) { (orig[m[1].toLowerCase()] = orig[m[1].toLowerCase()] || []).push(m[2] || ''); }
      const cnt = {};
      el.innerHTML = t.replace(/<([a-z]+)>/gi, (x, n) => { n = n.toLowerCase(); const i = cnt[n] = (cnt[n] || 0); cnt[n]++; return '<' + n + ((orig[n] && orig[n][i]) || '') + '>'; });
      el.__b = 1;
    }
  };
  const walk = (root) => {
    if (root.nodeType === 3) { text(root); return; }
    if (root.nodeType !== 1) return;
    blocks(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) text(n);
    const els = root.querySelectorAll('[title],[aria-label],[placeholder]');
    ATTR.forEach((a) => { if (root.hasAttribute(a)) attr(root, a); els.forEach((e) => { if (e.hasAttribute(a)) attr(e, a); }); });
  };
  I.start = function () {
    if (I.lang() !== 'pl' || I.on) return;
    I.on = true;
    document.documentElement.lang = 'pl';
    walk(document.body);
    new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === 'childList') m.addedNodes.forEach(walk);
        else if (m.type === 'characterData') text(m.target);
        else if (m.type === 'attributes') attr(m.target, m.attributeName);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  };
  I.toggle = function () {
    GI.S.set.lang = I.lang() === 'pl' ? 'en' : 'pl';
    GI.save();
    location.reload();
  };
  I.chosen = () => !!(GI.S && GI.S.set && GI.S.set.lang);
  /* okienko wyboru języka przy pierwszym uruchomieniu; po wyborze wywołuje cb */
  I.choose = function (cb) {
    const pick = (l) => () => {
      GI.S.set.lang = l; GI.save();
      if (l === 'en') { location.reload(); return; }
      I.start();
      if (cb) setTimeout(cb, 200);
    };
    GI.dialog({
      title: 'JĘZYK / LANGUAGE',
      body: '<p class="dlg-text" data-no-i18n>Wybierz język gry.<br>Choose the game language.<br><span class="muted">Można to zmienić później w USTAWIENIACH. / You can change it later in SETTINGS.</span></p>',
      buttons: [{ t: 'POLSKI', cls: 'primary', fn: pick('pl') }, { t: 'ENGLISH', fn: pick('en') }]
    });
  };
  /* gracze, którzy już widzieli intro, dostają wybór języka raz */
  GI.startupHooks = (GI.startupHooks || []).concat(() => {
    if (!I.chosen() && GI.S.introSeen) setTimeout(() => I.choose(() => { if (!GI.S.set.tut && GI.cockpit && GI.cockpit.tutorial) GI.cockpit.tutorial(0); }), 450);
  });
  I.label = () => 'LANGUAGE: ' + (I.lang() === 'pl' ? 'POLSKI' : 'ENGLISH');
})();
