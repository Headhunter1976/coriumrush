/* =========================================================
   cycle.js – główny cykl 4 h (START → czekanie → CLAIM), zamiast klikania i pasywnego przychodu
   Cykl, Anomaly Mine i wyprawa wykluczają się wzajemnie (statek jest zajęty).
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const D = GI.D;
  const Y = (GI.cycle = {});

  Y.BASE_SEC = 3 * 3600;        // bazowa długość cyklu
  Y.SCRAP_PER_H = 10;           // SCRAP za godzinę (przed bonusami)
  Y.CR_PER_CYCLE = 0.03;         // EMBERS za bazowy cykl (rzadka waluta)
  Y.LY_PER_H = 10;              // LY za godzinę cyklu (postęp sektorów)
  Y.END_COST = 50;              // koszt END CYCLE (EMBERS)
  Y.END_CD = 24 * 3600;         // END CYCLE raz na 24 h

  Y.yieldMult = () => (1 + GI.bonus('cr') / 100);
  Y.speed = () => GI.speedPts();       // m/h; wzór z wiki Labradora w GI.speedPts
  Y.rate = () => Y.speed();          // głębokość w m/h = prędkość kopania (jak w Labradorze), naliczana na żywo w trakcie cyklu
  Y.dur = () => Math.round(Y.BASE_SEC + GI.staminaCycle() * D.MIN_PER_STAMINA * 60 + GI.bonus('endMin') * 60);
  /* SCRAP = 100 x metry (wiki: 100 kości/m na każdym piętrze); CR = złoto/m piętra x metry x (1 + 0.1 x luck) — luck dopasowany do danych Labradora */
  Y.reward = function (dur) {
    const v = Y.speed() * dur / 3600, f = GI.clamp(GI.S.sector, 0, 9);
    return {
      scrap: Math.round(100 * v * 100) / 100,
      cr: Math.max(0.01, Math.floor(D.GOLD_PER_M[f] * v * (1 + 0.1 * GI.luckPts()) * 100 + 1e-9) / 100),   // Labrador obcina do 2 miejsc (0.0958 -> 0.09)
      ly: 0
    };
  };
  Y.state = function () {
    const c = GI.S.cycle;
    if (c.state === 'run' && Date.now() >= c.end) return 'ready';
    return c.state;
  };
  /* Co blokuje start cyklu: 'mine' | 'exped' | null */
  Y.blocker = function () {
    const S = GI.S;
    if (S.chest) return 'chest';
    if (S.mine.active || (S.secBusy || 0) > Date.now()) return 'mine';
    if (S.exped && S.exped.active) return 'exped';
    return null;
  };
  /* LY rosną na żywo, dopóki cykl trwa (też po powrocie z offline: liczone od znaczników czasu) */
  Y.accrue = function (now) {
    const S = GI.S, c = S.cycle;
    if (c.state !== 'run' || S.chest) return;
    const upto = Math.min(now, c.end), from = c.ly0 || c.start;
    if (upto > from) {
      const got = GI.addLY(((upto - from) / 3600000) * (c.rate || Y.rate()));
      c.dug = (c.dug || 0) + got; c.ly0 = upto;
      if (S.chest) Y.cutByChest();
    }
  };
  /* Dotarcie do granicy piętra kończy cykl od razu: nagroda proporcjonalna do przekopanych metrów, wypłacana razem ze skrzynią */
  Y.cutByChest = function () {
    const S = GI.S, c = S.cycle;
    const full = (c.rate || Y.rate()) * c.dur / 3600, f = full > 0 ? GI.clamp((c.dug || 0) / full, 0, 1) : 0, rw = c.rw || Y.reward(c.dur);
    S.lastDig = Date.now();
    S.chest.note = { scrap: Math.round(rw.scrap * f * 100) / 100, cr: Math.floor(rw.cr * f * 100 + 1e-9) / 100 };
    S.cycle = { state: 'idle', start: 0, end: 0, dur: 0, lastEnd: c.lastEnd };
  };
  /* Autocykl (eliksir): po zakończeniu cyklu nagroda wpada sama i startuje następny, dopóki są zakolejkowane cykle; offline doliczane od momentu końca */
  Y.autoStep = function () {
    const S = GI.S;
    let guard = 0;
    while ((S.autoCyc || 0) > 0 && Y.state() === 'ready' && !S.chest && !S.mine.active && !(S.exped && S.exped.active) && guard++ < 50) {
      const endT = S.cycle.end;
      Y.claim();
      if (Y.state() !== 'idle' || S.chest) break;
      S.autoCyc--;
      const dur = Y.dur(), c = S.cycle;
      S.lastDig = endT;
      S.cycle = { state: 'run', start: endT, end: endT + dur * 1000, dur, lastEnd: c.lastEnd, ly0: endT, rate: Y.rate(), rw: Y.reward(dur) };
    }
  };
  /* Sen (wiki "Сон"): brak cyklu jamy > 24 h = hibernacja: brak wypraw i kopalni, wystarczy 1 cykl, by się obudzić */
  Y.asleep = function () {
    const S = GI.S, c = S.cycle;
    if (c.state === 'run') return false;
    if (!S.lastDig) S.lastDig = Date.now();
    const last = c.state === 'ready' ? Math.max(S.lastDig, c.end) : S.lastDig;
    return Date.now() - last > 24 * 3600000;
  };
  Y.endCdLeft = () => Math.max(0, (GI.S.cycle.lastEnd + Y.END_CD * 1000 - Date.now()) / 1000);

  const ref = () => GI.cockpit.ref();

  GI.on('cycle.main', () => {
    const S = GI.S, c = S.cycle, st = Y.state();
    if (st === 'ready') return Y.claim();
    if (st === 'run') { GI.toast('Scan in progress: ' + GI.fmtTime((c.end - Date.now()) / 1000) + ' left', 'amber'); return; }
    const b = Y.blocker();
    if (b) { GI.toast(b === 'chest' ? 'Claim the Signal Cache first' : b === 'mine' ? ((S.secBusy || 0) > Date.now() ? 'Finish your Sector Anomaly run first' : 'Leave the Anomaly Mine first') : 'Ship busy on an expedition', 'err'); return; }
    const dur = Y.dur(), now = Date.now();
    // nagroda jest liczona raz, przy starcie, ze statystyk założonego sprzętu i treningu, więc zmiana sprzętu w trakcie cyklu jej nie zmienia
    S.lastDig = now;
    S.cycle = { state: 'run', start: now, end: now + dur * 1000, dur, lastEnd: c.lastEnd, ly0: now, rate: Y.rate(), rw: Y.reward(dur) };
    GI.tg.haptic('success');
    ref();
  });

  Y.claim = function () {
    const S = GI.S;
    if (Y.state() !== 'ready') return;
    Y.accrue(Date.now());
    if (S.chest) { ref(); return; }     // cykl przerwany przez skrzynię piętra: nagroda przy jej odbiorze
    const r = S.cycle.rw || Y.reward(S.cycle.dur);
    GI.add('scrap', r.scrap, 'Scan reward');
    GI.add('cr', r.cr, 'Scan reward');
    S.stats.cycles++;
    GI.missionProg('cycle', 1);
    S.lastDig = Math.min(Date.now(), S.cycle.end);
    S.cycle = { state: 'idle', start: 0, end: 0, dur: 0, lastEnd: S.cycle.lastEnd };
    GI.tg.haptic('success');
    GI.save();
    ref();
    GI.addExp('scout', 1);
    GI.toast('Collected: ' + GI.fmt(r.scrap) + ' SCRAP, ' + GI.fmtCr(r.cr) + ' EMBERS, +1 EXP');
  };

  GI.on('cycle.end', () => {
    const S = GI.S;
    if (Y.state() !== 'run') return;
    Y.accrue(Date.now());
    const cd = Y.endCdLeft();
    if (cd > 0) { GI.toast('HYPER-PULSE available in ' + GI.fmtTime(cd), 'err'); return; }
    GI.confirm('HYPER-PULSE (24h)', `1 time per 24 h. Fire the Hyper-Pulse and finish this scan now? You can claim the full reward at once for ${GI.cur('cr', Y.END_COST)}.`, () => {
      if (Y.state() !== 'run' || !GI.spend('cr', Y.END_COST, 'End cycle')) return;
      const now = Date.now(), cy = S.cycle;
      Y.accrue(now);
      if (S.chest) return;        // doszliśmy do granicy piętra w trakcie: skrzynia przejęła cykl
      const rem = Math.max(0, (cy.end - now) / 3600000) * (cy.rate || Y.rate());
      cy.dug = (cy.dug || 0) + GI.addLY(rem); cy.ly0 = now;       // natychmiastowe zakończenie liczy też pozostałe metry cyklu
      if (S.chest) { cy.lastEnd = now; Y.cutByChest(); S.cycle.lastEnd = now; ref(); return; }
      cy.end = now;
      cy.lastEnd = now;
      ref();
    }, 'END');
  });
})();
