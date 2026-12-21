/* =========================================================
   ui-exped.js – Deep Space Expeditions
   2 próby na 12 h, jedna wyprawa naraz, nagrody: materiały, schematy, sprzęt
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const D = GI.D, C = GI.cockpit;
  const $ = (id) => document.getElementById(id);
  const E = (GI.exped = {});

  const MAX_TRIES = 2, WINDOW = 12 * 3600;
  /* Wzorowane na parametrach z gry referencyjnej: czas, trudność (szansa sukcesu), zakresy nagród */
  const DEST = [
    { id: 'neb', n: 'NEBULA DRIFT', diff: 'EASY', icon: 'scan', min: 5, ok: 90, scrap: [1, 500], cr: [0, 8], k: 1.13, w: [100, 0, 0, 0], inst: 400, exp: 1,
      d: 'A quiet scan of a gas cloud.', tier: 'Mods LEVEL I' },
    { id: 'ast', n: 'ASTEROID FIELD', diff: 'MEDIUM', icon: 'mine', min: 7, ok: 60, scrap: [100, 500], cr: [4, 8], k: 0.65, w: [60, 40, 0, 0], inst: 500, exp: 1,
      d: 'Prospecting in a dense belt.', tier: 'Mods up to LEVEL II' },
    { id: 'der', n: 'DERELICT STATION', diff: 'HARD', icon: 'skull', min: 10, ok: 30, scrap: [200, 1000], cr: [8, 20], k: 1.0, w: [50, 35, 15, 0], inst: 600, exp: 1,
      d: 'Salvage from a dead station. Risky.', tier: 'Mods up to LEVEL III' }
  ];
  E.DEST = DEST;
  E.lv3Factor = (l) => Math.min(1, Math.pow(Math.max(0, l) / 45, 5));   // gładko: 10 -> 0.05%, 20 -> 1.7%, 30 -> 13%, 40 -> 55%, 46+ -> 100%
  /* Szansa na mod w UDANEJ wyprawie (labr.my, analiza 14.10.2026, 21 642 udane wyprawy, 5 653 mody = 26% średnio):
     luck 0-9: Jezioro 7.7%, Las 4.4%, Góry 6.8%. Dopasowanie: liniowo ~3.2% + 0.9 pkt proc. na punkt Luck (zgadza się ze średnią 26% i z przykładem ~60% przy wysokim Luck z wiki),
     skalowane lokacją (k = udział względem Gór). Zakresy luck 10+ na labr.my są płatne, więc to dopasowanie, nie dane. */
  E.runeChance = (d, luck) => Math.min(0.75, Math.max(0, 0.032 + 0.009 * luck) * d.k);
  const dest = (id) => DEST.find((x) => x.id === id) || DEST[0];
  const sm = () => 1;                                              // wiki: zakresy nagród są stałe na każdym piętrze (bez skalowania)
  const fee = () => 10;                         // opłata startowa (SCRAP), taka sama dla wszystkich celów
  const instCost = (d) => d.inst;
  const bonus = () => +GI.clamp(GI.bonus('intu'), 0, 60).toFixed(2);   // Intuition (Scout) + osiągnięcie Explorer
  const chanceOf = (d) => Math.min(100, d.ok + bonus());
  const mmss = (sec) => GI.fmtTime(Math.max(0, Math.ceil(sec)));
  const range = (r, mul) => `${GI.fmt(Math.round(r[0] * mul))}–${GI.fmt(Math.round(r[1] * mul))}`;

  /* Każda próba ładuje się osobno: 12 h od jej użycia (x.cd = lista czasów powrotu prób) */
  E.fixWindow = function (now) {
    const x = GI.S.exped;
    if (!x.cd) x.cd = [];
    const n = x.cd.length;
    x.cd = x.cd.filter((t) => t > now);
    return x.cd.length !== n;
  };
  E.tries = () => { const x = GI.S.exped; return MAX_TRIES - (x.cd || []).filter((t) => t > Date.now()).length; };
  E.nextBack = () => Math.min.apply(null, (GI.S.exped.cd || []).filter((t) => t > Date.now()).concat([Infinity]));
  E.ready = () => { const a = GI.S.exped.active; return !!a && Date.now() >= a.endsAt; };
  E.busy = () => !!GI.S.exped.active;                              // statek zajęty wyprawą (blokuje kopalnię)
  E.canLaunch = () => { const x = GI.S.exped; return !x.active && E.tries() > 0 && C.minePhase() !== 'active' && GI.S.cycle.state === 'idle'; };

  E.html = function () {
    const S = GI.S, x = S.exped, now = Date.now(), a = x.active;
    const top = `<div class="card"><div class="kv"><span>ATTEMPTS</span><b>${E.tries()} / ${MAX_TRIES}</b></div>
      ${E.tries() < MAX_TRIES ? `<div class="kv"><span>RECHARGE</span><b id="exp-reset">${(GI.S.exped.cd || []).filter((t) => t > now).sort((x, y) => x - y).map((t) => GI.fmtTime((t - now) / 1000)).join(' | ')}</b></div>` : '<div class="sub">Each attempt comes back 12 h after you use it.</div>'}</div>`;
    let body = '';
    if (a) {
      const d = dest(a.dest), left = (a.endsAt - now) / 1000, pct = (1 - left / (d.min * 60)) * 100;
      body = `<div class="card"><div class="exp-banner"><img src="${GI.IMG['exp_' + d.id]}" alt=""></div><h3>${d.n}</h3>
        <div class="kv"><span>${left > 0 ? 'ON MISSION' : 'RETURNED'}</span><b id="exp-left">${left > 0 ? mmss(left) : 'READY'}</b></div>
        <div id="exp-bar" data-total="${d.min * 60}">${GI.bar(pct, left > 0 ? 'cyan' : 'good')}</div>
        <div class="sub">Your ship is busy: the Anomaly Mine and other expeditions are unavailable.</div>
        <div class="btn-row">${left > 0
          ? GI.btn('COMPLETE INSTANTLY ' + GI.cur('scrap', instCost(d)), 'exp.skip', { cls: 'cyan', icon: 'bolt', off: !GI.canPay('scrap', instCost(d)) })
          : GI.btn('CLAIM', 'exp.claim', { cls: 'primary', icon: 'gift' })}</div></div>`;
    } else {
      const f = fee(), inMine = C.minePhase() === 'active', inCycle = S.cycle.state !== 'idle';
      body = (inMine ? '<div class="card"><p class="dlg-text">You are inside the Anomaly Mine. Leave it first to start an expedition.</p></div>' : inCycle ? '<div class="card"><p class="dlg-text">A cycle is in progress (or waiting to be claimed). Finish it first to start an expedition.</p></div>' : '') +
        DEST.map((d) => {
          const can = E.tries() > 0 && !inMine && !inCycle && GI.canPay('scrap', f), m = sm();
          return `<div class="card exp-card"><div class="exp-banner"><img src="${GI.IMG['exp_' + d.id]}" alt=""><span>${d.diff}</span></div><h3>${GI.icon(d.icon)} ${d.n}</h3>
          <p class="sub">Expedition — ${d.diff}. ${d.d}</p>
          <div class="kv"><span>Success chance</span><b>${d.ok}%${bonus() ? ' + ' + bonus() + '%' : ''}</b></div>
          <div class="kv"><span>Reward (SCRAP)</span><b>${range(d.scrap, m)}</b></div>
          <div class="kv"><span>Reward (CR)</span><b>${d.cr[0]}–${d.cr[1]}</b></div>
          <div class="kv"><span>Finds (random)</span><b>${d.tier}</b></div>
          <div class="kv"><span>Mod drop (Luck helps)</span><b>${GI.canMine() ? Math.round(E.runeChance(d, GI.luckPts()) * 100) + '%' : 'needs a real laser'}</b></div>
          <div class="kv"><span>Duration</span><b>${d.min} MIN</b></div>
          <div class="btn-row">${GI.btn('START ' + GI.cur('scrap', f), 'exp.go', { cls: 'primary', data: { id: d.id }, off: !can })}</div></div>`;
        }).join('');
    }
    return `${top}${body}<div class="btn-row">${GI.btn('RULES', 'exp.info', { cls: 'ghost', icon: 'info' })}</div>`;
  };

  GI.on('home.exped', () => {
    E.fixWindow(Date.now());
    GI.modal.open('exped', 'EXPEDITIONS', E.html);
  });
  GI.on('exp.info', () => GI.info('EXPEDITIONS – RULES', `<ul>
    <li>You have <b>${MAX_TRIES} attempts</b>. Each attempt comes back <b>12 h</b> after you use it.</li>
    <li>Mods can only be found with a <b>real laser</b> equipped when you launch (the Basic Laser finds none). Your total Luck decides how often.</li>
    <li>While an expedition runs, the ship is <b>busy</b>: no cycle, no Anomaly Mine and no second expedition. It keeps running with the game closed.</li>
    <li>The start fee is paid in SCRAP. If the expedition <b>fails</b>, the fee is lost and you get nothing. On success you get SCRAP, a few CR and sometimes a mod (mods come only from expeditions and the store).</li>
    <li>Harder targets give more, but the success chance is lower. Scout Intuition and the Explorer achievement add to the success chance.</li>
    <li><b>COMPLETE INSTANTLY</b> skips the waiting for SCRAP.</li>
    <li>Every expedition gives 1 Scout EXP, whatever the outcome.</li></ul>`));

  GI.on('exp.go', (el) => {
    const x = GI.S.exped, d = dest(el.dataset.id);
    if (GI.cycle.asleep()) { GI.toast('Your commander is in hibernation – finish one mining cycle to wake up', 'err'); return; }
    E.fixWindow(Date.now());
    if (!E.canLaunch()) { C.ref(); return; }
    if (!GI.spend('scrap', fee(), 'Expedition: ' + d.n)) return;
    x.cd.push(Date.now() + WINDOW * 1000);
    x.active = { dest: d.id, startedAt: Date.now(), endsAt: Date.now() + d.min * 60000, ok: GI.chance(chanceOf(d) / 100), real: GI.canMine() };   // runy tylko, gdy w chwili startu założony jest prawdziwy laser
    GI.missionProg('exped', 1);
    GI.tg.haptic('success');
    C.ref();
  });

  GI.on('exp.skip', () => {
    const a = GI.S.exped.active;
    if (!a || Date.now() >= a.endsAt) { C.ref(); return; }
    const d = dest(a.dest);
    GI.confirm('COMPLETE INSTANTLY', 'Finish the expedition now for ' + GI.cur('scrap', instCost(d)) + '?', () => {
      if (!GI.spend('scrap', instCost(d), 'Expedition: instant finish')) return;
      a.endsAt = Date.now();
      C.ref();
    }, 'PAY');
  });

  GI.on('exp.claim', () => {
    const S = GI.S, x = S.exped, a = x.active;
    if (!a || Date.now() < a.endsAt) { C.ref(); return; }
    const d = dest(a.dest), items = [], m = sm(), ok = a.ok;
    let cr = 0, scrap = 0;
    if (ok) {
      scrap = Math.round(GI.rnd(d.scrap[0], d.scrap[1]) * m);
      cr = GI.rndInt(d.cr[0], d.cr[1]);   // zakres jak w grze referencyjnej (np. 0–8 w łatwej)
      if (a.real && GI.chance(E.runeChance(d, GI.luckPts()))) {
        /* wiki (Удача): progu nie ma, ale mod III poziomu przy luck < ~20 prawie nie wypada, zauważalnie od ~40; w zapisach graczy luck 23-67 (średnio ~46), rzadkie wyjątki przy 6-10 */
        const w = d.w.slice(); if (w[2] > 0) w[2] *= E.lv3Factor(GI.luckPts());
        const rn = GI.genItem('rune', GI.rollRarity(w)); items.push(rn); if (rn.rl === 1) GI.missionProg('ru1', 1);
      }
      if (scrap > 0) GI.add('scrap', scrap, 'Expedition: ' + d.n);
      if (cr > 0) GI.add('cr', cr, 'Expedition: ' + d.n);
      for (const it of items) GI.giveItem(it);
    }
    GI.addExp('scout', d.exp);
    GI.S.stats.expeds = (GI.S.stats.expeds || 0) + 1;
    x.active = null; x.runs++;
    GI.tg.haptic(ok ? 'success' : 'error');
    GI.save();
    C.ref();
    if (ok && !items.length && scrap + cr > 0) { GI.rewardScreen({ confetti: true, items: [{ icon: GI.curIcon('scrap'), txt: 'x' + GI.fmt(scrap) }, { icon: GI.curIcon('cr'), txt: 'x' + GI.fmt(cr) }] }); return; }
    GI.dialog({
      title: ok ? 'EXPEDITION SUCCESSFUL' : 'EXPEDITION FAILED',
      body: ok
        ? `<p class="dlg-text">${d.n}: ${scrap + cr + items.length ? GI.cur('scrap', scrap) + ' ' + GI.cur('cr', cr) + ' and ' + items.length + ' item(s).' : 'nothing useful this time.'}</p><div class="exp-grid">${items.map((it) => GI.itemCard(it)).join('')}</div>`
        : '<p class="dlg-text">The expedition found nothing and the fee is lost. Try again, or pick an easier target.</p>',
      buttons: [{ t: 'OK', cls: 'primary' }]
    });
  });

  /* Tick: odświeżanie liczników i kropka na pasku bocznym */
  let wasReady = false;
  E.tick = function () {
    const now = Date.now(), x = GI.S.exped;
    const reset = E.fixWindow(now), rd = E.ready();
    const open = GI.modal.id === 'exped';
    if (open) {
      if (reset || rd !== wasReady) GI.modal.refresh();
      else {
        if (x.active) {
          C.setTxt('exp-left', rd ? 'READY' : mmss((x.active.endsAt - now) / 1000));
          const eb = $('exp-bar'), fi = eb && eb.querySelector('i');
          if (fi) fi.style.width = Math.max(0, Math.min(100, (1 - (x.active.endsAt - now) / 1000 / +eb.dataset.total) * 100)) + '%';
        }
        if (E.nextBack() < Infinity) C.setTxt('exp-reset', (GI.S.exped.cd || []).filter((t) => t > now).sort((x, y) => x - y).map((t) => GI.fmtTime((t - now) / 1000)).join(' | '));
      }
    }
    wasReady = rd;
    const b = $('rb-exped');
    if (b) b.classList.toggle('ready', rd || E.canLaunch());
  };
  const baseTick = C.tick;
  C.tick = function () { baseTick(); E.tick(); };
})();
