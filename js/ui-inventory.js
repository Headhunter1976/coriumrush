/* =========================================================
   ui-inventory.js – zakładka INVENTORY (CARGO): INVENTORY, CRAFT, ENCHANT
   Logika craftu/enchantu jest w items.js (GI.doCraft / GI.doEnchant).
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const D = GI.D;
  const I = (GI.inventory = {});
  const esc = (s) => GI.esc(s);
  /* ekran wyniku łączenia modów (obie ścieżki: stanowisko i karta modu) */
  function modResult(res) {
    if (!res) return;
    if (res.ok) GI.rewardScreen({ title: 'MOD SYNTHESIZED!', fx: 'sparks', btn: 'OK',
      art: `<div class="loot-reveal">${GI.itemCard(res.item)}</div>`, sub: `${esc(GI.itemName(res.item))} · 4 mods fused into one` });
    else GI.rewardScreen({ title: 'SYNTHESIS FAILED', fx: 'smoke', btn: 'OK',
      art: `<img class="cap-img modfail" src="${GI.IMG.rw_modfail || GI.IMG.rw_fail}" alt="" draggable="false">`,
      big: `<div class="rw-amt">−${res.lost} MODS</div>`, sub: 'The mods burned out during fusion.',
      items: res.shards ? [{ icon: `<img src="${GI.IMG.item_shard}" alt="">`, txt: 'x' + res.shards + ' DATA FRAGMENT' }] : [] });
  }

  const TABS = [
    { id: 'inv', n: 'INVENTORY', icon: 'cargo' },
    { id: 'craft', n: 'ENGINEERING', icon: 'anvil' },
    { id: 'ench', n: 'OVERCLOCK', icon: 'flask' }
  ];
  const CATS = [
    { id: 'shovel', n: 'LASERS', icon: 'pick' }, { id: 'rune', n: 'MODS', icon: 'sensor' },
    { id: 'scroll', n: 'CONDUITS', icon: 'scroll' }, { id: 'skin', n: 'SKINS', icon: 'skin' }
  ];
    const SORTS = [['rar', 'RARITY'], ['lvl', 'LEVEL'], ['name', 'NAME']];
  const FILT = ['all'].concat(D.RAR.map((r) => r.id));
  const PER_PAGE = 6;

  /* Stan UI trzymany w S.ui (zapisuje się razem z grą) */
  const U = function () {
    const u = GI.S.ui;
    if (!u.inv) u.inv = { tab: 'inv', cat: 'shovel', page: 0, sort: 'rar', filt: 'all', eq: false };
    if (!u.craft) u.craft = { cat: 'shovel', slots: [] };
    if (!u.ench) u.ench = { target: null, scroll: null, crys: 0 };
    if (!u.ench.mode) u.ench.mode = 'ench';
    return u;
  };
  const byId = (id) => GI.S.items.find((x) => x.id === id) || null;
  const after = () => { GI.save(); GI.refreshTop(); I.render(); };
  const benchSt = (n) => `style="background-image:url(${(GI.IMG['scene_' + n] || GI.IMG['bench_' + n])});--fr:url(${GI.IMG.slot_frame});--frr:url(${GI.IMG.slot_res})"`;
  const sw = (act, cur, opts) =>
    `<div class="switch">${opts.map((x) => `<button class="${x[0] === cur ? 'active' : ''}" data-act="${act}" data-id="${x[0]}">${x[1]}</button>`).join('')}</div>`;

  /* Ile sztuk danego przedmiotu jest już zajętych w gniazdach */
  const used = (ids, id) => ids.filter((x) => x === id).length;
  const left = (it, ids) => (it.qty || 1) - used(ids, it.id);

  /* =======================================================
     INVENTORY
     ======================================================= */
  function invList() {
    const S = GI.S, v = U().inv;
    let list = S.items.filter((i) => i.cat === v.cat || (v.cat === 'scroll' && i.cat === 'crystal') || (v.cat === 'rune' && i.cat === 'shard'));
    if (v.eq) list = list.filter((i) => i.eq);
    if (v.filt !== 'all') list = list.filter((i) => i.rar === v.filt);
    if (v.sort === 'rar') list.sort((a, b) => GI.rarIdx(b.rar) - GI.rarIdx(a.rar) || (b.lvl || 0) - (a.lvl || 0));
    else if (v.sort === 'lvl') list.sort((a, b) => (b.lvl || 0) - (a.lvl || 0));
    else list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }
  function slotsLine() {
    const S = GI.S;
    const n = (c) => S.items.filter((i) => i.cat === c && i.eq).length;
    return `<div class="inv-slots"><span>LASER <b>${n('shovel')}/1</b></span><span>MODS <b>${S.items.filter((i) => i.cat === 'rune').reduce((a, i) => a + (i.qty || 1), 0)}</b></span><span>ITEMS <b>${S.items.length}</b></span></div>`;
  }
  function invHTML() {
    const S = GI.S, v = U().inv;
    let main;
    if (v.cat === 'skin') {
      main = `<div class="skin-grid">${S.owned.skin.map((id) => D.SKINS.find((s) => s.id === id)).filter(Boolean).map((sk) => {
        const on = S.cur.skin === sk.id;
        return `<div class="card skin-card ${on ? 'sel' : ''}"><div class="skin-art">${GI.skinPreview(sk)}</div><h3>${sk.n}</h3>
          ${GI.btn(on ? 'EQUIPPED' : 'EQUIP', 'inv.skin', { cls: 'sm block ' + (on ? '' : 'primary'), data: { id: sk.id }, off: on })}</div>`;
      }).join('')}</div><p class="muted small-note">More paint jobs are available in WALLET → STORE.</p>`;
    } else {
      const list = invList(), pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
      v.page = GI.clamp(v.page, 0, pages - 1);
      const view = list.slice(v.page * PER_PAGE, (v.page + 1) * PER_PAGE);
      const equipable = !!GI.EQ_LIMIT[v.cat];
      main = `<div class="out-tools">
          ${GI.btn('SORT: ' + SORTS.find((x) => x[0] === v.sort)[1], 'inv.sort', { cls: 'sm ghost', icon: 'filter' })}
          ${GI.btn('RARITY: ' + (v.filt === 'all' ? 'ALL' : GI.rar(GI.rarIdx(v.filt)).n), 'inv.filt', { cls: 'sm ghost' })}
          ${equipable ? GI.btn('EQUIPPED ' + (v.eq ? 'ON' : 'OFF'), 'inv.eq', { cls: 'sm ' + (v.eq ? 'primary' : 'ghost') }) : ''}</div>
        ${view.length ? `<div class="item-grid">${view.map((it) => GI.itemCard(it, { act: 'inv.pick' })).join('')}</div>` : GI.empty('Nothing here yet. Buy items in OUTFITTING, open cargo pods or run the Anomaly Mine.', 'cargo')}
        ${GI.pager(v.page, pages, 'inv.page')}`;
    }
    return slotsLine() + GI.subtabs(CATS, v.cat, 'inv.cat', 'small') + main;
  }
  GI.on('inv.cat', (el) => { const v = U().inv; v.cat = el.dataset.id; v.page = 0; I.render(); });
  GI.on('inv.sort', () => { const v = U().inv; v.sort = SORTS[(SORTS.findIndex((x) => x[0] === v.sort) + 1) % SORTS.length][0]; v.page = 0; I.render(); });
  GI.on('inv.filt', () => { const v = U().inv; v.filt = FILT[(FILT.indexOf(v.filt) + 1) % FILT.length]; v.page = 0; I.render(); });
  GI.on('inv.eq', () => { const v = U().inv; v.eq = !v.eq; v.page = 0; I.render(); });
  GI.on('inv.page', (el) => { U().inv.page = +el.dataset.id; I.render(); });
  GI.on('inv.skin', (el) => { GI.S.cur.skin = el.dataset.id; GI.tg.haptic('select'); GI.toast('Paint job applied', 'ok'); after(); });

  /* Okno szczegółów lasera (wzór: Labrador): obrazek w ramce + plakietka poziomu, sloty modów, Craft, statystyki z paskami, Focus */
  (function () {
    const root = document.documentElement.style;
    for (const k of ['frame', 'art', 'badge', 'dtop', 'dbot']) if (GI.IMG['det_' + k]) root.setProperty('--det-' + k, `url(${GI.IMG['det_' + k]})`);
  })();
  GI.shovelDetail = function (it, o) {
    o = o || {};
    const L = it.lvl || 0, enl = GI.enlTier(L), col = GI.itemCol(it), rr = GI.rar(GI.rarIdx(it.rar));
    const cd = it.cdUntil && it.cdUntil > Date.now() ? ' · ' + GI.fmtTime((it.cdUntil - Date.now()) / 1000) : '';
    const rg = (D.SHOVEL_RANGE[(it.tier || 1) - 1] || [1, 7]);
    const stats = it.basic ? '<div class="sub" style="text-align:center">NO MINE · NO MODS</div>' : ['cr', 'pls', 'spd'].map((k) => {
      const v = +GI.shovelStat(it, k), pc = Math.max(3, Math.min(100, v / rg[1] * 100));
      return `<div class="det-stat"><em>${GI.statLabel[k]}</em><span class="dbar"><i style="width:${pc}%"></i></span><b>${v}</b></div>`;
    }).join('');
    const n = it.runes ? it.runes.length : 0;
    const cols = n === 4 ? 4 : Math.min(3, n);
    const slots = !it.basic && it.runes ? `<div class="det-h"><span>MOD SLOTS</span><b>${it.runes.filter(Boolean).length} / ${n}</b></div><div class="mslots dslots ${o.shop ? 'mini' : ''}" style="grid-template-columns:repeat(${o.shop ? n : cols},minmax(0,1fr))">${it.runes.map((r) => o.shop
      ? '<div class="mslot"><span class="ms-plus">' + GI.icon('plus') + '</span></div>'
      : r
        ? `<button class="mslot filled" style="--tc:${D.RAR[r.l - 1].c}" data-act="rune.open" data-id="${it.id}"><div class="ms-art">${GI.itemArt({ cat: 'rune', rk: r.k, rl: r.l })}</div><b>${D.RUNES[r.k].n.toUpperCase()}</b><em>LEVEL ${r.l}</em></button>`
        : `<button class="mslot" data-act="rune.open" data-id="${it.id}"><span class="ms-plus">${GI.icon('plus')}</span><b>EMPTY</b></button>`).join('')}</div>${o.shop ? '' : '<div class="sub" style="text-align:center">Tap a slot to put in or take out a mod.</div>'}` : '';
    const craft = !it.basic ? `<div class="det-craft"><span>Craft ${it.cc || 0}/3${cd}</span><span class="cr-seg big">${[0, 1, 2].map((i) => `<i class="${i < (it.cc || 0) ? 'on' : ''}"></i>`).join('')}</span></div>` : '';
    const focus = !it.basic ? `<div class="kv"><span>Beam Calibration Lv.${L}</span><b>${GI.fmt(Math.round(GI.powerUse(it)))} / ${GI.fmt(GI.powerMax(it))}</b></div>${GI.bar(GI.powerMax(it) ? GI.powerUse(it) / GI.powerMax(it) * 100 : 0, 'cyan', '')}<div class="sub" style="text-align:center">At Lvl.${L + 1} power will be: <b>${GI.fmt(GI.powerNext(it))}</b></div>` : '<div class="sub" style="text-align:center">Works for cycles and expeditions. It cannot dig in the Anomaly Mine and has no mod slots.</div>';
    return `<div class="det-top"><div class="det-art" style="--tc:${col}"><div class="det-in"><div class="item-card bare" ${enl ? 'data-enl="' + enl + '"' : ''}${L >= 9 ? ' data-hot="1"' : ''} style="--tc:${col}"><div class="ic-art">${GI.itemArt(it)}</div></div></div>${L > 0 ? `<div class="det-badge"><b>+${L}</b></div>` : ''}</div></div>
      <div class="det-name">${esc(it.name || GI.itemName(it)).toUpperCase()}</div>
      <div class="det-serial"><span style="color:${col}">${rr.n}</span>${it.serial ? ' · ' + it.serial : ''}${it.eq ? ' · <b class="det-eqt">EQUIPPED</b>' : ''}</div>
      ${slots}${craft}<div class="det-stats">${stats}</div>${focus}`;
  };

  /* Okno szczegółów modów, zestawów i reszty przedmiotów – ten sam styl co dla laserów */
  GI.itemDetail = function (it) {
    const col = GI.itemCol(it), rr = GI.rar(GI.rarIdx(it.rar));
    const stack = it.cat === 'scroll' || it.cat === 'crystal' || it.cat === 'rune' || it.cat === 'shard';
    const L = stack ? 0 : (it.lvl || 0), enl = GI.enlTier(L);
    const cat = it.cat === 'scroll' ? (it.bless ? 'CRYO-STABILIZER' : 'POWER CONDUIT') : (GI.CAT_LABEL[it.cat] || it.cat.toUpperCase());
    let rows = '';
    if (it.cat === 'rune') {
      const Lv = D.RUNE_LV[it.rl - 1];
      rows = `<div class="det-stat"><em>${D.RUNES[it.rk].n.toUpperCase()}</em><span class="dbar"><i style="width:${Math.min(100, it.rl * 25)}%"></i></span><b>LV ${it.rl}</b></div>
        <div class="kv"><span>Effect</span><b>+${Lv.flat} &amp; +${Lv.pct}%</b></div>`;
    } else if (it.stats && Object.keys(it.stats).length) {
      rows = Object.keys(it.stats).map((k) => `<div class="kv"><span>${GI.statLabel[k] || k.toUpperCase()}</span><b>+${GI.stat(it, k)}%</b></div>`).join('');
    }
    if (it.cat === 'scroll') rows = `<div class="sub" style="text-align:center">${it.bless ? 'Cryo-Stabilizer Kit: a failed overclock does not lower the level.' : 'Use it in OVERCLOCK on a laser of the same rarity.'}</div>`;
    const badge = stack ? `<div class="det-badge small"><b>x${it.qty || 1}</b></div>` : L > 0 ? `<div class="det-badge"><b>+${L}</b></div>` : '';
    return `<div class="det-top"><div class="det-art" style="--tc:${col}"><div class="det-in"><div class="item-card bare" ${enl ? 'data-enl="' + enl + '"' : ''} style="--tc:${col}"><div class="ic-art">${GI.itemArt(it)}</div></div></div>${badge}</div></div>
      <div class="det-name">${esc(it.name || GI.itemName(it)).toUpperCase()}</div>
      <div class="det-serial"><span style="color:${col}">${rr.n}</span> · ${cat}${it.serial ? ' · ' + it.serial : ''}</div>
      <div class="det-stats">${rows}</div>`;
  };
  GI.on('inv.pick', (el) => {
    const it = byId(el.dataset.id);
    if (!it) return;
    const equipable = !!GI.EQ_LIMIT[it.cat];
    const buttons = [{ t: 'CLOSE' }];
    if (it.cat === 'rune' && it.rl < 4 && (it.qty || 1) >= D.RUNE_COMBINE.need) {
      const C = D.RUNE_COMBINE, have = GI.shardCount();
      const go = (n) => () => {
        const res = GI.combineRunes(it, n);
        after();
        modResult(res);
      };
      buttons.push({ t: `COMBINE ${C.need} · ${Math.round(GI.runeChance(0, it.rl))}%`, cls: 'cyan', fn: go(0) });
      for (let n = 1; n <= Math.min(C.maxShards, have); n++) buttons.push({ t: `+${n} SHARD · ${Math.round(GI.runeChance(n, it.rl))}%`, cls: 'cyan', fn: go(n) });
    }
    if (it.cat === 'shovel' && !it.basic) buttons.push({ t: 'MODS', cls: 'cyan', fn: () => { U().rn = { id: it.id, pend: null }; GI.modal.open('runes', 'MODS', runesHTML); } });
    if (equipable) {
      buttons.push(it.cat === 'shovel' && it.eq ? { t: 'EQUIP', cls: 'ghost', fn: () => GI.toast('The tool is already equipped and in use', 'err') } : { t: it.eq ? 'UNEQUIP' : 'EQUIP', cls: it.cat === 'shovel' && GI.shovelBusy() ? 'ghost' : 'primary', fn: () => { GI.equipToggle(it); after(); } });
      if (!it.basic) if (!it.eq) buttons.push({ t: 'OVERCLOCK', cls: 'cyan', fn: () => { const u = U(); u.inv.tab = 'ench'; u.ench = { mode: 'ench', target: it.id, scroll: null, crys: 0 }; after(); } });
    }
    if (!it.eq && !it.basic) buttons.push({ t: 'SELL', cls: 'danger', fn: () => {
      GI.confirm('SELL', `${esc(GI.itemName(it))} for ${GI.cur('cr', GI.sellPrice(it))}?`, () => {
        const p = GI.sellItem(it);
        if (p) GI.toast('Sold for ' + GI.fmt(p) + ' EMBERS', 'ok');
        after();
      }, 'SELL');
    } });
    if (it.cat === 'shovel') {
      GI.dialog({
        cls: 'det',
        title: esc(GI.itemName(it)).toUpperCase(),
        body: GI.shovelDetail(it) + (it.eq ? '<div class="sub" style="text-align:center">The tool is already equipped and in use</div>' : GI.shovelBusy() ? '<div class="sub" style="text-align:center">The current laser is in use (cycle, expedition or mine) – you cannot swap it now</div>' : '') + (it.basic ? '' : `<div class="kv"><span>Sell value</span><b>${GI.cur('cr', GI.sellPrice(it))}</b></div>`),
        buttons
      });
      return;
    }
    GI.dialog({
      cls: 'det',
      title: esc(GI.itemName(it)).toUpperCase(),
      body: GI.itemDetail(it) + `
        ${it.cat === 'shovel' && !it.basic && it.runes ? `<div class="ms-head dslots-h"><span>MOD SLOTS</span><b>${it.runes.filter(Boolean).length} / ${it.runes.length}</b></div><div class="mslots dslots" style="grid-template-columns:repeat(${it.runes.length === 4 ? 4 : Math.min(3, it.runes.length)},minmax(0,1fr))">${it.runes.map((r) => r
          ? `<button class="mslot filled" style="--tc:${D.RAR[r.l - 1].c}" data-act="rune.open" data-id="${it.id}"><div class="ms-art">${GI.itemArt({ cat: 'rune', rk: r.k, rl: r.l })}</div><b>${D.RUNES[r.k].n.toUpperCase()}</b><em>LEVEL ${r.l}</em></button>`
          : `<button class="mslot" data-act="rune.open" data-id="${it.id}"><span class="ms-plus">${GI.icon('plus')}</span><b>EMPTY</b></button>`).join('')}</div><div class="sub" style="text-align:center">Tap a slot to put in or take out a mod.</div>` : ''}
        ${it.cat === 'shovel' && !it.basic ? `<div class="kv"><span>Beam Calibration Lv.${it.lvl || 0}</span><b>${GI.fmt(Math.round(GI.powerUse(it)))} / ${GI.fmt(GI.powerMax(it))}</b></div>${GI.bar(GI.powerMax(it) ? GI.powerUse(it) / GI.powerMax(it) * 100 : 0, 'cyan', '')}<div class="sub">At Lvl.${(it.lvl || 0) + 1} power will be: <b>${GI.fmt(GI.powerNext(it))}</b></div>` : ''}
        ${it.cat === 'shovel' && it.eq ? '<div class="sub" style="text-align:center">The tool is already equipped and in use</div>' : it.cat === 'shovel' && GI.shovelBusy() ? '<div class="sub" style="text-align:center">The current laser is in use (cycle, expedition or mine) – you cannot swap it now</div>' : ''}
        ${it.basic ? '<div class="sub">Works for cycles and expeditions. It cannot dig in the Anomaly Mine and has no mod slots.</div>' : `<div class="kv"><span>Sell value</span><b>${GI.cur('cr', GI.sellPrice(it))}</b></div>`}
        ${it.cat === 'rune' && it.rl < 4 ? `<div class="sub">Combine ${D.RUNE_COMBINE.need} identical mods into 1 of the next level (${Math.round(GI.runeChance(0, it.rl))}% chance, fee ${GI.combineFee(it.rl)} EMBERS, on failure all ${D.RUNE_COMBINE.need} mods burn out). Up to 2 Data Fragments add +2% each; failed attempts can drop Shards (level I→II 25%, II→III 50%, III→IV 100%).</div>` : ''}`,
      buttons
    });
  });

  /* ---------- Runy na łopacie (modal): układasz sloty, na dole podgląd statystyk, CONFIRM płaci opłatę ---------- */
  const rnState = () => { const u = U(), sh = byId((u.rn || {}).id); if (!sh) return null; if (!u.rn.pend || u.rn.pend.length !== sh.runes.length) u.rn.pend = sh.runes.map((r) => (r ? { k: r.k, l: r.l } : null)); return { sh, pend: u.rn.pend }; };
  function runesHTML() {
    const st = rnState();
    if (!st) return GI.empty('Laser not found.', 'cargo');
    const { sh, pend } = st;
    const busy = sh.eq && GI.shovelBusy();
    const slots = pend.map((r, i) => r
      ? `<button class="slot filled" style="--tc:${D.RAR[r.l - 1].c}" data-act="rune.take" data-id="${i}"><div class="slot-art">${GI.itemArt({ cat: 'rune', rk: r.k, rl: r.l })}</div><span>${D.RUNES[r.k].n[0]}${r.l}</span></button>`
      : `<button class="slot" data-act="rune.take" data-id="${i}">${GI.icon('plus')}</button>`).join('');
    const kinds = [];
    for (const k of ['cr', 'pls', 'spd']) for (let l = 1; l <= 4; l++) { const n = GI.runeAvail(sh, pend, k, l); if (n > 0) kinds.push({ k, l, n }); }
    const tmp = Object.assign({}, sh, { runes: pend });
    const fee = GI.runeFee(sh, pend);
    const same = JSON.stringify(pend) === JSON.stringify(sh.runes);
    const rows = ['cr', 'pls', 'spd'].map((k) => { const a = GI.shovelStat(sh, k), b = GI.shovelStat(tmp, k); return `<div class="kv"><span>${GI.statLabel[k]}</span><b>${a}${a !== b ? ' → <span class="up">' + b + '</span>' : ''}</b></div>`; }).join('');
    const used = pend.filter(Boolean).length;
    const slotsB = pend.map((r, i) => {
      const was = sh.runes[i], chg = JSON.stringify(r || null) !== JSON.stringify(was || null);
      return r
        ? `<button class="mslot filled ${chg ? 'chg' : ''}" style="--tc:${D.RAR[r.l - 1].c}" data-act="rune.take" data-id="${i}"><div class="ms-art">${GI.itemArt({ cat: 'rune', rk: r.k, rl: r.l })}</div><b>${D.RUNES[r.k].n.toUpperCase()}</b><em>LEVEL ${r.l}</em>${chg ? '<i class="ms-tag">NEW</i>' : ''}</button>`
        : `<button class="mslot ${chg ? 'chg' : ''}" data-act="rune.take" data-id="${i}"><span class="ms-plus">${GI.icon('plus')}</span><b>EMPTY</b>${chg ? '<i class="ms-tag">REMOVED</i>' : ''}</button>`;
    }).join('');
    const rows2 = ['cr', 'pls', 'spd'].map((k) => { const a = +(+GI.shovelStat(sh, k)).toFixed(1), b = +(+GI.shovelStat(tmp, k)).toFixed(1), d = +(b - a).toFixed(1);
      return `<div class="ms-row ${d ? 'chg' : ''}"><span>${GI.statLabel[k]}</span><b>${a}</b><i>${d ? '→' : ''}</i><b class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d ? b : ''}</b><em class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d ? (d > 0 ? '+' : '') + d : ''}</em></div>`; }).join('');
    return `<div class="card craft-card"><h3>MOD SLOTS · ${esc(GI.itemName(sh))} <span class="chip amber">${used} / ${pend.length}</span></h3>
        <div class="mslots" style="grid-template-columns:repeat(${pend.length === 4 ? 4 : Math.min(3, pend.length)},minmax(0,1fr))">${slotsB}</div>
        <div class="sub">${busy ? '<b class="warn">The laser is in use (cycle, expedition or mine) – mods are locked.</b>' : 'Tap a mod below to put it into a free slot, tap a slot to empty it. Nothing changes until you CONFIRM.'}</div></div>
      <div class="ms-head"><span>AVAILABLE MODS</span><b>${kinds.reduce((a, x) => a + x.n, 0)}</b></div>
      ${kinds.length ? `<div class="item-grid">${kinds.map((x) => GI.itemCard(Object.assign(GI.genRune(x.k, x.l), { qty: x.n, id: 'r_' + x.k + x.l }), { act: 'rune.put' })).join('')}</div>` : `<div class="card ms-empty">${GI.empty('No free mods. Buy level I–II in OUTFITTING, find them on expeditions or combine them in the Mod Synthesis Bench.', 'cargo')}${GI.btn('OPEN OUTFITTING', 'home.outfit', { cls: 'sm block' })}</div>`}
      <div class="card preview-card"><h3>LASER STATS</h3><div class="ms-stats">${rows2}</div></div>
      <div class="ms-actions"><div class="btn-row">${GI.btn('CONFIRM ' + GI.cur('cr', fee), 'rune.ok', { cls: 'primary', off: busy || same || !GI.canPay('cr', fee) })}${GI.btn('RESET', 'rune.reset', { cls: 'ghost', off: same })}</div></div>`;
  }
  GI.on('rune.put', (el) => {
    const st = rnState();
    if (!st) return;
    const m = /^r_(cr|pls|spd)(\d)$/.exec(el.dataset.id);
    if (!m) return;
    const slot = st.pend.findIndex((x) => !x);
    if (slot < 0) { GI.toast('No free mod slot', 'err'); return; }
    if (GI.runeAvail(st.sh, st.pend, m[1], +m[2]) < 1) return;
    st.pend[slot] = { k: m[1], l: +m[2] };
    GI.tg.haptic('select'); GI.modal.refresh();
  });
  GI.on('rune.open', (el) => { const it = byId(el.dataset.id); if (!it) return; document.getElementById('dialog-root').innerHTML = ''; U().rn = { id: it.id, pend: null }; GI.modal.open('runes', 'MODS', runesHTML); });
  GI.on('rune.take', (el) => { const st = rnState(); if (!st) return; st.pend[+el.dataset.id] = null; GI.modal.refresh(); });
  GI.on('rune.reset', () => { const u = U(); if (u.rn) u.rn.pend = null; GI.modal.refresh(); });
  GI.on('rune.ok', () => {
    const st = rnState();
    if (!st) return;
    if (GI.applyRunes(st.sh, st.pend)) { U().rn.pend = null; GI.save(); GI.modal.refresh(); I.render(); GI.refreshTop(); GI.toast('Mods updated', 'ok'); }
  });

  /* =======================================================
     Pomocnicze: gniazda + wybór przedmiotu (modal "picker")
     ======================================================= */
  function slotBtn(it, act, id, cls) {
    return it
      ? `<button class="slot filled ${cls || ''}" style="--tc:${GI.itemCol(it)}" data-act="${act}" data-id="${id}">
          <div class="slot-art">${GI.itemArt(it)}</div><span>${esc(it.name)}</span></button>`
      : `<button class="slot ${cls || ''}" data-act="${act}" data-id="${id}">${GI.icon('plus')}</button>`;
  }
  let pickCtx = null;
  function pickList() {
    const S = GI.S, u = U(), ctx2 = pickCtx;
    switch (pickCtx) {
      case 'target': return S.items.filter((i) => GI.modOk(i) && !i.eq && (i.lvl || 0) < D.MAX_LVL);
      case 'scroll': { const t = byId(u.ench.target); return S.items.filter((i) => i.cat === 'scroll' && (!t || i.rar === t.rar)); }
      case 'fuseA': case 'fuseB': {
        const o = byId(ctx2 === 'fuseA' ? u.craft.fb : u.craft.fa);
        return S.items.filter((i) => GI.fuseOk(i) && (!o || (i.cat === o.cat && i.rar === o.rar && i.id !== o.id)));
      }
      case 'split': return S.items.filter((i) => GI.modOk(i) && !i.eq);
      case 'mstack': return S.items.filter((i) => i.cat === 'rune' && i.rl < 4);
      case 'mstack2': { const t = byId(u.craft.mstack); return t && (t.qty || 1) > (u.craft.mn || 0) ? [t] : []; }   // kolejne pola: ten sam mod
      default: return [];
    }
  }
  function openPicker(ctx, title) {
    pickCtx = ctx;
    GI.modal.open('picker', title, () => {
      const list = pickList().sort((a, b) => GI.rarIdx(b.rar) - GI.rarIdx(a.rar));
      if (!list.length) return ctx === 'mstack' ? GI.empty('You have no mods below level IV.', 'cargo') : GI.empty('No suitable lasers. Buy them in OUTFITTING.', 'cargo');
      return `<div class="item-grid">${list.map((it) => {
        const ids = U().craft.slots;
        const extra = ctx === 'craft' && it.qty ? `<div class="muted" style="text-align:center;font-size:10px">available: ${left(it, ids)}</div>`
          : ctx === 'mstack2' ? `<div class="muted" style="text-align:center;font-size:10px">available: ${(it.qty || 1) - (U().craft.mn || 0)} · in slots: ${U().craft.mn || 0}</div>` : '';
        return GI.itemCard(it, { act: 'pick.sel', extra });
      }).join('')}</div>`;
    });
  }
  GI.on('pick.sel', (el) => {
    const u = U(), id = el.dataset.id;
    if (pickCtx === 'target') { u.ench.target = id; u.ench.scroll = null; u.ench.crys = 0; }
    else if (pickCtx === 'scroll') u.ench.scroll = id;
    else if (pickCtx === 'fuseA') u.craft.fa = id;
    else if (pickCtx === 'fuseB') u.craft.fb = id;
    else if (pickCtx === 'split') u.ench.split = id;
    else if (pickCtx === 'mstack') { u.craft.mstack = id; u.craft.mn = 1; u.craft.msh = 0; }
    else if (pickCtx === 'mstack2') u.craft.mn = (u.craft.mn || 0) + 1;
    GI.modal.close();
    GI.tg.haptic('select');
    after();
  });

  /* =======================================================
     CRAFT
     ======================================================= */
  function fuseHTML() {
    const c = U().craft;
    if (c.fa && !byId(c.fa)) c.fa = null;
    if (c.fb && !byId(c.fb)) c.fb = null;
    const a = c.fa ? byId(c.fa) : null, b = c.fb ? byId(c.fb) : null, pv = GI.fusePreview(a, b);
    return `<div class="card craft-card bench-card"><div class="bench-head">${GI.icon('anvil')}<b>CORE FUSION BENCH</b></div><details class="bench-help"><summary>HOW IT WORKS</summary><div class="sub">Fuse two lasers of the same rarity into one new laser: usually the same tier, sometimes higher, sometimes lower (take all mods out first). Each module has 3 craft charges (Craft 0/3); both parents stay with one charge less and need <b>48 h</b> before they can be synthesized again or sold. Equipped lasers and lasers with mods cannot be synthesized.</div></details><div class="bench scene" ${benchSt('fuse')}>${slotBtn(a, 'fuse.slot', 'a')}<i class="bench-op">+</i>${slotBtn(b, 'fuse.slot', 'b')}<i class="bench-op">→</i><div class="slot result ${pv && !pv.bad ? 'ready' : ''}">?</div></div></div>
      <div class="card preview-card"><h3>CORE FUSION PREVIEW</h3>
        ${pv ? (pv.bad ? `<div class="sub warn">${pv.bad}</div>` : `<div class="kv"><span>${pv.rar.n} (higher tier)</span><b style="color:${pv.rar.c}">${pv.up}%</b></div>
          <div class="kv"><span>${a.rar.n || GI.rar(GI.rarIdx(a.rar)).n} (same)</span><b>${100 - pv.up - pv.down}%</b></div>
          ${pv.down ? `<div class="kv"><span>${GI.rar(GI.rarIdx(a.rar) - 1).n} (downgrade)</span><b class="warn">${pv.down}%</b></div>` : ''}
          <div class="kv"><span>Fee (rises with used charges)</span>${GI.cur('cr', pv.cost)}</div>
          <div class="kv"><span>Engineer EXP</span><b>+${pv.exp} EXP</b></div>
          <div class="sub">Both parents stay with one craft charge less and rest for 48 h. The result is a new laser (3 charges, no rest) whose tier is rolled from the chances above.</div>`) : '<div class="sub">Choose two modules.</div>'}
        <div class="btn-row">${GI.btn('CORE FUSION', 'fuse.do', { cls: 'primary', icon: 'anvil', off: !pv || !!pv.bad || !GI.canPay('cr', pv.cost) })}</div></div>`;
  }
  GI.on('fuse.slot', (el) => {
    const c = U().craft, k = el.dataset.id === 'a' ? 'fa' : 'fb';
    if (c[k]) { c[k] = null; I.render(); } else openPicker(k === 'fa' ? 'fuseA' : 'fuseB', 'CHOOSE MODULE');
  });
  GI.on('fuse.do', () => {
    const c = U().craft, a = c.fa ? byId(c.fa) : null, b = c.fb ? byId(c.fb) : null;
    const sq = (n) => '■'.repeat(Math.max(0, 3 - (n || 0))) + '□'.repeat(Math.min(3, n || 0));   // ■ = ładunki pozostałe
    const r = GI.doFuse(a, b);
    if (!r) return;
    const pa = a ? sq(a.cc) : '', pb = b ? sq(b.cc) : '';
    c.fa = null; c.fb = null;
    after();
    {
      const rn = GI.rar(GI.rarIdx(r.item.rar)).n;
      GI.dialog({ title: (r.item.name.split(' ')[0] + ' PREFORM').toUpperCase(), body: `<div class="loot-reveal" style="text-align:center;font-size:42px">${GI.icon('anvil')}</div>
        <p class="dlg-text">Congratulations! The preform was successfully crafted.</p>
        <div class="kv"><span>Parent 1</span><b>${pa}</b></div><div class="kv"><span>Parent 2</span><b>${pb}</b></div>`,
        buttons: [{ t: 'OPEN', cls: 'primary', fn: () => GI.dialog({ title: esc(GI.itemName(r.item)).toUpperCase(), body: `<div class="loot-reveal">${GI.itemCard(r.item)}</div><div class="sub" style="text-align:center">${rn}</div>`, buttons: [{ t: 'GREAT', cls: 'primary' }] }) }, { t: 'CLOSE' }] });
    }
  });
  function modFuseHTML() {
    const c = U().craft, C = D.RUNE_COMBINE;
    const stacks = GI.S.items.filter((i) => i.cat === 'rune' && i.rl < 4);
    let sel = stacks.find((i) => i.id === c.mstack) || null;
    if (!sel) { c.mstack = null; c.mn = 0; }
    c.mn = sel ? Math.max(0, Math.min(c.mn || 0, C.need, sel.qty || 1)) : 0;   // ile pól jest zajętych (wkładane po jednym)
    if (!c.mn) { c.mstack = null; sel = null; }
    const mn = c.mn, full = !!sel && mn >= C.need;
    const have = GI.shardCount(), sh = Math.min(c.msh || 0, C.maxShards, have);
    c.msh = sh;
    const modSlot = (i) => sel && i < mn ? `<button class="slot filled" style="--tc:${GI.itemCol(sel)}" data-act="mfuse.slot" data-id="${i}"><div class="slot-art">${GI.itemArt(sel)}</div><span>${GI.esc(sel.name.replace(/ Mod [IV]+$/, ''))} ${['I', 'II', 'III', 'IV'][sel.rl - 1]}</span></button>` : `<button class="slot" data-act="mfuse.slot" data-id="${i}">${GI.icon('plus')}</button>`;
    const shSlot = (i) => `<button class="slot shard ${i < sh ? 'filled on' : ''}" data-act="mfuse.shslot" data-id="${i}">${i < sh ? `<div class="slot-art">${GI.itemArt({ cat: 'shard' })}</div>` : GI.icon('plus')}</button>`;
    const res = full ? `<div class="slot result ready"><div class="slot-art">${GI.itemArt({ cat: 'rune', rk: sel.rk, rl: sel.rl + 1 })}</div></div>` : '<div class="slot result">?</div>';
    return `<div class="card craft-card bench-card"><div class="bench-head">${GI.icon('anvil')}<b>MOD SYNTHESIS BENCH</b></div>
        <details class="bench-help"><summary>HOW IT WORKS</summary><div class="sub">Combine <b>${C.need} identical mods</b> (same type and level) into one of the next level. Chance depends on the level (50% / 40% / 30%); on failure all ${C.need} mods burn out and you may get Data Fragments. Each Data Fragment adds +${C.shardPct}% (max ${C.maxShards} per attempt). Tier IV Mods do not drop in Salvage Ops — they can only be created here via Synthesis.</div></details>
        <div class="bench col scene" ${benchSt('fuse')}>
          <div class="bench-row">${[0, 1, 2, 3].map(modSlot).join('')}</div>
          <div class="bench-row">${shSlot(0)}${shSlot(1)}<i class="bench-op">→</i>${res}</div>
        </div>
        <div class="btn-row">${GI.btn('AUTO-FILL 4', 'mfuse.auto', { cls: 'cyan', icon: 'plus', off: !GI.S.items.some((i) => i.cat === 'rune' && i.rl < 4 && (i.qty || 1) >= C.need) })}</div>
        <div class="kv"><span>Data Fragments (have ${have}) · +${C.shardPct}% each</span><b>${sh} / ${C.maxShards}</b></div>
        <div class="sub">Tap a slot to add one mod (the first tap lets you choose the type); tap a filled slot to take one out. Tap a fragment slot to add or remove a fragment.</div>
        </div>
      <div class="card preview-card"><h3>SYNTHESIS PREVIEW</h3>
        ${sel && !full ? `<div class="sub warn">Add ${C.need - mn} more identical mod${C.need - mn > 1 ? 's' : ''} (${mn} / ${C.need}).</div>` : ''}
        ${sel ? `<div class="kv"><span>Result</span><b>${GI.esc(sel.name.replace(/ Mod [IV]+$/, ''))} Mod ${['I', 'II', 'III', 'IV'][sel.rl]}</b></div>
        <div class="kv"><span>Success chance</span><b style="color:#86efac">${Math.round(GI.runeChance(sh, sel.rl))}%</b></div>
        <div class="kv"><span>Fee</span><b>${GI.cur('cr', GI.combineFee(sel.rl))}</b></div>
        <div class="kv"><span>Engineer EXP</span><b>+${D.EXP_RUNE[Math.min(sel.rl, 3) - 1]} EXP</b></div>
        <div class="kv"><span>On failure</span><b class="warn">all ${C.need} mods burn out</b></div>` : '<div class="sub">Pick a stack of at least ' + C.need + ' identical mods.</div>'}
        <div class="btn-row">${GI.btn('SYNTHESIZE MOD', 'mfuse.do', { cls: 'primary', icon: 'anvil', off: !full })}</div></div>`;
  }
  function craftHTML() {
    const c = U().craft;
    return GI.subtabs([{ id: 'laser', n: 'CORE FUSION' }, { id: 'mod', n: 'MOD SYNTHESIS' }], c.kind || 'laser', 'craft.kind') + (c.kind === 'mod' ? modFuseHTML() : fuseHTML());
  }
  GI.on('craft.kind', (el) => { U().craft.kind = el.dataset.id; I.render(); });
  GI.on('mfuse.slot', (el) => {
    const c = U().craft, C = D.RUNE_COMBINE, i = +el.dataset.id, it = byId(c.mstack);
    if (it && i < (c.mn || 0)) { c.mn = (c.mn || 1) - 1; if (!c.mn) { c.mstack = null; c.msh = 0; } I.render(); return; }   // zdejmij jeden
    if (!it) { openPicker('mstack', 'CHOOSE MOD'); return; }
    if ((c.mn || 0) >= Math.min(C.need, it.qty || 1)) { GI.toast('You have no more of this mod', 'err'); return; }
    openPicker('mstack2', 'CHOOSE MOD');   // każde kolejne pole też pyta o wybór (jak w Labradorze)
  });
  GI.on('mfuse.auto', () => {   // AUTO-FILL 4: wypełnia wszystkie 4 gniazda, jeśli gracz ma min. 4 identyczne mody (ten sam typ i poziom)
    const c = U().craft, C = D.RUNE_COMBINE;
    const ok = (i) => i.cat === 'rune' && i.rl < 4 && (i.qty || 1) >= C.need;
    const cur = byId(c.mstack), pick = cur && ok(cur) ? cur : GI.S.items.filter(ok).sort((a, b) => a.rl - b.rl)[0];
    if (!pick) { GI.toast('You need ' + C.need + ' identical mods (same type and level)', 'err'); return; }
    c.mstack = pick.id; c.mn = C.need; c.msh = Math.min(c.msh || 0, C.maxShards, GI.shardCount());
    GI.tg.haptic('select'); I.render();
  });
  GI.on('mfuse.pick', (el) => { U().craft.mstack = el.dataset.id; I.render(); });
  GI.on('mfuse.shslot', (el) => { const c = U().craft, i = +el.dataset.id, have = GI.shardCount(); const cur = Math.min(c.msh || 0, D.RUNE_COMBINE.maxShards, have); c.msh = i < cur ? i : Math.min(i + 1, have, D.RUNE_COMBINE.maxShards); I.render(); });
  GI.on('mfuse.sh', (el) => { const c = U().craft; c.msh = Math.max(0, (c.msh || 0) + (+el.dataset.id)); I.render(); });
  GI.on('mfuse.do', () => {
    const c = U().craft, C = D.RUNE_COMBINE, it = byId(c.mstack);
    const res = GI.combineRunes(it, c.msh || 0);
    c.msh = 0; c.mn = 0; c.mstack = null;
    after();
    modResult(res);
  });

  /* =======================================================
     ENCHANT / SPLIT
     ======================================================= */
  function enchHTML() {
    const e = U().ench;
    if (e.target && !byId(e.target)) { e.target = null; e.scroll = null; }
    if (e.scroll && !byId(e.scroll)) e.scroll = null;
    if (e.split && !byId(e.split)) e.split = null;
    const head = `<div class="out-top">${sw('ench.mode', e.mode, [['ench', 'OVERCLOCK'], ['split', 'DECONSTRUCT']])}</div>`;
    if (e.mode === 'split') {
      const t = e.split ? byId(e.split) : null;
      return head + `<div class="card craft-card bench-card"><div class="bench-head">${GI.icon('flask')}<b>DECONSTRUCT BENCH</b></div><details class="bench-help"><summary>HOW IT WORKS</summary><div class="sub">Deconstruct a laser to destroy it and get <b>6 Power Conduits</b> of its rarity (each has a 1% chance of a higher quality; the Generous Split skill raises it). The laser must have no mods installed. Costs EMBERS.</div></details><div class="bench scene" ${benchSt('split')}>${slotBtn(t, 'split.slot', 's', 'big')}<i class="bench-op">→</i><div class="slot result ${t ? 'ready' : ''}"><span class="res-n">6×</span><span class="res-l">CONDUITS</span></div></div></div>
        <div class="card preview-card"><h3>DECONSTRUCT PREVIEW</h3>
        ${t ? `<div class="kv"><span>You get</span><b style="color:${GI.itemCol(t)}">6 × ${GI.rar(GI.rarIdx(t.rar)).n} Power Conduit</b></div><div class="kv"><span>Fee</span><b>${GI.fmtCr(D.SPLIT_FEE[Math.min(3, (t.tier || 1) - 1)])} EMBERS</b></div><div class="sub warn">The laser will be destroyed.</div>` : '<div class="sub">Choose an unequipped module.</div>'}
        <div class="btn-row">${GI.btn('DECONSTRUCT', 'split.do', { cls: 'primary', icon: 'flask', off: !t })}</div></div>`;
    }
    const t = e.target ? byId(e.target) : null, sc = e.scroll ? byId(e.scroll) : null;
    const crysHave = GI.S.items.filter((x) => x.cat === 'crystal').reduce((a, x) => a + (x.qty || 1), 0);
    e.crys = GI.clamp(e.crys || 0, 0, Math.min(2, crysHave));
    const pv = t ? GI.enchantPreview(t, sc, e.crys) : null;
    const statRows = t ? `<div class="kv"><span>Max power</span><b>${GI.fmt(GI.powerMax(t))} → <span class="up">${GI.fmt(GI.powerNext(t))}</span></b></div>` : '';
    return head + `<div class="card craft-card bench-card"><div class="bench-head">${GI.icon('flask')}<b>OVERCLOCK BENCH</b></div><details class="bench-help"><summary>HOW IT WORKS</summary><div class="sub">Overclocking does not change Scanner Array, Sensor Sensitivity or Reactor Capacity: it raises the laser's <b>power</b> (extra CORIUM in the mine). Overclock an unequipped laser (not in use) with a Power Conduit of the <b>same rarity</b> (+1 per success, up to +${D.MAX_LVL}). On failure a Power Conduit resets the module to +0; a Cryo-Stabilizer Kit keeps the level. A failure with a Power Conduit always gives Guardian Shards (more for better lasers): each adds +2% success (max 2 per attempt).</div></details><div class="bench scene" ${benchSt('ench')}>${slotBtn(t, 'ench.target', 't', 'big')}<i class="bench-op">+</i>${slotBtn(sc, 'ench.scroll', 'sc')}<i class="bench-op">→</i><div class="slot result ${t && sc ? 'ready' : ''}">${t ? '<span class="res-n">+' + ((t.lvl || 0) + 1) + '</span>' : '?'}</div></div>
        <div class="kv"><span>Guardian Shards (have ${crysHave})</span><span class="stepper">${GI.btn('−', 'ench.crys', { cls: 'sm ghost', data: { id: '-1' } })}<b> ${e.crys} </b>${GI.btn('+', 'ench.crys', { cls: 'sm ghost', data: { id: '1' } })}</span></div></div>
      <div class="card preview-card"><h3>OVERCLOCK PREVIEW</h3>
        ${t ? `<div class="kv"><span>Level</span><b>+${t.lvl || 0} → ${pv && pv.maxed ? 'MAX' : '+' + ((t.lvl || 0) + 1)}</b></div>${statRows}
          <div class="kv"><span>Success chance</span><b>${Math.round(pv.chance)}%</b></div>${GI.bar(pv.chance, pv.chance >= 50 ? 'good' : pv.chance >= 25 ? '' : 'bad')}
          <div class="kv"><span>Fee</span>${GI.cur('cr', pv.cost)}</div>
          ${pv.bad ? `<div class="sub warn">${pv.bad}</div>` : ''}
          ${sc && !sc.bless && (t.lvl || 0) > 0 ? '<div class="sub warn">A failure will reset this module to +0.</div>' : ''}`
          : '<div class="sub">Choose an unequipped laser and a kit of the same rarity.</div>'}
        <div class="btn-row">${GI.btn('OVERCLOCK', 'ench.do', { cls: 'primary', icon: 'flask', off: !t || !pv || pv.maxed || !!pv.bad || !GI.canPay('cr', pv.cost) })}</div></div>`;
  }
  GI.on('ench.mode', (el) => { U().ench.mode = el.dataset.id; I.render(); });
  GI.on('ench.target', () => {
    const e = U().ench;
    if (e.target) { e.target = null; e.scroll = null; I.render(); } else openPicker('target', 'CHOOSE MODULE');
  });
  GI.on('ench.scroll', () => {
    const e = U().ench;
    if (e.scroll) { e.scroll = null; I.render(); }
    else if (!e.target) GI.toast('Choose a module first', 'err');
    else openPicker('scroll', 'CHOOSE KIT');
  });
  GI.on('ench.crys', (el) => { const e = U().ench; e.crys = (e.crys || 0) + +el.dataset.id; I.render(); });
  GI.on('split.slot', () => { const e = U().ench; if (e.split) { e.split = null; I.render(); } else openPicker('split', 'CHOOSE MODULE'); });
  GI.on('split.do', () => {
    const e = U().ench, it = e.split ? byId(e.split) : null;
    GI.confirm('DECONSTRUCT LASER', `${esc(GI.itemName(it || { name: '' }))} will be destroyed for 6 Power Conduits.`, () => {
      const r = GI.doSplit(it);
      if (!r) return;
      e.split = null;
      after();
      GI.rewardScreen({ title: 'DECONSTRUCTION DONE', confetti: true, btn: 'COLLECT', art: `<img class="cap-img" src="${GI.IMG.rw_kits}" alt="" draggable="false">`,
        items: [{ icon: `<img src="${GI.IMG.item_kit}" alt="">`, txt: 'x' + r.n }], sub: `${r.rar.toUpperCase()} Power Conduits${r.special ? ' · <b>' + r.special + '</b> better: higher quality or Cryo-Stabilizer' : ''}` });
    }, 'DECONSTRUCT');
  });
  GI.on('ench.do', () => {
    const e = U().ench, t = e.target ? byId(e.target) : null, sc = e.scroll ? byId(e.scroll) : null;
    if (!t) return;
    const before = t.lvl || 0, crys = e.crys || 0;
    const r = GI.doEnchant(t, sc, crys);
    if (!r) return;
    if (!byId(e.scroll)) e.scroll = null;
    e.crys = 0;
    after();
    const btns = [];
    if (!t.eq) btns.push({ t: 'EQUIP', cls: 'primary', fn: () => { GI.equipToggle(t); after(); } });
    btns.push({ t: 'OVERCLOCK', cls: 'cyan', fn: () => { U().inv.tab = 'ench'; U().ench.target = t.id; I.render(); } });
    btns.push({ t: 'CLOSE' });
    const badge = (up) => `<div class="er-art ${up ? 'win' : 'lose'}"><span class="er-badge ${up ? 'up' : 'down'}">+${t.lvl || 0} ${up ? '↑' : (r.reset ? '↓' : '')}</span>${GI.itemCard(t)}</div>`;
    const sharp = `<div class="er-name">BEAM CALIBRATION LVL.${t.lvl || 0} · ${GI.fmt(Math.round(GI.powerUse(t)))} / ${GI.fmt(GI.powerMax(t))}</div>${GI.bar(GI.powerMax(t) ? GI.powerUse(t) / GI.powerMax(t) * 100 : 0, 'cyan', '')}<div class="sub" style="text-align:center">${(t.lvl || 0) === 0 && t.pw ? 'Stored power: ' + GI.fmt(Math.round(t.pw)) + ' · ' : ''}At Lvl.${(t.lvl || 0) + 1} power will be: <b>${GI.fmt(GI.powerNext(t))}</b></div>`;
    const foc = `Calibration ${GI.fmt(Math.round(GI.powerUse(t)))} / ${GI.fmt(GI.powerMax(t))}`;
    const artImg = (k) => `<img class="cap-img" src="${GI.IMG[k]}" alt="" draggable="false">`;
    if (r.ok) GI.rewardScreen({ title: 'OVERCLOCK SUCCESSFUL!', confetti: true, btn: 'OK', art: artImg('rw_ok'),
      big: `<div class="rw-amt">+${before} → +${t.lvl}</div>`, sub: `${esc(GI.itemName(t))} overclocked · ${foc}` });
    else GI.rewardScreen({ title: 'OVERCLOCK FAILED!', fx: 'smoke', btn: 'OK', art: artImg('rw_fail'),
      big: `<div class="rw-amt">${r.reset ? '+' + before + ' → +0' : 'Level kept'}</div>`,
      sub: `${r.reset ? 'The level was reset, stored power is kept.' : 'The laser keeps its level.'}`,
      items: r.drop ? [{ icon: `<img src="${GI.IMG.item_shard}" alt="">`, txt: 'x' + r.drop }] : [] });
  });

  /* ---------- Render ---------- */
  GI.on('inv.tab', (el) => { U().inv.tab = el.dataset.id; I.render(); });
  I.render = function () {
    const u = U(), root = document.getElementById('view-inventory');
    const scroll = root.scrollTop;
    const body = u.inv.tab === 'craft' ? craftHTML() : u.inv.tab === 'ench' ? enchHTML() : invHTML();
    root.innerHTML = `<div class="tab-wrap">${GI.subtabs(TABS, u.inv.tab, 'inv.tab')}<div class="tab-body">${body}</div></div>`;
    root.scrollTop = scroll;
  };
})();
