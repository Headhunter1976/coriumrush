/* =========================================================
   ui-common.js – wspólne elementy UI: delegacja zdarzeń (data-act),
   toasty, modale, dialogi potwierdzeń, podzakładki, karty, paski
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});

  /* ---------- Rejestr akcji: <button data-act="modul.akcja" data-id="..."> ---------- */
  GI.acts = {};
  GI.on = (name, fn) => { GI.acts[name] = fn; };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled || el.classList.contains('disabled')) return;
    const fn = GI.acts[el.dataset.act];
    if (fn) { e.stopPropagation(); fn(el, e); }
  });

  /* ---------- Ikony w statycznym HTML: <span data-icon="home"> ---------- */
  GI.hydrateIcons = function (root) {
    (root || document).querySelectorAll('[data-icon]').forEach((el) => {
      if (!el.dataset.done) { el.innerHTML = GI.uiIcon(el.dataset.icon); el.dataset.done = '1'; }
    });
  };

  /* ---------- Toast ---------- */
  GI.toast = function (msg, kind) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.textContent = msg;
    root.appendChild(t);
    while (root.children.length > 3) root.firstChild.remove();
    setTimeout(() => t.classList.add('out'), 2200);
    setTimeout(() => t.remove(), 2600);
  };

  /* ---------- Pływający tekst (FX) ---------- */
  GI.floatText = function (x, y, text, cls) {
    const layer = document.getElementById('fx-layer');
    if (!layer) return;
    const f = document.createElement('div');
    f.className = 'float-num ' + (cls || '');
    f.textContent = text;
    f.style.left = x + 'px';
    f.style.top = y + 'px';
    layer.appendChild(f);
    setTimeout(() => f.remove(), 1000);
  };

  /* ---------- Górny pasek ---------- */
  GI.refreshTop = function () {
    const S = GI.S;
    if (!S) return;
    const set = (id, v) => { const e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; };
    set('top-cr', GI.fmtCr(S.cr));
    set('top-scrap', GI.fmt(S.scrap));
    set('top-corium', S.corium % 1 ? GI.fmt(S.corium, 2) : GI.fmt(S.corium));
    set('pilot-rank', 'CMDR • ' + GI.rank().n);
    set('pilot-name', GI.tg.name());
    const av = document.getElementById('pilot-avatar');
    if (av) {
      const cls = 'avatar frame-' + S.cur.frame;
      if (av.className !== cls) {
        av.className = cls;
        const im = GI.IMG['frame_' + S.cur.frame];
        if (im) { av.dataset.fr = '1'; av.style.setProperty('--fr', 'url(' + im + ')'); } else { delete av.dataset.fr; av.style.removeProperty('--fr'); }
      }
      GI.hydrateIcons(av);
    }
  };

  /* ---------- Modal (jeden naraz) ---------- */
  /* Delikatna wymiana zawartości: istniejące węzły (zwłaszcza <img>) zostają, zmieniają się tylko różnice -> brak migania */
  GI.morph = function morph(oldN, newN) {
    if (oldN.nodeType !== newN.nodeType || oldN.nodeName !== newN.nodeName) { oldN.replaceWith(newN); return; }
    if (oldN.nodeType === 3 || oldN.nodeType === 8) { if (oldN.data !== newN.data) oldN.data = newN.data; return; }
    if (oldN.nodeType !== 1) return;
    for (const a of Array.from(oldN.attributes)) if (!newN.hasAttribute(a.name)) oldN.removeAttribute(a.name);
    for (const a of Array.from(newN.attributes)) if (oldN.getAttribute(a.name) !== a.value) oldN.setAttribute(a.name, a.value);
    GI.morphKids(oldN, newN);
  };
  GI.morphKids = function (oldN, newN) {
    const nk = Array.from(newN.childNodes);
    nk.forEach((c, k) => { if (k < oldN.childNodes.length) GI.morph(oldN.childNodes[k], c); else oldN.appendChild(c); });
    while (oldN.childNodes.length > nk.length) oldN.removeChild(oldN.lastChild);
  };
  const M = (GI.modal = { id: null, render: null, title: '', onClose: null });
  M.open = function (id, title, render, opts) {
    const was = !!M.id;
    M.id = id; M.title = title; M.render = render;
    M.onClose = (opts && opts.onClose) || null;
    M.wide = !!(opts && opts.wide);
    M.draw(!was);
    GI.tg.haptic('select');
  };
  M.draw = function (fresh) {
    const root = document.getElementById('modal-root');
    if (!M.id) { root.innerHTML = ''; return; }
    const prev = root.querySelector('.modal-body');
    const scroll = prev && !fresh ? prev.scrollTop : 0;
    const cur = root.querySelector('.modal');
    if (!fresh && cur && cur.dataset.modal === M.id && (M.wide ? cur.classList.contains('wide') : !cur.classList.contains('wide'))) {
      /* odświeżenie: ramka okna zostaje, wymieniamy tylko zawartość (bez migania) */
      const h2 = cur.querySelector('.modal-head h2'); if (h2 && h2.innerHTML !== M.title) h2.innerHTML = M.title;
      const bd = cur.querySelector('.modal-body');
      if (bd) {
        const html = M.render();
        if (bd.dataset.h !== html) { bd.dataset.h = html; const tp = document.createElement('div'); tp.innerHTML = html; GI.morphKids(bd, tp); bd.querySelectorAll('img').forEach((i) => { i.decoding = 'sync'; }); }
        if (scroll) bd.scrollTop = scroll;
        return;
      }
    }
    const still = fresh ? '' : ' still';      // odświeżenie nie odtwarza animacji wjazdu (inaczej obraz skacze)
    root.innerHTML = `<div class="modal-back${still}" data-act="modal.backdrop">
      <div class="modal ${M.wide ? 'wide' : ''}${still}" data-modal="${M.id}">
        <div class="modal-head"><h2>${M.title}</h2>
          <button class="icon-btn" data-act="modal.close" aria-label="Close">${GI.icon('close')}</button></div>
        <div class="modal-body">${M.render()}</div>
      </div></div>`;
    const body = root.querySelector('.modal-body');
    if (body) body.querySelectorAll('img').forEach((i) => { i.decoding = 'sync'; });
    if (body && scroll) body.scrollTop = scroll;
  };
  M.refresh = function () { if (M.id) M.draw(false); };
  M.close = function () {
    if (!M.id) return;
    const cb = M.onClose;
    M.id = null; M.render = null; M.onClose = null;
    document.getElementById('modal-root').innerHTML = '';
    if (cb) cb();
  };
  GI.on('modal.close', () => M.close());
  GI.on('modal.backdrop', (el, e) => { if (e.target === el) M.close(); });

  /* ---------- Dialog potwierdzenia / informacji ---------- */
  GI.dialog = function (o) {
    const root = document.getElementById('dialog-root');
    const buttons = o.buttons || [{ t: 'OK' }];
    const btns = buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-dlg="${i}">${b.t}</button>`).join('');
    root.innerHTML = `<div class="modal-back dlg ${o.cls ? 'bk-' + o.cls : ''}"><div class="modal small ${o.cls || ''}">
      <div class="modal-head"><h2>${o.title || ''}</h2></div>
      <div class="modal-body"><div class="dlg-text">${o.body || ''}</div><div class="btn-row">${btns}</div></div></div></div>`;
    root.querySelectorAll('[data-dlg]').forEach((b) => b.addEventListener('click', () => {
      const def = buttons[+b.dataset.dlg];
      if (def && def.stay) {                       // okno zostaje w miejscu; fn zwraca {title, body} z nową treścią albo nic (wtedy się zamyka)
        const upd = def.fn && def.fn();
        if (upd && upd.body != null) { root.querySelector('.modal-head h2').innerHTML = upd.title || ''; root.querySelector('.dlg-text').innerHTML = upd.body; }
        else root.innerHTML = '';
        return;
      }
      root.innerHTML = '';
      if (def && def.fn) def.fn();
    }));
  };
  GI.confirm = (title, body, fn, yes) =>
    GI.dialog({ title, body, buttons: [{ t: 'CANCEL' }, { t: yes || 'CONFIRM', cls: 'primary', fn }] });
  GI.info = (title, body) => GI.dialog({ title, body, buttons: [{ t: 'OK', cls: 'primary' }] });

  /* ---------- Ekran nagrody (kanistry, koło): rozmyte tło, drżący kanister, błysk, nagrody wyskakują ---------- */
  GI.rewardScreen = function (o) {
    const old = document.getElementById('reward'); if (old) old.remove();
    const el = document.createElement('div'); el.id = 'reward'; el.className = 'reward';
    const items = (o.items || []).map((it, k) => `<div class="rw-box" style="--d:${0.15 + k * 0.18}s"><div class="rw-ic">${it.icon}</div><b>${it.txt}</b></div>`).join('');
    const cf = false && o.confetti ? Array.from({ length: 42 }, () => `<i class="cf" style="left:${GI.rnd(0, 100)}%;background:${['#ffb84d', '#38bdf8', '#7be37b', '#ff5d73', '#f3e9a6'][GI.rndInt(0, 4)]};animation-delay:${GI.rnd(0, 1.2).toFixed(2)}s;animation-duration:${GI.rnd(2, 3.6).toFixed(2)}s"></i>`).join('') : '';
    const fxm = o.fx || (o.confetti ? 'sparks' : '');
    const fxs = fxm === 'sparks' ? Array.from({ length: 60 }, () => { const sz = GI.rnd(3, 6).toFixed(1); return `<i class="fx-spark" style="left:${GI.rnd(0, 100)}%;width:${sz}px;height:${sz}px;--dx:${GI.rndInt(-40, 40)}px;animation-delay:${GI.rnd(0, 1.6).toFixed(2)}s;animation-duration:${GI.rnd(2.6, 4.6).toFixed(2)}s"></i>`; }).join('')
      : fxm === 'smoke' ? Array.from({ length: 14 }, () => { const sz = GI.rndInt(90, 170); return `<i class="fx-smoke" style="left:${GI.rnd(-5, 95)}%;width:${sz}px;height:${sz}px;--dx:${GI.rndInt(-50, 50)}px;animation-delay:${GI.rnd(0, 3).toFixed(2)}s;animation-duration:${GI.rnd(4, 7).toFixed(2)}s"></i>`; }).join('') : '';
    el.innerHTML = `${cf}${fxs}<div class="rw-title">${o.title || 'YOUR REWARD!'}</div>
      ${o.sub ? `<div class="rw-sub">${o.sub}</div>` : ''}
      ${o.big ? `<div class="rw-big">${o.big}</div>` : ''}
      ${items ? `<div class="rw-items">${items}</div>` : ''}
      ${o.art ? `<div class="rw-art"${o.pad ? ` style="margin-top:${o.pad}px"` : ''}><i class="rw-flash" style="background-image:url(${GI.IMG.fx_burst})"></i><div class="rw-art-in">${o.art}</div></div>` : ''}
      <button class="btn primary rw-btn">${o.btn || 'COLLECT'}</button>`;
    document.body.appendChild(el);
    let closed = false;
    const open = () => { el.classList.remove('shake'); el.classList.add('open'); if (o.artOpen) { const ai = el.querySelector('.rw-art-in'); if (ai) ai.innerHTML = o.artOpen; } GI.tg.haptic('success'); };
    if (o.art && !o.quick) { el.classList.add('shake'); setTimeout(open, 1150); } else open();
    el.querySelector('.rw-btn').addEventListener('click', () => {
      if (closed || !el.classList.contains('open')) return;
      closed = true; el.classList.add('out'); setTimeout(() => el.remove(), 250);
      if (o.onClose) o.onClose();
    });
  };


  /* ---------- Komponenty ---------- */
  /* Podzakładki: tabs=[{id,n,icon?}], akcja = act, aktywna = cur */
  /* ikona zakładki/przycisku: grafika ti_<nazwa> jeśli jest, inaczej ikona liniowa */
  GI.tabIcon = (n) => (GI.IMG && GI.IMG['ti_' + n] ? `<img class="ti" src="${GI.IMG['ti_' + n]}" alt="" draggable="false">` : GI.icon(n));
  GI.subtabs = (tabs, cur, act, cls) =>
    `<div class="subtabs ${cls || ''}" style="--cols:${tabs.length <= 4 ? tabs.length : Math.ceil(tabs.length / 2)}">${tabs.map((t) =>
      `<button class="subtab ${t.id === cur ? 'active' : ''} ${t.hot ? 'hot' : ''}" data-act="${act}" data-id="${t.id}">${t.icon ? GI.tabIcon(t.icon) : ''}<span>${t.n}</span></button>`).join('')}</div>`;

  GI.bar = (pct, cls, label) =>
    `<div class="bar ${cls || ''}"><i style="width:${GI.clamp(pct, 0, 100)}%"></i>${label ? `<span>${label}</span>` : ''}</div>`;

  GI.cur = (t, v) => `<span class="cur-inline ${t}">${GI.curIcon(t)}<b>${typeof v === 'number' ? (t === 'cr' ? GI.fmtCr(v) : GI.fmt(v)) : v}</b></span>`;

  GI.btn = (label, act, o) => {
    o = o || {};
    const data = Object.keys(o.data || {}).map((k) => ` data-${k}="${GI.esc(o.data[k])}"`).join('');
    return `<button class="btn ${o.cls || ''} ${o.off ? 'disabled' : ''}" data-act="${act}"${data}>${o.icon ? GI.tabIcon(o.icon) : ''}<span>${label}</span></button>`;
  };

  /* Karta przedmiotu. o: { act, selected, price, extra } */
  GI.itemCard = function (it, o) {
    o = o || {};
    const col = GI.itemCol(it), r = GI.rar(GI.rarIdx(it.rar));
    let stats;
    if (it.cat === 'rune') stats = `<li><em>${GI.runeDesc(it)}</em></li>`;
    else if (it.cat === 'shovel' && it.basic) stats = '<li class="muted"><em>NO MINE · NO MODS</em></li>';
    else if (it.cat === 'shovel') stats = Object.keys(it.stats).map((k) => `<li><em>${GI.statLabel[k]}</em><b>${GI.shovelStat(it, k)}</b></li>`).join('');
    else stats = Object.keys(it.stats).map((k) => `<li><em>${GI.statLabel[k]}</em><b>+${GI.stat(it, k)}%</b></li>`).join('');
    const stack = it.cat === 'scroll' || it.cat === 'crystal' || it.cat === 'rune' || it.cat === 'shard';
    const lvl = stack ? 'x' + (it.qty || 1) : '+' + (it.lvl || 0);
    const cat = it.cat === 'scroll' ? (it.bless ? 'CRYO-STABILIZER' : 'POWER CONDUIT') : (GI.CAT_LABEL[it.cat] || it.cat.toUpperCase());
    const cd = it.cdUntil && it.cdUntil > Date.now() ? ' · ' + GI.fmtTime((it.cdUntil - Date.now()) / 1000) : '';
    const pwLine = it.cat === 'shovel' && (it.lvl || 0) > 0 ? `<div class="ic-craft">Beam Calibration Lv.${it.lvl} · power ${GI.fmt(Math.round(GI.powerUse(it)))}/${GI.fmt(GI.powerMax(it))}</div>` : '';
    const craftLine = GI.EQ_LIMIT && GI.EQ_LIMIT[it.cat] && !it.basic ? `<div class="ic-craft"><span class="cr-seg">${[0, 1, 2].map((i) => `<i class="${i < (it.cc || 0) ? 'on' : ''}"></i>`).join('')}</span> Craft ${it.cc || 0}/3${cd}</div>` : '';
    const runeLine = it.cat === 'shovel' && !it.basic && it.runes ? (() => { const T = GI.D.SHOVEL[(it.tier || 1) - 1] || {}; const mx = Math.max(T.slots || 0, it.runes.length); let h = ''; for (let i = 0; i < mx; i++) h += i < it.runes.length ? `<i class="slot ${it.runes[i] ? 'on l' + it.runes[i].l : ''}">${it.runes[i] ? '<span class="rs-art">' + GI.itemArt({ cat: 'rune', rk: it.runes[i].k, rl: it.runes[i].l }) + '</span>' : ''}</i>` : '<i class="miss"></i>'; return `<div class="ic-runes">${h}</div>`; })() : '';
    const price = o.price != null ? `<div class="ic-price">${GI.cur('cr', o.price)}</div>` : '';
    const attrs = o.act ? ` data-act="${o.act}" data-id="${it.id}"` : '';
    const L = stack ? 0 : (it.lvl || 0);
    const enl = GI.enlTier(L);   // aura wg poziomu ulepszenia (wzór: market Labradora)
    return `<div class="item-card ${o.selected ? 'sel' : ''} ${it.eq ? 'eq' : ''}" style="--tc:${col}"${attrs}${enl ? ' data-enl="' + enl + '"' : ''}${L >= 9 ? ' data-hot="1"' : ''}>
      <div class="ic-top"><span class="ic-lvl">${L > 0 ? '' : lvl}</span><span class="ic-rar">${r.n}</span></div>
      <div class="ic-art">${GI.itemArt(it)}${L > 0 ? `<span class="ic-lvlb">+${L}</span>` : ''}</div>
      <div class="ic-name">${GI.esc(it.name)}</div>
      <div class="ic-sub"><span>${cat}</span><span>${it.serial || ''}</span></div>
      ${craftLine}${pwLine}${runeLine}<ul class="ic-stats">${stats || '<li class="muted"><em>—</em></li>'}</ul>
      ${it.eq ? '<div class="ic-eq">EQUIPPED</div>' : ''}${price}${o.extra || ''}</div>`;
  };

  GI.enlTier = (L) => (L >= 17 ? 6 : L >= 13 ? 5 : L >= 10 ? 4 : L >= 8 ? 3 : L >= 6 ? 2 : L >= 4 ? 1 : 0);

  GI.pager = (page, pages, act) => pages <= 1 ? '' :
    `<div class="pager">
      <button class="icon-btn" data-act="${act}" data-id="${page - 1}" ${page <= 0 ? 'disabled' : ''}>${GI.icon('chevL')}</button>
      <span>${page + 1} / ${pages}</span>
      <button class="icon-btn" data-act="${act}" data-id="${page + 1}" ${page >= pages - 1 ? 'disabled' : ''}>${GI.icon('chevR')}</button></div>`;

  GI.empty = (txt, icon) => `<div class="empty">${GI.icon(icon || 'info')}<p>${txt}</p></div>`;

  /* Odświeżenie aktywnego widoku i modala po akcji */
  GI.rerender = function () {
    GI.refreshTop();
    const m = { home: GI.cockpit, hero: GI.hero, inventory: GI.inventory, wallet: GI.wallet }[GI.tab];
    if (m && m.render) m.render();
    GI.modal.refresh();
  };
})();
