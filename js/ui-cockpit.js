/* =========================================================
   ui-cockpit.js – ekran HOME: statek + cykl, wskaźnik sektorów
   Modale boczne (Outfitting, Anomaly Mine, Capsules, Beacon, Missions)
   dopisują się do GI.cockpit w tym samym pliku poniżej.
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const D = GI.D;
  const C = (GI.cockpit = GI.cockpit || {});
  C.boltSnake = () => {
    let h = '';
    for (let k = 0; k < 14; k++) h += `<path d="M127,0 L57,0 L4,104 L0,106 L0,115 L37,117 L32,137 L14,184 L15,191 L24,191 L127,81 L135,75 L135,68 L93,66 L93,61 L128,7Z" pathLength="100" style="--k:${k};stroke:hsl(${40 - k * 1.5} 100% ${96 - k * 4.5}%)"/>`;
    return `<svg class="bz-snake" viewBox="0 0 136 192" aria-hidden="true">${h}</svg>`;
  };
  C.boltArt = (off) => GI.IMG.cyc_bolt ? `<img src="${(off && GI.IMG.cyc_bolt_off) || GI.IMG.cyc_bolt}" alt="" draggable="false">`
    : '<svg viewBox="0 0 100 100"><defs><linearGradient id="bzg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe29a"/><stop offset="1" stop-color="#ff8c1a"/></linearGradient></defs><path d="M60 3 L20 56 H45 L33 97 L82 38 H55 Z" fill="url(#bzg)" stroke="#3a2208" stroke-width="4" stroke-linejoin="round"/></svg>';

  const $ = (id) => document.getElementById(id);
  const setTxt = (id, v) => { const e = $(id); if (e && e.textContent !== v) e.textContent = v; };
  C.$ = $; C.setTxt = setTxt;

  /* ---------- Render szkieletu HOME ---------- */
  C.render = function () {
    const S = GI.S;
    const ship = GI.equippedShip();
    const skin = D.SKINS.find((s) => s.id === S.cur.skin) || D.SKINS[0];
    $('view-home').innerHTML = `<div class="cockpit">
      <div class="cockpit-main">
        <div class="gauge">
          <div class="g-sec next" id="g-next"></div>
          <div class="g-track"><i id="g-fill"></i></div>
          <div class="g-pct" id="g-pct">0%</div>
          <div class="g-sec"><b id="g-cur"></b></div>
          <div class="g-stat" id="g-dist"></div>
          <div class="g-stat cyan" id="g-spd"></div>
          <div class="g-stat" id="g-crs"></div>
        </div>
        <div class="stage" id="stage">
          <div class="starfield"><div class="star-layer l1"></div><div class="star-layer l2"></div><div class="star-layer l3"></div></div>
          <div class="cyc-panel" id="cyc-panel" style="--lava:url(${GI.IMG.cyc_lava});--frame:url(${GI.IMG.cyc_frame})">
            <div id="cyc-idle"><div class="cyc-msg" id="cyc-idle-msg">COMMANDER, WE ARE READY TO LAUNCH!</div><button class="cyc-btn" data-act="cycle.main">START</button></div>
            <div id="cyc-run" hidden><div class="cyc-msg">MINING IN PROGRESS, COMMANDER!</div><div class="cyc-row"><button class="cyc-bolt" data-act="cycle.end" aria-label="End the cycle"><span class="bz"><span class="bz-base">${C.boltArt(true)}</span><span class="bz-fill">${C.boltArt()}</span>${C.boltSnake()}</span><small id="cyc-bolt-t">END</small></button><div class="cyc-pill" id="cyc-time">--</div></div></div>
            <div id="cyc-ready" hidden><div class="cyc-msg">WELL DONE, COMMANDER!</div><div class="cyc-rew" id="cyc-rew"></div><div class="cyc-sub">(YOUR INCOME)</div><button class="cyc-btn" data-act="cycle.main">COLLECT</button></div>
            <div id="cyc-busy" hidden><div class="cyc-msg" id="cyc-busy-msg"></div><button class="cyc-btn" id="cyc-busy-claim" data-act="exp.claim" hidden>CLAIM</button></div>
          </div>
          ${ship ? `<div class="ship-name" style="--rc:${GI.itemCol(ship)}"><b>${GI.esc(GI.itemName(ship))}</b><span>${GI.rar(GI.rarIdx(ship.rar)).n || ship.rar}</span></div>` : '<div class="ship-name"><b>SCOUT SKIFF</b><span>STANDARD ISSUE</span></div>'}
          <div class="ship-wrap">${GI.shipSVG({ tier: ship ? ship.tier : 1, skin })}
            <div class="mine-fx" aria-hidden="true"><i class="fx-burst" style="background-image:url(${GI.IMG.fx_burst})"></i><img class="fx-rock" src="${GI.IMG.fx_rock}" alt=""><i class="fx-beam"></i><i class="fx-spark s1"></i><i class="fx-spark s2"></i><i class="fx-spark s3"></i></div>
            <div class="ship-zzz" aria-hidden="true"><i>z</i><i>z</i><i>Z</i></div></div>
          <div class="away-sign" id="away-sign" style="background-image:url(${GI.IMG.fx_sign});aspect-ratio:480/441"><b id="away-t">ON EXPEDITION</b><em id="away-s">COMING BACK SOON</em><span>— YOUR SHIP</span></div>
          <div class="odo" id="odo"><b id="odo-v">0.000</b><i>M</i><span id="odo-r">0.00 m/h</span></div>
          <div class="stage-stats"><span>CYCLES <b id="st-clk">0</b></span><span>AUTO <b id="st-auto">0</b></span></div>
        </div>
        <div class="rail">${[
          ['outfit', 'OUTFIT', 'home.outfit'], ['mine', 'ANOMALY', 'home.mine'], ['capsule', 'CANISTERS', 'home.caps'],
          ['exped', 'EXPEDITION', 'home.exped'], ['beacon', 'DAILY', 'home.beacon'], ['missions', 'MISSIONS', 'home.missions']
        ].map((r) => `<button class="rail-btn" id="rb-${r[0]}" data-act="${r[2]}" aria-label="${r[1]}">${GI.uiIcon(r[0])}<em>${r[1]}</em>${r[0] === 'mine' ? '<b class="rail-hp" id="rb-mine-hp" hidden></b>' : ''}</button>`).join('')}</div>
      </div></div>`;
    C.update();
  };
  /* Logika kopalni: js/core-mine.js */
  const { MINE_SEC, mineSecNow, MINE_CD, MINE_REBUILD, MINE_LOCK, MINE_INVUL_COST, MINE_ENTER_BY_TIER, mineFee, mineToday,
    MINE_ACT_SEC, MINE_HEAL, MINE_CORIUM_PER_DIG, MINE_RECOVER, MINE_VARIANTS, mineMode, mineDay, mineVar, canStart, canQueue, startAction, completeAction } = GI.mineCore;

  const esc = (s) => GI.esc(s);
  const dayAgo = (n) => GI.dayKey(Date.now() - n * 86400000);

  /* Odświeżenie po akcji w modalu (bez przebudowy całego HOME, żeby nie restartować animacji) */
  C.ref = function () {
    GI.refreshTop();
    C.update();
    GI.modal.refresh();
    GI.save();
  };

  /* Nagrody (misje, beacon): { cr, corium, caps } -> tekst */
  C.giveReward = function (rew, note) {
    const S = GI.S, out = [];
    if (rew.cr) { GI.add('cr', rew.cr, note); out.push('+' + GI.fmt(rew.cr) + ' CR'); }
    if (rew.scrap) { GI.add('scrap', rew.scrap, note); out.push('+' + GI.fmt(rew.scrap) + ' SCRAP'); }
    if (rew.corium) { GI.add('corium', rew.corium, note); out.push('+' + rew.corium + ' CORIUM'); }
    if (rew.mp) { S.mp = (S.mp || 0) + rew.mp; S.stats.mpEarned = (S.stats.mpEarned || 0) + rew.mp; out.push('+' + GI.fmt(rew.mp) + ' MERITS'); }
    if (rew.caps) {
      S.caps[rew.caps] = (S.caps[rew.caps] || 0) + 1;
      const cd = D.CAPS.find((c) => c.id === rew.caps);
      out.push('+1 ' + (cd ? cd.n : 'CANISTER'));
    }
    return out.join(' · ');
  };

  /* ---------- Dostępność akcji (kropki na prawym pasku) ---------- */
  C.beaconReady = () => GI.dayKey(GI.S.beacon.last) !== GI.dayKey() || !GI.S.beacon.last;
  C.missionsReady = function () {
    GI.missionRoll();
    const m = GI.S.missions;
    return D.MISSIONS.some((x) => (m.prog[x.id] || 0) >= x.goal && !m.claimed[x.id]) || C.questsReady();
  };
  /* ---------- Cykliczne odświeżanie liczników HOME ---------- */
  const hms = (sec) => { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 3600) + 'h ' + String(Math.floor((sec % 3600) / 60)).padStart(2, '0') + 'm ' + String(sec % 60).padStart(2, '0') + 's'; };
  C.update = function () {
    const S = GI.S;
    if (!$('cyc-panel')) return;
    const now = Date.now(), Y = GI.cycle, c = S.cycle;
    Y.accrue(now);
    const st = Y.state(), blk = Y.blocker();
    const show = (id, on) => { const e = $(id); if (e && e.hidden === on) e.hidden = !on; };
    show('cyc-idle', st === 'idle' && !blk);
    show('cyc-run', st === 'run');
    show('cyc-ready', st === 'ready');
    show('cyc-busy', st === 'idle' && !!blk);
    {
      const stg = $('stage'), away = blk === 'mine' || blk === 'exped';
      const ps = away ? 'away' : st === 'ready' ? 'ready' : st === 'run' ? 'run' : 'idle';
      if (stg && stg.dataset.ps !== ps) stg.dataset.ps = ps;
      if (away) {
        const xa = S.exped && S.exped.active, back = blk === 'exped' && xa && xa.endsAt <= now;
        setTxt('away-t', blk === 'mine' ? 'IN THE ANOMALY MINE' : back ? 'SHIP HAS RETURNED' : 'ON EXPEDITION');
        setTxt('away-s', back ? 'CLAIM YOUR REWARD' : 'COMING BACK SOON');
      }
    }
    setTxt('cyc-idle-msg', Y.asleep() ? 'HIBERNATION! LAUNCH A CYCLE TO WAKE UP' : 'COMMANDER, WE ARE READY TO LAUNCH!');
    if (st === 'run') {
      setTxt('cyc-time', hms((c.end - now) / 1000));
      const pill = $('cyc-time'); if (pill && c.end > c.start) pill.style.setProperty('--cp', Math.max(0, Math.min(100, (now - c.start) / (c.end - c.start) * 100)).toFixed(1) + '%');
    }
    { const sn = document.querySelector('.ship-name'); if (sn) sn.style.visibility = st === 'ready' ? 'hidden' : ''; }
    if (st === 'ready') { const r = c.rw || Y.reward(c.dur); const re = $('cyc-rew'); const k = c.end + ':' + r.scrap; if (re && re.dataset.k !== k) { re.dataset.k = k; re.innerHTML = '<div>+ ' + GI.cur('scrap', r.scrap) + '</div><div>+ ' + GI.cur('cr', r.cr) + '</div><div>+1 EXP</div>'; } }   // nagroda widoczna dopiero po zakończeniu cyklu
    if (st === 'idle' && blk) {
      const xa = S.exped && S.exped.active, done = blk === 'exped' && xa && xa.endsAt <= now;
      const left = blk === 'exped' && xa ? Math.max(0, Math.ceil((xa.endsAt - now) / 1000)) : 0;
      const lt = left >= 3600 ? Math.floor(left / 3600) + 'H ' + Math.floor((left % 3600) / 60) + 'M' : Math.floor(left / 60) + 'M ' + (left % 60) + 'S';
      const msg = blk === 'mine' ? 'SHIP IS IN THE ANOMALY MINE' : blk === 'chest' ? 'CLAIM YOUR LEVEL CHEST FIRST' : done ? 'EXPEDITION FINISHED' : 'ON EXPEDITION: ' + lt;
      setTxt('cyc-busy-msg', msg);
      const cb = $('cyc-busy-claim'); if (cb && cb.hidden !== !done) cb.hidden = !done;
    }
    const eb = document.querySelector('.cyc-bolt'); if (eb) { const cdl = Y.endCdLeft(); eb.classList.toggle('cd', cdl > 0); eb.classList.toggle('ready', cdl <= 0); eb.style.setProperty('--f', (cdl > 0 ? (1 - cdl / Y.END_CD) * 100 : 100).toFixed(1) + '%'); setTxt('cyc-bolt-t', cdl > 0 ? (cdl >= 3600 ? Math.ceil(cdl / 3600) + 'H' : Math.ceil(cdl / 60) + 'M') : 'END'); }

    setTxt('st-auto', S.autoCyc || 0);
    setTxt('odo-v', S.lyTotal.toFixed(3));
    setTxt('odo-r', (st === 'run' ? c.rate : Y.rate()).toFixed(2) + ' m/h');
    const od = $('odo'); if (od) od.classList.toggle('on', st === 'run');

    const len = D.sectorLen(S.sector), pct = GI.clamp((S.ly / len) * 100, 0, 100);
    setTxt('g-next', '▲ L' + (S.sector + 2) + ' · ' + GI.fmt(D.depthAt(S.sector + 1)) + ' m');
    setTxt('g-cur', 'LEVEL ' + (S.sector + 1));
    $('g-fill').style.height = pct + '%';
    setTxt('g-pct', Math.floor(pct) + '%');
    const setStat = (id, v, lab) => { const e = $(id); const h = v + '<span>' + lab + '</span>'; if (e && e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } };
    const hrs = Y.dur() / 3600;
    setStat('g-dist', GI.fmt(S.ly, 2) + '/' + GI.fmt(len, 2), 'M');
    setStat('g-spd', Math.floor(hrs) + 'h ' + String(Math.round((hrs % 1) * 60)).padStart(2, '0') + 'm', 'CYCLE');
    setStat('g-crs', (Math.round(Y.speed() * 100) / 100) + '', 'M/H');
    setTxt('st-clk', GI.fmt(S.stats.cycles));

    const flag = (id, cls, on) => { const e = $(id); if (e) e.classList.toggle(cls, !!on); };
    flag('rb-mine', 'ready', C.minePhase() === 'idle' || C.minePhase() === 'active');
    const hpEl = document.getElementById('rb-mine-hp'), ma = S.mine && S.mine.active;
    if (hpEl) {
      if (C.minePhase() === 'active' && ma && ma.mode !== 'invul') { hpEl.hidden = false; hpEl.textContent = Math.max(0, ma.hp).toFixed(1) + '%'; hpEl.className = 'rail-hp ' + (ma.hp > 55 ? 'good' : ma.hp > 25 ? '' : 'bad'); }
      else hpEl.hidden = true;
    }
    flag('rb-beacon', 'ready', C.beaconReady());
    flag('rb-missions', 'ready', C.missionsReady());
    flag('rb-capsule', 'ready', (S.caps.wooden || 0) > 0 || Date.now() >= S.capNext);

    C.liveModal();
  };

  /* Liczniki żyjące w otwartych modalach (po id, bez przebudowy DOM) */
  C.liveModal = function () {
    const M = GI.modal, S = GI.S, now = Date.now();
    if (!M.id) return;
    if (M.id === 'outfit') {
      setTxt('out-timer', GI.fmtTime((S.shop.refreshAt - now) / 1000));
    } else if (M.id === 'mine') {
      const m = S.mine, ph = C.minePhase();
      if (ph === 'active') {
        const a = m.active, v = a.endsAt ? (a.endsAt - now) / 1000 : (a.sec || MINE_SEC);
        setTxt('mine-left', mmss(v));
        if (a.action) setTxt('mine-t-' + a.action.type, mmss((a.action.endsAt - now) / 1000));
      }
      else {
        const t = { lock: m.lockUntil, rebuild: m.rebuildUntil, cooldown: m.cooldownUntil }[ph];
        if (t) setTxt('mine-cd', GI.fmtTime((t - now) / 1000));
      }
    } else if (M.id === 'caps') {
      const left = (S.capNext - now) / 1000;
      if (left > 0) setTxt('cap-timer', GI.fmtTime(left));
      else if (document.getElementById('cap-timer')) GI.modal.refresh();   // timer doszedł do zera: przerysuj okno (kapsuła gotowa)
    } else if (M.id === 'missions') {
      setTxt('mis-reset', GI.fmtTime((new Date().setHours(24, 0, 0, 0) - now) / 1000));
    }
  };

  /* ---------- Tick świata (wołany z app.js): sklep, kopalnia, buffy ---------- */
  /* Złota godzina (wiki "Золотой час"): losowe zdarzenie na 1 h; monety na ekranie głównym dają CR; max 28 (5 na starcie + 23 w trakcie) */
  const GH_COINS_START = 5, GH_COINS_LATER = 23, GH_SPAWN_MS = Math.round(3600000 / (GH_COINS_LATER + 1));
  function ghCoin(g) { g.coins.push({ id: (g.seq = (g.seq || 0) + 1), x: Math.round(GI.rnd(10, 84)), y: Math.round(GI.rnd(40, 62)) }); }
  /* gra: "efekt losowo raz na dobę" - losowa godzina w każdej dobie UTC (dziś, jeśli jeszcze przed nami; inaczej jutro) */
  function ghSched(now, today) {
    const day = Math.floor(now / 864e5);
    if (today) { const t = day * 864e5 + GI.rnd(0, 23) * 3600000 + GI.rnd(0, 59) * 60000; if (t > now) return t; }
    return (day + 1) * 864e5 + GI.rnd(0, 23) * 3600000 + GI.rnd(0, 59) * 60000;
  }
  C.goldenStep = function (now) {
    const S = GI.S, g = (S.gh = S.gh || { next: 0, end: 0, coins: [], left: 0, spawnAt: 0, seq: 0 });
    if (!g.next && !g.end) g.next = ghSched(now, true);
    if (!g.end && g.next && now >= g.next) {
      if (now < g.next + 3600000) {
        g.end = g.next + 3600000; g.coins = []; g.left = GH_COINS_LATER; g.spawnAt = g.next + GH_SPAWN_MS; g.taken = 0;
        for (let i = 0; i < GH_COINS_START; i++) ghCoin(g);
        g.next = 0; GI.toast('GOLDEN HOUR! Tap the coins on the main screen for CR', 'ok');
      } else g.next = ghSched(now, false);                            // zdarzenie przespane offline
    }
    if (g.end) {
      while (g.left > 0 && g.spawnAt <= Math.min(now, g.end)) { ghCoin(g); g.left--; g.spawnAt += GH_SPAWN_MS; }
      if (now >= g.end) { g.end = 0; g.coins = []; g.next = ghSched(now, false); }
    }
  };
  /* zwykłe monety w tle (wiki "Кости"): klik w ikonę kości daje SCRAP; do 5 naraz, nowa co 3 min (wartości dobrane, wiki ich nie podaje) */
  const BN_MAX = 5, BN_EVERY = 180000, BN_VAL = 10;
  C.boneStep = function (now) {
    const S = GI.S, b = (S.bn = S.bn || { coins: [], at: now - 3 * BN_EVERY, seq: 0 });
    if (b.coins.length >= BN_MAX) { b.at = now; return; }
    while (b.coins.length < BN_MAX && now - b.at >= BN_EVERY) { b.coins.push({ id: ++b.seq, x: Math.round(GI.rnd(10, 84)), y: Math.round(GI.rnd(40, 62)) }); b.at += BN_EVERY; }
  };
  GI.on('bn.coin', (el) => {
    const b = GI.S.bn, id = +el.dataset.id;
    if (!b || !b.coins.some((c) => c.id === id)) return;
    b.coins = b.coins.filter((c) => c.id !== id); if (b.coins.length === BN_MAX - 1) b.at = Date.now();
    GI.add('scrap', BN_VAL, 'Bone coin'); GI.tg.haptic('select'); C.goldenRender(Date.now());
  });
  C.goldenRender = function (now) {
    const st = document.getElementById('stage'), g = GI.S.gh;
    if (!st || !g) return;
    let L = document.getElementById('gh-layer');
    if (!L) { L = document.createElement('div'); L.id = 'gh-layer'; L.className = 'gh-layer'; st.appendChild(L); }
    const on = g.end > now, bn = (GI.S.bn && GI.S.bn.coins) || [], key = on ? 'g' + g.coins.map((c) => c.id).join(',') : 'b' + bn.map((c) => c.id).join(',');
    if (L.dataset.k !== key) {
      L.dataset.k = key;
      if (!on) L.innerHTML = bn.map((c) => `<button class="gh-coin bone" data-act="bn.coin" data-id="${c.id}" style="left:${c.x}%;top:${Math.max(40, Math.min(62, c.y))}%" aria-label="Scrap"><img src="${GI.IMG.cur_scrap}" alt=""></button>`).join('');
      else L.innerHTML = `<button class="gh-tile" data-act="gh.info" aria-label="Happy Hour"><img src="${GI.IMG.ui_clock}" alt=""><b id="gh-t"></b></button>` + g.coins.map((c) => `<button class="gh-coin" data-act="gh.coin" data-id="${c.id}" style="left:${c.x}%;top:${c.y}%" aria-label="Gold coin"><img src="${GI.IMG.coin_gold}" alt=""></button>`).join('');
    }
    if (on) { const sec = Math.max(0, Math.ceil((g.end - now) / 1000)); setTxt('gh-t', sec >= 60 ? Math.ceil(sec / 60) + 'm' : sec + 's'); }
  };
  GI.on('gh.info', () => {
    const g = GI.S.gh, left = g && g.end > Date.now() ? GI.fmtTime((g.end - Date.now()) / 1000) : '';
    GI.dialog({ title: 'HAPPY HOUR', body: `<p class="dlg-text" style="text-align:center">Global effect${left ? ' · ends in <b>' + left + '</b>' : ''}<br>Overall duration: <b>1 hour</b></p><p class="dlg-text" style="text-align:center"><small>An effect that is randomly applied once a day, changing all Bones tokens appearing on the main screen into Gold coins. Have fun!</small></p>`, buttons: [{ t: 'TAP TO CLOSE', cls: 'primary' }] });
  });
  GI.on('gh.coin', (el) => {
    const g = GI.S.gh, id = +el.dataset.id;
    if (!g || !g.coins.some((c) => c.id === id)) return;
    g.coins = g.coins.filter((c) => c.id !== id); g.taken = (g.taken || 0) + 1;
    GI.add('cr', 1, 'Golden hour'); GI.tg.haptic('success'); C.goldenRender(Date.now());
  });
  let lastPhase = null;
  C.tick = function () {
    const S = GI.S, now = Date.now();
    if (!S.shop.items || now >= S.shop.refreshAt) { GI.rollShop(); if (GI.modal.id === 'outfit') GI.modal.refresh(); }
    if (S.buffs.length) S.buffs = S.buffs.filter((b) => b.until > now);
    GI.cycle.autoStep();
    C.goldenStep(now); C.boneStep(now); C.goldenRender(now);
    if (C.mineStep(now) && GI.modal.id === 'mine') GI.modal.refresh();
    { const dr = document.getElementById('dialog-root'); if (S.chest && dr && !dr.innerHTML.trim()) GI.chestDialog(); }   // skrzynia piętra czeka na odbiór
    const ph = C.minePhase();
    if (lastPhase !== null && ph !== lastPhase && GI.modal.id === 'mine') GI.modal.refresh();
    lastPhase = ph;
    C.update();
  };
  /* =======================================================
     OUTFITTING / GEAR STORE  (BUY / SELL, schematy, sortowanie, filtry)
     ======================================================= */
  const OUT_PER_PAGE = 6;
  const OUT_SORTS = [['price', 'PRICE'], ['rar', 'RARITY'], ['lvl', 'LEVEL'], ['cr', 'SPEED'], ['pls', 'LUCK'], ['spd', 'STAMINA']];
  const OUT_FILT = ['all'].concat(D.RAR.map((r) => r.id));
  const outState = function () {
    const u = GI.S.ui;
    if (!u.out) u.out = { cat: 'shovel', mode: 'buy', view: 'items', sort: 'price', filt: 'all', page: 0 };
    return u.out;
  };

  C.outList = function () {
    const S = GI.S, o = outState();
    let list;
    if (o.mode === 'buy') list = S.shop.items.filter((i) => i.cat === o.cat);
    else list = S.items.filter((i) => i.cat === o.cat);
    list = list.slice();
    if (o.filt !== 'all') list = list.filter((i) => i.rar === o.filt);
    const price = (i) => (o.mode === 'buy' ? i.price : GI.sellPrice(i));
    if (o.sort === 'price') list.sort((a, b) => price(a) - price(b));
    else if (['cr', 'pls', 'spd'].includes(o.sort)) list.sort((a, b) => ((b.stats && b.stats[o.sort]) || 0) - ((a.stats && a.stats[o.sort]) || 0));
    else if (o.sort === 'rar') list.sort((a, b) => GI.rarIdx(b.rar) - GI.rarIdx(a.rar) || price(b) - price(a));
    else list.sort((a, b) => (b.lvl || 0) - (a.lvl || 0));
    return list;
  };

  const sw = (act, cur, opts, cls) =>
    `<div class="switch ${cls || ''}">${opts.map((x) => `<button class="${x[0] === cur ? 'active' : ''}" data-act="${act}" data-id="${x[0]}">${x[1]}</button>`).join('')}</div>`;

  C.outfitHTML = function () {
    const S = GI.S, o = outState();
    const list = C.outList();
    const pages = Math.max(1, Math.ceil(list.length / OUT_PER_PAGE));
    o.page = GI.clamp(o.page, 0, pages - 1);
    const view = list.slice(o.page * OUT_PER_PAGE, (o.page + 1) * OUT_PER_PAGE);
    const sortN = OUT_SORTS.find((x) => x[0] === o.sort)[1];
    const filtN = o.filt === 'all' ? 'ALL' : GI.rar(GI.rarIdx(o.filt)).n;
    const cards = view.map((it) => GI.itemCard(it, { act: 'out.pick', price: o.mode === 'buy' ? it.price : GI.sellPrice(it) })).join('');
    return `<div class="out-top">${sw('out.mode', o.mode, [['buy', 'BUY'], ['sell', 'SELL']])}</div>
      ${GI.subtabs(D.CATS.map((c) => ({ id: c.id, n: c.s, icon: c.icon })), o.cat, 'out.cat', 'small')}
      <div class="out-tools">
        ${GI.btn('SORT: ' + sortN, 'out.sort', { cls: 'sm ghost', icon: 'filter' })}
        ${GI.btn('RARITY: ' + filtN, 'out.filt', { cls: 'sm ghost' })}
        ${o.mode === 'buy' ? GI.btn('<span id="out-timer">' + GI.fmtTime((S.shop.refreshAt - Date.now()) / 1000) + '</span> · ' + GI.fmt(GI.refreshCost()) + ' SCRAP', 'out.refresh', { cls: 'sm', icon: 'refresh' }) : ''}
      </div>
      ${view.length ? `<div class="item-grid">${cards}</div>` : GI.empty(o.mode === 'buy' ? 'Nothing in stock. Try another filter or refresh the store.' : 'You have nothing to sell here.', 'cargo')}
      ${GI.pager(o.page, pages, 'out.page')}`;
  };

  GI.on('home.outfit', () => GI.modal.open('outfit', 'OUTFITTING', C.outfitHTML));
  const oset = (k, reset) => (el) => { const o = outState(); o[k] = el.dataset.id; if (reset !== false) o.page = 0; GI.modal.refresh(); };
  GI.on('out.mode', oset('mode'));
  GI.on('out.view', oset('view'));
  GI.on('out.cat', oset('cat'));
  GI.on('out.sort', () => { const o = outState(); const i = OUT_SORTS.findIndex((x) => x[0] === o.sort); o.sort = OUT_SORTS[(i + 1) % OUT_SORTS.length][0]; o.page = 0; GI.modal.refresh(); });
  GI.on('out.filt', () => { const o = outState(); o.filt = OUT_FILT[(OUT_FILT.indexOf(o.filt) + 1) % OUT_FILT.length]; o.page = 0; GI.modal.refresh(); });
  GI.on('out.page', (el) => { outState().page = +el.dataset.id; GI.modal.refresh(); });
  GI.on('out.refresh', () => {
    if (!GI.spend('scrap', GI.refreshCost(), 'Store refresh')) return;
    GI.rollShop();
    GI.toast('Store restocked', 'ok');
    C.ref();
  });
  GI.on('out.pick', (el) => {
    const o = outState(), S = GI.S, id = el.dataset.id;
    if (o.mode === 'buy') {
      const it = S.shop.items.find((x) => x.id === id);
      if (!it) return;
      const price = GI.discPrice(it.price), can = GI.canPay('cr', price), have = S.cr || 0;
      const isSh = it.cat === 'shovel' && !it.basic && it.runes;
      const slots = isSh ? `<div class="ms-head dslots-h"><span>MOD SLOTS</span><b>0 / ${it.runes.length}</b></div><div class="mslots dslots mini" style="grid-template-columns:repeat(${it.runes.length},minmax(0,1fr))">${it.runes.map(() => '<div class="mslot"><span class="ms-plus">' + GI.icon('plus') + '</span></div>').join('')}</div>` : '';
      const focus = isSh ? `<div class="kv"><span>Focus Lv.0</span><b>0 / 0</b></div>${GI.bar(0, 'cyan', '')}<div class="sub">At Lvl.1 power will be: <b>${GI.fmt(GI.powerNext(it))}</b></div>` : '';
      const priceRow = `<div class="kv"><span>Price</span><b>${GI.discPct() ? '<s class="muted">' + GI.fmt(it.price) + '</s> ' : ''}${GI.cur('cr', price)}${GI.discPct() ? ' <b class="ok">−' + GI.discPct() + '%</b>' : ''}</b></div><div class="kv"><span>You have</span><b>${GI.cur('cr', have)}${can ? ' → <span class="up">' + GI.fmt(have - price) + '</span>' : ' <span class="dn">(missing ' + GI.fmt(price - have) + ')</span>'}</b></div>`;
      GI.dialog({
        title: esc(GI.itemName(it)).toUpperCase(),
        cls: isSh ? 'det' : '',
        body: isSh ? GI.shovelDetail(it, { shop: true }) + priceRow : `<div class="loot-reveal">${GI.itemCard(it)}</div>${slots}${focus}${priceRow}`,
        buttons: [{ t: 'CLOSE' }, can
          ? { t: 'BUY', cls: 'primary', fn: () => { if (GI.buyItem(it)) GI.toast('Purchased: ' + it.name, 'ok'); C.ref(); } }
          : { t: 'NOT ENOUGH CR', cls: 'ghost', fn: () => GI.toast('Not enough CR', 'err') }]
      });
    } else {
      const it = S.items.find((x) => x.id === id);
      if (!it) return;
      if (it.eq) { GI.toast('Unequip the item first', 'err'); return; }
      const qty = it.qty > 1 ? ` (x${it.qty})` : '';
      GI.confirm('SELL ITEM', `<b>${esc(GI.itemName(it))}</b>${qty}<br>You get: ${GI.cur('cr', GI.sellPrice(it))}`, () => {
        const p = GI.sellItem(it);
        if (p) GI.toast('Sold for ' + GI.fmt(p) + ' CR', 'ok');
        C.ref();
      }, 'SELL');
    }
  });

  /* =======================================================
     CAPSULES (loot boxy)
     ======================================================= */
  const capRange = (r) => (r[0] === r[1] ? r[0] : GI.fmt(r[0]) + ' – ' + GI.fmt(r[1]));
  const capInfo = (c) => `<ul><li>SCRAP: <b>${capRange(c.scrap)}</b></li><li>CR: <b>${capRange(c.cr)}</b></li><li>Merits (for mini-games): <b>${capRange(c.mp)}</b></li></ul>`;
  const capReady = (c) => c.id === 'wooden' && ((GI.S.caps.wooden || 0) > 0 || Date.now() >= GI.S.capNext);
  C.capsHTML = function () {
    const S = GI.S;
    return `<div class="kv"><span>Merits</span><b>${GI.fmt(S.mp)} MERITS</b></div>` + D.CAPS.map((c) => {
      const wood = c.id === 'wooden';
      const own = wood ? (S.caps.wooden || 0) : 0;
      const sub = wood ? (capReady(c) ? 'Free canister ready' + (own ? ' · bonus x' + own : '') : 'Next in <b id="cap-timer">' + GI.fmtTime((S.capNext - Date.now()) / 1000) + '</b>') : 'Guaranteed rewards on every open';
      return `<div class="card cap-card" style="--cc:${c.color}">
        <div class="cap-art">${GI.capsImg(c) || GI.capsuleSVG(c.color)}</div>
        <div class="cap-info"><h3>${c.n}</h3><div class="sub">${sub}</div>
          <button class="btn sm ghost" data-act="cap.info" data-id="${c.id}">REWARDS</button></div>
        <div class="cap-btns">${wood
          ? GI.btn('OPEN', 'cap.open', { cls: 'primary sm', data: { id: c.id }, off: !capReady(c) })
          : GI.btn('BUY ' + c.price + ' CORIUM', 'cap.open', { cls: 'sm cyan', data: { id: c.id }, off: !GI.canPay('corium', c.price) })}</div></div>`;
    }).join('') + '<p class="muted small-note">Reinforced, Military and Guardian canisters are paid in CORIUM (mined only in the Anomaly Mine). Merits are used in the mini-games.</p>';
  };
  GI.on('home.caps', () => GI.modal.open('caps', 'CANISTERS', C.capsHTML));
  GI.on('cap.info', (el) => { const c = D.CAPS.find((x) => x.id === el.dataset.id); if (c) GI.info(c.n + ' – GUARANTEED REWARDS', capInfo(c)); });
  GI.on('cap.open', (el) => {
    const S = GI.S, c = D.CAPS.find((x) => x.id === el.dataset.id);
    if (!c) return;
    if (c.id === 'wooden') {
      if (!capReady(c)) return;
      if (Date.now() >= S.capNext) S.capNext = Date.now() + c.cd * 1000; else S.caps.wooden--;
    } else if (!GI.spend('corium', c.price, 'Buy: ' + c.n)) return;
    const scrap = GI.rndInt(c.scrap[0], c.scrap[1]), cr = GI.rndInt(c.cr[0], c.cr[1]), mp = GI.rndInt(c.mp[0], c.mp[1]);
    GI.add('scrap', scrap, c.n); GI.add('cr', cr, c.n); S.mp += mp; S.stats.mpEarned = (S.stats.mpEarned || 0) + mp;
    GI.tg.haptic('success');
    C.ref();
    GI.rewardScreen({
      art: GI.capsImg(c) || GI.capsuleSVG(c.color),
      artOpen: GI.IMG['can_anim_' + c.id] ? `<img class="cap-img cap-anim" src="${GI.IMG['can_anim_' + c.id]}" alt="" draggable="false">` : GI.IMG['can_open_' + c.id] ? `<img class="cap-img cap-open" src="${GI.IMG['can_open_' + c.id]}" alt="" draggable="false">` : '',
      items: [{ icon: GI.curIcon('scrap'), txt: 'x' + GI.fmt(scrap) }, { icon: GI.curIcon('cr'), txt: 'x' + GI.fmtCr(cr) }, { icon: GI.curIcon('mp'), txt: 'x' + GI.fmt(mp) }],
      onClose: () => { if (GI.modal.refresh) GI.modal.refresh(); }
    });
  });
  /* =======================================================
     ANOMALY MINE – wyprawa raz na 24 h, w cyklach 1-minutowych DIG / REPAIR
     ======================================================= */
  const mmss = (sec) => { sec = Math.max(0, Math.ceil(sec)); return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); };
  const profit = (v) => { const p = Math.round((v.mult - 1) * 100); return p > 0 ? '+' + p + '%' : p < 0 ? p + '%' : 'base'; };
  C.mineHTML = function () {
    const S = GI.S, m = S.mine, ph = C.minePhase(), a = m.active;
    const inv = !!a && a.mode === 'invul';
    const hp = a ? Math.max(0, a.hp) : 100;
    const art = GI.anomalySVG(hp, a ? (inv ? 'invul' : '') : (ph === 'rebuild' || ph === 'lock' ? 'dead' : ''), a ? mineVar(a).id : mineToday().id);
    let body = '';
    if (ph === 'active') {
      const v = mineVar(a), act = a.action, now = Date.now();
      const cls = hp > 55 ? 'good' : hp > 25 ? '' : 'bad';
      const nm = (t) => (t === 'dig' ? 'DIG' : 'REPAIR');
      const status = act ? (act.type === 'dig' ? 'NOW: DIGGING' : 'NOW: REPAIRING') : (a.endsAt ? 'SELECT YOUR ACTION' : 'MAKE YOUR FIRST CHOICE…');
      const queue = !act ? (a.endsAt ? '' : 'The session clock starts with your first action')
        : a.queued ? 'NEXT: ' + nm(a.queued)
        : a.repeat ? 'AUTO: ' + nm(a.repeat) + ' repeats' : 'SELECT YOUR NEXT ACTION';
      const abtn = (type) => {
        const isAct = !!act && act.type === type;
        const can = act ? (isAct || a.queued === type || canQueue(type)) : canStart(type, now);
        const c = [type === 'dig' ? 'primary' : 'cyan', 'mine-act', can ? '' : 'disabled', isAct ? 'is-active' : '', a.queued === type ? 'is-queued' : '', !a.queued && a.repeat === type ? 'is-repeat' : ''].join(' ');
        const t = isAct ? mmss((act.endsAt - now) / 1000) : mmss(MINE_ACT_SEC);
        const sub = type === 'repair' ? (inv ? 'NOT NEEDED' : GI.fmt(C.repairCost()) + ' SCRAP') : 'FREE';
        return `<button class="btn ${c}" data-act="mine.act" data-id="${type}">${GI.IMG['mn_' + type] ? `<img class="mine-ico" src="${GI.IMG['mn_' + type]}" alt="" draggable="false">` : GI.icon(type === 'dig' ? 'pick' : 'repair')}<span>${nm(type)}</span><em id="mine-t-${type}">${t}</em><small>${sub}</small></button>`;
      };
      body = `<div class="mine-chips">${MINE_VARIANTS.map((x) => `<span class="vchip ${x.id}${x.id === v.id ? ' on' : ''}">${x.n}</span>`).join('')}</div>
        <div class="sub" style="text-align:center">Yield ${profit(v)} · repair threshold 1:${v.dpr} · Helpers ×${a.hm || 1}</div>
        <div class="mine-bars">
          <div class="kv"><span>INTEGRITY</span><b>${inv ? 'SHIELDED' : hp.toFixed(1) + '%'}</b></div>
          ${GI.bar(inv ? 100 : hp, inv ? 'cyan' : cls, inv ? 'INVULNERABLE' : hp.toFixed(1) + '%')}
          <div class="kv"><span>TIME LEFT</span><b id="mine-left">${mmss(a.endsAt ? (a.endsAt - now) / 1000 : (a.sec || MINE_SEC))}</b></div>
        </div>
        <div class="card mine-loot"><h3>CARGO ON BOARD</h3>
          <div class="kv"><span>CORIUM</span><b>${GI.cur('corium', (a.loot.corium || 0).toFixed(2))}</b></div>
          <div class="kv"><span>Dug / Repaired</span><b>${a.dug} / ${a.repaired}</b></div></div>
        <div class="mine-status" id="mine-status">${status}</div>
        <div class="mine-queue"><span>${queue}</span></div>
        <div class="btn-row">${abtn('repair')}${abtn('dig')}</div>
        <div class="sub" style="text-align:center;font-size:11px;opacity:.7;margin-top:8px">You cannot leave early. Close this window any time: the session keeps running.</div>`;
    } else if (ph === 'idle') {
      const mode = mineMode();
      const busy = S.exped.active ? 'Ship busy on an expedition.' : S.cycle.state !== 'idle' ? 'Finish and claim your cycle first.' : '';
      body = `<div class="card"><p class="dlg-text">Entry fee ${GI.cur('cr', mineFee())} (depends on your laser). Today's anomaly is <b>${mineToday().n}</b> (one type for everyone, changes daily at 00:00 UTC). Every DIG yields CORIUM (the only way to earn it) but <b>wears the anomaly</b>; REPAIR restores it.</p>
          <div class="kv"><span>Session limit</span><b>${mineSecNow() / 60} MIN</b></div>
          <div class="kv"><span>Each action</span><b>${MINE_ACT_SEC / 60} MIN</b></div></div>
        ${busy ? `<div class="sub" style="text-align:center">${busy}</div>` : ''}
        ${GI.canMine() ? '' : '<div class="sub warn" style="text-align:center">The <b>Basic Laser</b> cannot dig here. Buy a laser in OUTFITTING or craft one, then equip it in INVENTORY.</div>'}
        <div class="btn-row">${GI.btn('ENTER ANOMALY', 'mine.start', { cls: 'primary', icon: 'mine', off: !!busy || !GI.canMine() })}</div>`;
    } else {
      const t = { lock: m.lockUntil, rebuild: m.rebuildUntil, cooldown: m.cooldownUntil }[ph];
      const txt = {
        cooldown: 'Anomaly is stabilising. Next entry available in:',
        rebuild: 'The anomaly collapsed and is being rebuilt. Ready in:',
        lock: 'You were injured in the collapse. Entry is blocked for:'
      }[ph];
      body = `<div class="card mine-wait"><div class="icon-lg">${GI.icon(ph === 'cooldown' ? 'clock' : 'lock')}</div>
        <p class="dlg-text" style="text-align:center">${txt}</p>
        <div class="mine-cd" id="mine-cd">${GI.fmtTime((t - Date.now()) / 1000)}</div>
        ${ph === 'rebuild' && !m.dug && m.rebuildStart ? GI.btn('DIG OUT · ' + GI.cur('scrap', 10), 'mine.dig', { cls: 'cyan block' }) + '<div class="sub" style="text-align:center">Cuts the rebuild from 4 h to 2 h.</div>' : ''}</div>`;
    }
    const y = mineDay(dayAgo(1)), tot = m.stats.total;
    const mbg = GI.IMG && GI.IMG['mine_' + ((a && a.variant) || 'yellow')];
    return `<div class="mine-bgwrap"${mbg ? ` style="--mine-bg:url(${mbg})"` : ''}><div class="mine-head"><div class="mine-art">${art}</div>
        <button class="icon-btn" data-act="mine.helpers" aria-label="Helpers" style="margin-right:6px">${GI.icon('user')}</button><button class="icon-btn" data-act="mine.info" aria-label="Rules">${GI.icon('info')}</button></div>
      ${body}
      <div class="card mine-stats"><h3>MINING STATS</h3>
        <div class="kv"><span>Yesterday</span><b>${GI.cur('corium', (y.corium || 0).toFixed(2))} · ${y.runs} runs</b></div>
        <div class="kv"><span>Total</span><b>${GI.cur('corium', (tot.corium || 0).toFixed(2))} · ${tot.runs} runs</b></div></div></div>`;
  };

  GI.on('home.mine', () => {
    C.mineStep(Date.now());
    GI.modal.open('mine', 'ANOMALY MINE', C.mineHTML);
  });
  GI.on('mine.helpers', () => {
    const h = GI.helpers(), RN = ['Scavenger', 'Industrial', 'Military', 'Guardian'];
    const chips = h.counts.map((c, i) => `<span style="flex:1;padding:6px 4px;border:1px solid ${D.RAR[i].c};border-radius:8px;text-align:center;color:${D.RAR[i].c}"><b>${c}</b><br><small>${RN[i]}</small></span>`).join('');
    const rows = D.HELPER_AT.map((t, i) => `<div class="kv" style="${h.n === i + 1 ? 'background:rgba(255,140,26,.18);border-radius:6px;padding:2px 6px' : ''}"><span>${t} pts</span><b>${i + 1} helper${i ? 's' : ''} · ×${i + 2}</b></div>`).join('');
    GI.info('MINING HELPERS', `<div style="display:flex;gap:6px;margin-bottom:8px">${chips}</div>
      <div class="kv"><span>Total points</span><b>${h.pts}</b></div>
      <div class="kv"><span>Helpers</span><b>${h.n} · CORIUM ×${h.mult}</b></div>
      <div class="kv"><span>below ${D.HELPER_AT[0]} pts</span><b>no helpers · ×1</b></div>${rows}
      <p class="sub">Every laser you own adds points, not only the equipped one: Scavenger 1, Industrial 2, Military 3, Guardian 4. Helpers multiply CORIUM from digging; Focus (sharpening) bonus is added once.</p>`);
  });
  GI.on('mine.info', () => GI.info('ANOMALY MINE – RULES', `<ul>
    <li>You need an equipped laser better than the <b>Basic Laser</b>. Entry costs ${MINE_ENTER_BY_TIER.join(' / ')} CR for a Scavenger / Industrial / Military / Guardian laser. You cannot enter during a cycle or an expedition.</li>
    <li>One entry per day: the mine resets at <b>00:00 UTC</b> (01:00 in Poland in winter). A session lasts <b>${MINE_SEC / 60} minutes + 1 minute per full point of Stamina</b> (now ${mineSecNow() / 60}). The clock starts with your first action.</li>
    <li>Each <b>DIG</b> or <b>REPAIR</b> takes <b>${MINE_ACT_SEC / 60} minute</b>. The chosen action repeats without stopping and an action in progress cannot be cancelled. Click the other action during a run to switch to it when the current one ends.</li>
    <li><b>DIG</b> is free: it yields <b>CORIUM</b> (the only way to earn CORIUM), and wears the anomaly. <b>REPAIR</b> costs SCRAP and restores ${MINE_HEAL}% integrity.</li>
    <li><b>Helpers:</b> all lasers you own give points (1 / 2 / 3 / 4 by class). At ${D.HELPER_AT.join(' / ')} points you get 1 / 2 / 3 / 4 helpers, which multiply your CORIUM ×2 / ×3 / ×4 / ×5. Tap the helper icon for details.</li>
    <li>The anomaly colour is the same for everyone and changes daily at 00:00 UTC: <b>Unstable</b> (+30% yield, repair threshold 1:3), <b>Standard</b> (base, 1:6), <b>Stable</b> (−8%, 1:18).</li>
    <li>At <b>0%</b> it collapses. You receive <b>0 or 100%</b> of the loot, depending on your share in the repairs (1 repair per threshold of digs). With no reward you are also injured and cannot enter the mine for ${MINE_LOCK / 3600} h.</li>
    <li>After a collapse the anomaly needs ${MINE_REBUILD / 3600} h to rebuild.</li>
    <li>Leaving early keeps all loot, but the action in progress is lost.</li></ul>`));
  GI.on('mine.dig', () => {
    const m = GI.S.mine, now = Date.now();
    if (C.minePhase() !== 'rebuild' || m.dug || !m.rebuildStart) return;
    if (!GI.spend('scrap', 10, 'Mine: dig out')) return;
    m.dug = true; m.rebuildUntil = Math.min(m.rebuildUntil, m.rebuildStart + MINE_REBUILD * 500);   // wiki: "Раскопать" 10 kości, 4 h -> 2 h
    GI.toast('Digging out: rebuild shortened to 2 h', 'ok'); C.ref(); if (GI.modal.id === 'mine') GI.modal.refresh();
  });
  GI.on('mine.mode', (el) => { GI.S.ui.mineMode = el.dataset.id; C.ref(); });

  GI.on('mine.start', () => {
    const S = GI.S, m = S.mine, mode = mineMode(), now = Date.now();
    if (C.minePhase() !== 'idle') { C.ref(); return; }
    if (GI.cycle.asleep()) { GI.toast('Your commander is in hibernation – finish one mining cycle to wake up', 'err'); return; }
    if (S.exped && S.exped.active) { GI.toast('Ship busy on an expedition', 'err'); return; }
    if (!GI.canMine()) { GI.toast('The Basic Laser cannot dig in the mine – equip a crafted or bought laser', 'err'); return; }
    if (S.cycle.state !== 'idle') { GI.toast('Finish and claim your cycle first', 'err'); return; }
    if (mode === 'invul' ? !GI.spend('cr', MINE_INVUL_COST, 'Anomaly Mine: shield fee') : !GI.spend('cr', mineFee(), 'Anomaly Mine: entry fee')) return;
    m.active = { mode, sec: mineSecNow(), hm: GI.helpers().mult, pwu: (() => { const q = GI.equippedShip(); return q && !q.basic ? GI.powerUse(q) : 0; })(), ym: GI.mineYield(), lk: GI.luck(), variant: mineToday().id, hp: 100, dug: 0, repaired: 0, startedAt: now, endsAt: null,
      action: null, queued: null, repeat: null, loot: { cr: 0, scrap: 0, corium: 0, items: [] } };
    m.cooldownUntil = (Math.floor(now / 864e5) + 1) * 864e5;      // wejście raz na dobę, reset o 00:00 UTC (= 1:00 w Polsce zimą, 3:00 MSK)
    GI.missionProg('mine', 1);
    GI.tg.haptic('success');
    C.ref();
  });

  GI.on('mine.act', (el) => {
    C.mineStep(Date.now());
    const a = GI.S.mine.active;
    if (!a) { C.ref(); return; }
    const type = el.dataset.id;
    if (!a.action) {
      const go = () => {
        const b = GI.S.mine.active;
        if (b && !b.action && canStart(type, Date.now()) && startAction(type, Date.now())) b.repeat = type;
        C.ref();
      };
      if (!a.endsAt) { GI.confirm('CONFIRM YOUR ACTION', 'Are you sure you want to proceed with this action?', go, 'CONTINUE'); return; }
      go(); GI.tg.haptic('light'); return;
    } else {
      const cur = a.repeat || a.action.type;
      if (type === cur || a.queued === type) a.queued = null;
      else if (canQueue(type)) a.queued = type;
    }
    GI.tg.haptic('light');
    C.ref();
  });
  GI.on('mine.evac', () => GI.confirm('LEAVE THE MINE?', 'You keep all loot, but the action in progress is lost.', () => C.finishMine('evac'), 'LEAVE'));

  /* kind: 'evac' | 'timeout' | 'collapse' */
  C.finishMine = function (kind) {
    const S = GI.S, m = S.mine, a = m.active, now = Date.now();
    if (!a) return;
    let frac = 1, injured = false;
    if (kind === 'collapse') {
      const safe = a.mode === 'invul' || a.repaired * mineVar(a).dpr >= a.dug;
      frac = safe ? MINE_RECOVER : 0;
      injured = !safe;
      GI.journal && GI.journal.event('collapse'); if (injured) GI.journal && GI.journal.event('injury');
    }
    const sh = GI.equippedShip();
    const powerCorium = a.loot.coriumP != null ? a.loot.coriumP : 0;                       // część z ostrzenia (Focus), naliczana przy każdym DIG
    const shovelCorium = a.loot.coriumS != null ? a.loot.coriumS : (a.loot.corium || 0) - powerCorium;   // część z lasera
    a.loot.corium = shovelCorium + powerCorium;
    let pwGain = 0;
    if (sh && !sh.basic && !injured && frac > 0 && GI.powerMax(sh) > 0) { const n = Math.min(GI.powerMax(sh), (sh.pw || 0) + GI.powerMax(sh) * 0.03); pwGain = n - (sh.pw || 0); sh.pw = n; }   // udana wyprawa: +3% maks. power
    const cr = Math.round(a.loot.cr * frac), scrap = Math.round((a.loot.scrap || 0) * frac);
    const items = frac === 1 ? a.loot.items : a.loot.items.filter(() => Math.random() < frac);
    const corium = Math.round((a.loot.corium || 0) * frac * 100) / 100;
    if (cr > 0) GI.add('cr', cr, 'Anomaly Mine loot');
    if (scrap > 0) GI.add('scrap', scrap, 'Anomaly Mine loot');
    if (corium > 0) GI.add('corium', corium, 'Anomaly Mine: CORIUM mined');
    for (const it of items) GI.giveItem(it);
    const day = (m.stats.days[GI.dayKey()] = m.stats.days[GI.dayKey()] || { cr: 0, items: 0, runs: 0 });
    day.corium = (day.corium || 0) + corium; m.stats.total.corium = (m.stats.total.corium || 0) + corium;
    day.cr += cr; day.items += items.length; day.runs++;
    m.stats.total.cr += cr; m.stats.total.items += items.length; m.stats.total.runs++;
    const keys = Object.keys(m.stats.days).sort();            // trzymaj tylko ostatnie 14 dni
    while (keys.length > 14) delete m.stats.days[keys.shift()];
    S.stats.mines++;
    const dug = a.dug, rep = a.repaired;
    m.active = null;
    let title, msg;
    if (kind === 'collapse') {
      m.rebuildUntil = now + MINE_REBUILD * 1000; m.rebuildStart = now; m.dug = false;   // limit wejścia 1 raz na dobę obowiązuje też po zawale
      if (injured) {
        m.lockUntil = now + MINE_LOCK * 1000;
        if (sh && !sh.basic && GI.powerMax(sh) > 0) sh.pw = Math.max(0, Math.round((sh.pw || 0) - GI.powerMax(sh) * 0.1));   // kontuzja: wiki 29.10.2026 - traci 10% maksimum (wcześniej 3%)
      }
      title = 'ANOMALY COLLAPSED';
      msg = injured
        ? `The mine collapsed! Too few repairs (${rep} made, ${Math.ceil(dug / mineVar(a).dpr)} required), so you get 0% of the loot and an injury that blocks entry for ${MINE_LOCK / 3600} h; your laser loses 10% of its maximum Focus.<br>Repaired: ${rep} · Dug: ${dug}`
        : `The mine collapsed! You repaired enough, so you get <b>${Math.round(frac * 100)}%</b> of the loot: ${GI.cur('scrap', scrap)}, ${GI.cur('cr', cr)}, ${GI.cur('corium', corium.toFixed(2))} and ${items.length} item(s).<br>Repaired: ${rep} · Dug: ${dug}<br>The anomaly will be rebuilt in ${MINE_REBUILD / 3600} h.`;
    } else {
      title = kind === 'timeout' ? 'MINING SESSION COMPLETE' : 'YOU LEFT THE MINE';
      const f4 = (n) => (Math.round(n * 1e4) / 1e4).toFixed(4);
      const pmax = sh ? GI.powerMax(sh) : 0;
      const bar = pmax ? GI.bar(Math.min(100, (GI.powerUse(sh) / pmax) * 100), 'cyan', '') : '';
      msg = `${pmax ? `<div class="kv"><span>Focus Lvl.${sh.lvl}</span><b>${GI.fmt(Math.round(GI.powerUse(sh) - pwGain))} <span class="up">+${GI.fmt(Math.round(pwGain))}</span> / ${GI.fmt(pmax)}</b></div>${bar}` : ''}
        <div class="kv"><span>Total mined</span><b>${GI.cur('corium', f4(m.stats.total.corium))}</b></div>
        <div class="kv"><span>Mined with focus</span><b>${GI.cur('corium', f4(powerCorium * frac))}</b></div>
        <div class="kv"><span>Mined with the laser</span><b>${GI.cur('corium', f4(shovelCorium * frac))}</b></div>
        <div class="kv"><span>Mined today</span><b>${GI.cur('corium', f4(day.corium))}</b></div>
        <p class="dlg-text" style="text-align:center"><b>Repaired: ${rep} · Dug: ${dug}</b></p>`;
      title = 'DIGGING COMPLETED';
    }
    GI.tg.haptic(kind === 'collapse' ? 'error' : 'success');
    GI.save();
    if (GI.modal.id === 'mine') GI.dialog({ title, body: msg, buttons: [{ t: kind === 'collapse' ? 'OK' : 'CLAIM', cls: 'primary' }] });
    else GI.toast(title, kind === 'collapse' ? 'err' : 'ok');
    GI.refreshTop(); C.update();
    GI.modal.refresh();
  };

  /* =======================================================
     BEACON (dzienna nagroda z passą 7 dni)
     ======================================================= */
  /* DAILY (wiki „Золото”, tabela z gry): 8 tygodni (56 dni). Dni 1-6 tygodnia: Bones = 100*(tydzień-1) + 10*dzień, dzień 7: tabela (kości + złoto, u nas SCRAP + CR 1:1).
     Opuszczony dzień resetuje serię. Po 56 dniach bez przerwy: 10 CR (złota) za każdy kolejny dzień. */
  const DAY_BASE = [0, 100, 200, 300, 500, 600, 700, 800];
  const DAY7 = [[100, 1], [200, 5], [300, 10], [500, 20], [600, 30], [700, 40], [800, 50], [1000, 100]];
  const dailyRew = function (n) {          // n = 1..56, potem 57+ = 10 CR
    if (n > 56) return { cr: 10 };
    const w = Math.ceil(n / 7), d = ((n - 1) % 7) + 1;
    if (d < 7) return { scrap: DAY_BASE[w - 1] + 10 * d };       // tabela z gry: bazy tygodni 0,100,200,300,500,600,700,800
    return { scrap: DAY7[w - 1][0], cr: DAY7[w - 1][1] };
  };
  const bcAlive = () => {       // seria żyje, jeśli ostatni odbiór był dziś albo wczoraj (kalendarzowo)
    const b = GI.S.beacon, y = new Date(); y.setDate(y.getDate() - 1);
    return !b.last || GI.dayKey(b.last) === GI.dayKey() || GI.dayKey(b.last) === GI.dayKey(y.getTime());
  };
  const bcStreak = () => (bcAlive() ? (GI.S.beacon.streak || 0) : 0);
  const bcDone = () => Math.min(bcStreak(), 56);
  const beaconNext = () => bcStreak() + 1;     // numer dnia do odebrania (57+ = tryb po kalendarzu)
  const bcArt = (n) => (n === 56 ? 'rw_d56' : n % 7 === 0 ? 'rw_d7' : 'rw_d1');
  let bcWeek = null;
  C.beaconHTML = function () {
    const b = GI.S.beacon, ready = C.beaconReady(), nxt = beaconNext(), done0 = bcDone(), st = bcStreak();
    const wk = bcWeek === null ? Math.min(8, Math.ceil(nxt / 7)) : bcWeek, curW = Math.min(8, Math.ceil(nxt / 7));
    const tabs = [1, 2, 3, 4, 5, 6, 7, 8].map((w) => `<button class="${w === wk ? 'active' : ''} ${done0 >= w * 7 ? 'done' : ''} ${w === curW ? 'cur' : ''}" data-act="bc.week" data-id="${w}">${done0 >= w * 7 ? '✓' : 'W' + w}</button>`).join('');
    const chips = (r) => [r.scrap ? GI.cur('scrap', r.scrap) : '', r.cr ? GI.cur('cr', r.cr) : ''].filter(Boolean).join('');
    const cells = [1, 2, 3, 4, 5, 6, 7].map((d) => {
      const n = (wk - 1) * 7 + d, r = dailyRew(n), done = n <= done0, now = ready && n === nxt, tom = !ready && n === nxt;
      const flag = done ? '<b class="bc-flag ok">CLAIMED</b>' : now ? '<b class="bc-flag now">TODAY</b>' : tom ? '<b class="bc-flag">TOMORROW</b>' : '';
      return `<div class="bc-cell ${done ? 'done' : ''} ${now ? 'now' : ''} ${tom ? 'tom' : ''} ${d === 7 ? 'big' : ''} ${n === 56 ? 'epic' : ''}">
        <em>DAY ${n}</em>${d === 7 ? `<i class="bc-tag">${n === 56 ? 'FINAL REWARD' : 'WEEK BONUS'}</i>` : ''}
        <span class="bc-art"><img src="${(done && GI.IMG[bcArt(n) + '_open']) || GI.IMG[bcArt(n)]}" alt="" draggable="false">${done ? `<img class="bc-stamp" src="${GI.IMG.rw_done}" alt="" draggable="false">` : ''}</span>
        <div class="bc-rew">${chips(r)}</div>${flag}</div>`;
    }).join('');
    const toChest = 7 - (done0 % 7), wkDone = Math.max(0, Math.min(7, done0 - (wk - 1) * 7));
    return `<div class="card bc-head">
        <div class="bc-streak"><span class="bc-n">${st}</span><span class="bc-l">DAY<br>STREAK</span>
          <div class="bc-side"><div class="sub" style="margin:0">${st >= 56 ? 'Calendar complete. Every day now pays 10 CR.' : `Next bonus chest in <b>${toChest}</b> day${toChest > 1 ? 's' : ''}`}</div>
          ${GI.bar(Math.min(done0, 56) / 56 * 100, 'cyan', `${Math.min(st, 56)} / 56`)}</div></div>
        <div class="sub bc-note">Claim once a day. <b>A missed day resets the streak.</b> Day 56 pays 1,000 Scrap + 100 CR; after that every day pays 10 CR.${GI.vipActive() ? ` Fleet Pass bonus: <b>+${D.VIP.daily} CR</b> per claim.` : ''}</div></div>
      <div class="bc-weeks">${tabs}</div>
      <div class="bc-wkline"><span>WEEK ${wk}</span><b>${wkDone} / 7</b></div>
      <div class="bc-grid">${cells}</div>
      <div class="btn-row">${GI.btn(ready ? (nxt > 56 ? 'CLAIM 10 CR' : 'CLAIM DAY ' + nxt) : 'COME BACK TOMORROW', 'beacon.claim', { cls: 'primary', icon: 'beacon', off: !ready })}</div>`;
  };
  GI.on('bc.week', (el) => { bcWeek = +el.dataset.id; C.ref(); });
  GI.on('home.beacon', () => { bcWeek = null; GI.modal.open('beacon', 'DAILY', C.beaconHTML); });
  GI.on('beacon.claim', () => {
    const S = GI.S, b = S.beacon;
    if (!C.beaconReady()) return;
    if (!bcAlive()) b.streak = 0;       // opuszczony dzień = seria od początku
    const n = beaconNext(), rew = Object.assign({}, dailyRew(n));
    b.streak = (b.streak || 0) + 1;
    b.last = Date.now();
    if (GI.vipActive()) rew.cr = (rew.cr || 0) + D.VIP.daily;
    const got = C.giveReward(rew, 'Daily day ' + n);
    GI.tg.haptic('success');
    const dca = GI.chestArt(bcArt(n));
    GI.rewardScreen({ title: 'DAY ' + n + ' REWARD', confetti: n % 7 === 0, art: dca.art, artOpen: dca.artOpen, pad: dca.pad,
      items: [rew.scrap ? { icon: GI.curIcon('scrap'), txt: 'x' + GI.fmt(rew.scrap) } : null, rew.cr ? { icon: GI.curIcon('cr'), txt: 'x' + GI.fmtCr(rew.cr) } : null].filter(Boolean),
      sub: n >= 56 ? 'Calendar complete' : (n % 7 === 0 ? 'Week ' + (n / 7) + ' complete' : 'Streak: ' + n + ' / 56'),
      onClose: () => { if (GI.modal.refresh) GI.modal.refresh(); } });
    bcWeek = null;
    C.ref();
  });

  /* =======================================================
     MISSIONS (dobowe)
     ======================================================= */
  let misTab = 'daily';
  const rewTxt = (x) => [x.scrap ? GI.fmt(x.scrap) + ' SCRAP' : '', x.cr ? GI.fmt(x.cr) + ' CR' : '', x.corium ? x.corium + ' CORIUM' : '', x.mp ? GI.fmt(x.mp) + ' MERITS' : '', x.caps ? '1 CANISTER' : ''].filter(Boolean).join(' + ');
  const roman = (n) => { let r = ''; for (const [v, t] of [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { r += t; n -= v; } return r; };
  const qLv = () => { const q = (GI.S.quests = GI.S.quests || {}); return (q.lv = q.lv || {}); };
  const qVal = (g) => g.stat === 'maxEnch'
    ? Math.max(GI.S.stats.maxEnch || 0, ...GI.S.items.filter((i) => i.cat === 'shovel').map((i) => i.lvl || 0))
    : (GI.S.stats[g.stat] || 0);
  C.questsReady = () => D.QUESTS.some((g) => { const l = qLv()[g.id] || 0; return l < g.goals.length && qVal(g) >= g.goals[l]; });
  C.missionsHTML = function () {
    GI.missionRoll();
    const m = GI.S.missions;
    const dailyReady = D.MISSIONS.some((x) => (m.prog[x.id] || 0) >= x.goal && !m.claimed[x.id]);
    const head = GI.subtabs([{ id: 'daily', n: 'DAILY', icon: 'clock', hot: dailyReady }, { id: 'quests', n: 'QUESTS', icon: 'scroll', hot: C.questsReady() }, { id: 'games', n: 'GAMES', icon: 'trophy' }], misTab, 'mis.tab', 'small')
      + `<div class="mp-tile"><div class="mp-main"><small>MERITS BALANCE</small><b id="mis-bal">${GI.fmt(GI.S.mp || 0)}</b></div>
        <div class="mp-side"><div><small>TOTAL COLLECTED</small><b>${GI.fmt(GI.S.stats.mpEarned || 0)}</b></div>${misTab === 'daily' ? '<div><small>RESET IN</small><b id="mis-reset">--:--:--</b></div>' : ''}</div></div>`;
    if (misTab === 'games') return head + (GI.gamesHTML ? GI.gamesHTML() : '');
    if (misTab === 'quests') {
      const st = D.QUESTS.map((g, i) => { const l = qLv()[g.id] || 0; return { g, i, l, rdy: l < g.goals.length && qVal(g) >= g.goals[l], fin: l >= g.goals.length }; })
        .sort((x, y) => (x.fin - y.fin) || (y.rdy - x.rdy) || (x.i - y.i));
      return head + st.map(({ g, l, rdy, fin }) => {
        const n = g.goals.length, v = qVal(g), total = g.pts.reduce((x, y) => x + y, 0);
        if (fin) return `<div class="mis-done"><i>✓</i><span>${g.n}</span><em>${GI.fmt(total)} MERITS</em></div>`;
        const goal = g.goals[l], prog = Math.min(v, goal);
        const pips = g.goals.map((_, k) => `<i class="${k < l ? 'on' : k === l && rdy ? 'rdy' : ''}"></i>`).join('');
        return `<div class="card mis-card ${rdy ? 'ready' : ''}"><div class="mis-top"><h3>${g.n} ${roman(l + 1)}</h3><span class="chip amber">${GI.fmt(g.pts[l])} MERITS</span></div>
          <div class="sub">${g.d(goal)}</div>
          ${GI.bar((prog / goal) * 100, rdy ? 'good' : 'cyan', GI.fmt(prog) + ' / ' + GI.fmt(goal))}
          <div class="q-pips">${pips}<b>${l} / ${n}</b></div>
          ${GI.btn(rdy ? 'CLAIM +' + GI.fmt(g.pts[l]) : 'CLAIM', 'quest.claim', { cls: 'sm primary block', data: { id: g.id }, off: !rdy })}</div>`;
      }).join('');
    }
    const ds = D.MISSIONS.map((x, i) => { const prog = Math.min(m.prog[x.id] || 0, x.goal); return { x, i, prog, got: !!m.claimed[x.id], rdy: prog >= x.goal && !m.claimed[x.id] }; })
      .sort((a, b) => (a.got - b.got) || (b.rdy - a.rdy) || (a.i - b.i));
    const rows = ds.map(({ x, prog, got, rdy }) => {
      if (got) return `<div class="mis-done"><i>✓</i><span>${x.n}</span><em>${rewTxt(x.rew)}</em></div>`;
      return `<div class="card mis-card ${rdy ? 'ready' : ''}"><div class="mis-top"><h3>${x.n}</h3><span class="chip amber">${rewTxt(x.rew)}</span></div>
        ${GI.bar((prog / x.goal) * 100, rdy ? 'good' : 'cyan', GI.fmt(prog) + ' / ' + GI.fmt(x.goal))}
        ${GI.btn(rdy ? 'CLAIM +' + rewTxt(x.rew) : 'CLAIM', 'mis.claim', { cls: 'sm primary block', data: { id: x.id }, off: !rdy })}</div>`;
    }).join('');
    return head + rows;
  };
  GI.on('mis.tab', (el) => { misTab = el.dataset.id; GI.modal.refresh(); });
  GI.on('quest.claim', (el) => {
    const g = D.QUESTS.find((x) => x.id === el.dataset.id);
    if (!g) return;
    const lv = qLv(), l = lv[g.id] || 0;
    if (l >= g.goals.length || qVal(g) < g.goals[l]) return;
    lv[g.id] = l + 1;
    C.giveReward({ mp: g.pts[l] }, 'Quest: ' + g.n);
    GI.tg.haptic('success');
    GI.save();
    C.ref();
    GI.rewardScreen({ title: g.n + ' ' + roman(l + 1), quick: true, art: `<img class="cap-img" src="${GI.IMG.rw_mp}" alt="" draggable="false">`, items: [{ icon: GI.curIcon('mp'), txt: '+' + GI.fmt(g.pts[l]) }], onClose: () => { if (GI.modal.refresh) GI.modal.refresh(); } });
  });
  GI.on('home.missions', () => { GI.modal.open('missions', 'MISSIONS', C.missionsHTML); C.liveModal(); });
  GI.on('mis.claim', (el) => {
    const m = GI.S.missions, x = D.MISSIONS.find((q) => q.id === el.dataset.id);
    if (!x || m.claimed[x.id] || (m.prog[x.id] || 0) < x.goal) return;
    m.claimed[x.id] = true;
    C.giveReward(x.rew, 'Mission: ' + x.n);
    GI.tg.haptic('success');
    C.ref();
    GI.rewardScreen({ title: 'MISSION COMPLETE!', quick: true, art: `<img class="cap-img" src="${GI.IMG.rw_mp}" alt="" draggable="false">`, items: [{ icon: GI.curIcon('mp'), txt: '+' + GI.fmt(x.rew.mp || 0) }], sub: x.n, onClose: () => { if (GI.modal.refresh) GI.modal.refresh(); } });
  });
})();
