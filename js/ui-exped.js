/* =========================================================
   ui-exped.js – Salvage Ops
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
    { id: 'neb', n: 'DEBRIS FIELD', diff: 'EASY', icon: 'scan', min: 5, ok: 90, scrap: [1, 500], cr: [0, 8], k: 1.13, w: [100, 0, 0, 0], inst: 0.5, exp: 1,
      d: 'Low-orbit asteroid belt littered with old mining probes. Safe salvage run for Scrap and basic Tier I Mods.', tier: 'Mods Tier I', l: 'Old mining probes still blink their dead beacons here.' },
    { id: 'ast', n: 'ISOTOPE DRIFT', diff: 'MEDIUM', icon: 'mine', min: 7, ok: 60, scrap: [100, 500], cr: [4, 8], k: 0.65, w: [60, 40, 0, 0], inst: 0.75, exp: 1,
      d: 'High-radiation cloud left by a ruptured reactor core. Requires reinforced shielding; yields Tier I–II Mods and Data Fragments.', tier: 'Mods up to Tier II', l: 'The ruptured core left a glow that never fades. Bring shielding.' },
    { id: 'der', n: 'MELTDOWN HULK', diff: 'HARD', icon: 'skull', min: 10, ok: 30, scrap: [200, 1000], cr: [8, 20], k: 1.0, w: [50, 35, 15, 0], inst: 1, exp: 1,
      d: 'Unstable, half-melted research cruiser drifting near a Corium anomaly. High failure risk, yields rare Mods up to Tier III.', tier: 'Mods up to Tier III', l: 'A research cruiser caught in the first meltdown. Something inside is still warm.' }
  ];
  E.DEST = DEST;
  E.lv3Factor = (l) => Math.min(1, Math.pow(Math.max(0, l) / 45, 5));   // gładko: 10 -> 0.05%, 20 -> 1.7%, 30 -> 13%, 40 -> 55%, 46+ -> 100%
  /* Szansa na mod w UDANEJ wyprawie (labr.my, analiza 14.10.2026, 21 642 udane wyprawy, 5 653 mody = 26% średnio):
     luck 0-9: Jezioro 7.7%, Las 4.4%, Góry 6.8%. Dopasowanie: liniowo ~3.2% + 0.9 pkt proc. na punkt Luck (zgadza się ze średnią 26% i z przykładem ~60% przy wysokim Luck z wiki),
     skalowane lokacją (k = udział względem Gór). Zakresy luck 10+ na labr.my są płatne, więc to dopasowanie, nie dane. */
  E.runeChance = (d, luck) => Math.min(0.75, Math.max(0, 0.032 + 0.009 * luck) * d.k);
  /* Blokada wypraw wg sektora: zwraca numer SECTOR wymagany do odblokowania lub 0, gdy cel jest dostępny */
  E.lockSector = (d) => { const need = (D.EXP_UNLOCK || {})[d.id] || 0; return GI.S.sector >= need ? 0 : need + 1; };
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
  E.canLaunch = () => { const x = GI.S.exped; return !x.active && E.tries() > 0 && C.minePhase() !== 'active' && !((GI.S.secBusy || 0) > Date.now()) && GI.S.cycle.state === 'idle'; };

  E.html = function () {
    const S = GI.S, x = S.exped, now = Date.now(), a = x.active;
    const top = `<div class="card"><div class="kv"><span>ATTEMPTS</span><b>${E.tries()} / ${MAX_TRIES}</b></div>
      ${E.tries() < MAX_TRIES ? `<div class="kv"><span>RECHARGE</span><b id="exp-reset">${(GI.S.exped.cd || []).filter((t) => t > now).sort((x, y) => x - y).map((t) => GI.fmtTime((t - now) / 1000)).join(' | ')}</b></div>` : '<div class="sub">Each attempt comes back 12 h after you use it.</div>'}</div>`;
    let body = '';
    if (a) {
      const d = dest(a.dest), left = (a.endsAt - now) / 1000, pct = (1 - left / (d.min * 60)) * 100;
      body = `<div class="card"><div class="exp-banner"><img src="${GI.IMG['exp_' + d.id]}" alt=""></div><h3>${d.n}</h3>
        <div class="kv"><span>${left > 0 ? 'SHUTTLE DEPLOYED' : 'SHUTTLE RETURNED'}</span><b id="exp-left">${left > 0 ? mmss(left) : 'READY'}</b></div>
        <div id="exp-bar" data-total="${d.min * 60}">${GI.bar(pct, left > 0 ? 'cyan' : 'good')}</div>
        <div class="sub">Your ship is busy: the Corium Anomaly and other salvage ops are unavailable.</div>
        <div class="btn-row">${left > 0
          ? GI.btn('COMPLETE INSTANTLY ' + GI.cur('corium', String(instCost(d))), 'exp.skip', { cls: 'cyan', icon: 'bolt', off: !GI.canPay('corium', instCost(d)) })
          : GI.btn('CLAIM', 'exp.claim', { cls: 'primary', icon: 'gift' })}</div></div>`;
    } else {
      const f = fee(), inMine = C.minePhase() === 'active' || (S.secBusy || 0) > Date.now(), inCycle = S.cycle.state !== 'idle';
      body = (inMine ? '<div class="card"><p class="dlg-text">You are inside the Corium Anomaly. Leave it first to deploy a shuttle.</p></div>' : inCycle ? '<div class="card"><p class="dlg-text">A deep space scan is in progress (or waiting to be retrieved). Finish it first to deploy a shuttle.</p></div>' : '') +
        DEST.map((d) => {
          const lk = E.lockSector(d), can = !lk && E.tries() > 0 && !inMine && !inCycle && GI.canPay('scrap', f), m = sm();
          return `<div class="card exp-card${lk ? ' exp-locked' : ''}"><div class="exp-banner"><img src="${GI.IMG['exp_' + d.id]}" alt=""><span>${d.diff}</span></div><h3>${GI.icon(d.icon)} ${d.n}</h3>
          <p class="sub">Salvage Op — ${d.diff}. ${d.d}</p><p class="sub exp-lore">${d.l}</p>
          <div class="kv"><span>Success chance</span><b>${d.ok}%${bonus() ? ' + ' + bonus() + '%' : ''}</b></div>
          <div class="kv"><span>Reward (SCRAP)</span><b>${range(d.scrap, m)}</b></div>
          <div class="kv"><span>Reward (EMBERS)</span><b>${d.cr[0]}–${d.cr[1]}</b></div>
          <div class="kv"><span>Finds (random)</span><b>${d.tier}</b></div>
          <div class="kv"><span>Mod drop (Sensor Sensitivity helps)</span><b>${GI.canMine() ? Math.round(E.runeChance(d, GI.luckPts()) * 100) + '%' : 'needs a real laser'}</b></div>
          <div class="kv"><span>Duration</span><b>${d.min} MIN</b></div>
          ${lk ? `<div class="exp-lock">${GI.icon('lock')}<b>LOCKED — REACH SECTOR ${lk}</b><small>You are in SECTOR ${GI.S.sector + 1}. Keep running Deep Space Scans to unlock.</small></div>` : `<div class="btn-row">${GI.btn('DEPLOY SHUTTLE ' + GI.cur('scrap', f), 'exp.go', { cls: 'primary', data: { id: d.id }, off: !can })}</div>`}</div>`;
        }).join('');
    }
    return `${top}${body}<div class="btn-row">${GI.btn('RULES', 'exp.info', { cls: 'ghost', icon: 'info' })}</div>`;
  };

  GI.on('home.exped', () => {
    E.fixWindow(Date.now());
    GI.modal.open('exped', 'SALVAGE OPS', E.html);
  });
  GI.on('exp.info', () => GI.info('SALVAGE OPS – RULES', `<ul>
    <li>You have <b>${MAX_TRIES} attempts</b>. Each attempt comes back <b>12 h</b> after you use it.</li>
    <li>Mods can only be found with a <b>real laser</b> equipped when you launch (the Basic Laser finds none). Your total Sensor Sensitivity decides how often.</li>
    <li>While an expedition runs, the ship is <b>busy</b>: no deep space scan, no Corium Anomaly and no second expedition. It keeps running with the game closed.</li>
    <li>The start fee is paid in SCRAP. If the expedition <b>fails</b> (SIGNAL LOST), the fee is lost and you get no loot, but you always recover <b>1 Data Fragment</b> from the wreck's black box. On success you get SCRAP, a few EMBERS and sometimes a mod (mods come only from expeditions and the store).</li>
    <li>Harder targets unlock as you progress: <b>ISOTOPE DRIFT</b> from SECTOR 3, <b>MELTDOWN HULK</b> from SECTOR 6 (your sector grows with Deep Space Scans).</li>
    <li>Harder targets give more, but the success chance is lower. Scout Intuition and the Explorer achievement add to the success chance.</li>
    <li><b>COMPLETE INSTANTLY</b> skips the waiting for CORIUM.</li>
    <li>Every expedition gives 1 Scout EXP, whatever the outcome.</li></ul>`));

  GI.on('exp.go', (el) => {
    const x = GI.S.exped, d = dest(el.dataset.id);
    if (GI.cycle.asleep()) { GI.toast('Your commander is in hibernation – finish one deep space scan to wake up', 'err'); return; }
    E.fixWindow(Date.now());
    if (E.lockSector(d)) { GI.toast('LOCKED — REACH SECTOR ' + E.lockSector(d), 'err'); GI.tg.haptic('error'); return; }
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
    GI.confirm('COMPLETE INSTANTLY', 'Finish the expedition now for ' + GI.cur('corium', String(instCost(d))) + '?', () => {
      if (!GI.spend('corium', instCost(d), 'Expedition: instant finish')) return;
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
    if (!ok) GI.giveItem(GI.genShard(1));   // pocieszenie: czarna skrzynka wraku zawsze daje 1 Data Fragment
    GI.addExp('scout', d.exp);
    GI.S.stats.expeds = (GI.S.stats.expeds || 0) + 1;
    x.active = null; x.runs++;
    GI.tg.haptic(ok ? 'success' : 'error');
    GI.save();
    C.ref();
    /* ekran wyniku: baner celu, kafelki łupu, PD Zwiadowcy */
    const ic = (h) => `<div class="rw-ic">${h}</div>`;
    const boxes = [];
    const box = (icon, txt, cls) => boxes.push({ icon, txt, cls });
    if (ok) {
      if (scrap > 0) box(GI.curIcon('scrap'), 'x' + GI.fmt(scrap));
      if (cr > 0) box(GI.curIcon('cr'), 'x' + GI.fmt(cr));
      for (const it of items) box(GI.itemArt ? GI.itemArt(it) : '', GI.itemName(it));
    } else if (GI.IMG.item_shard) box(`<img src="${GI.IMG.item_shard}" alt="">`, '+1 DATA FRAGMENT');
    box(GI.icon('compass'), '+' + d.exp + ' EXP');
    const lore = d.l ? `<br><small>${d.l}</small>` : '';
    GI.rewardScreen({
      title: ok ? 'SALVAGE SECURED' : 'SIGNAL LOST — ABORTED',
      fx: ok ? 'sparks' : 'smoke',
      sub: ok
        ? d.n + (scrap + cr + items.length ? '' : ': nothing useful this time.') + lore
        : 'The shuttle lost contact with ' + d.n + '. The fee is lost, but the black box was recovered.',
      big: `<img class="exp-res-img${ok ? '' : ' fail'}" src="${GI.IMG['exp_' + d.id]}" alt="">`,
      items: boxes,
      btn: ok ? 'COLLECT' : 'OK'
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
