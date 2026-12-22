/* Dziennik testu (logika, bez interfejsu): dzienne salda i przepływy EMBERS / SCRAP / CORIUM.
   Dane trafiają do GI.S.journal; GI.journal.report() zwraca tekst do skopiowania. */
(function () {
  'use strict';
  const GI = window.GI, D = GI.D;
  const CURS = ['cr', 'scrap', 'corium'];

  GI.journal = {
    /* wpis na dziś (tworzy, jeśli brak) */
    today() {
      const S = GI.S;
      if (!S.journal) S.journal = { start: Date.now(), days: {} };
      const k = GI.dayKey();
      let d = S.journal.days[k];
      if (!d) {
        d = S.journal.days[k] = { earned: { cr: 0, scrap: 0, corium: 0 }, spent: { cr: 0, scrap: 0, corium: 0 }, mined: 0, collapses: 0, injuries: 0, saves: 0 };
      }
      return d;
    },
    /* wpływy/wydatki; wołane z GI.add / GI.spend */
    flow(cur, amt, note) {
      if (CURS.indexOf(cur) < 0 || !amt) return;
      const d = this.today();
      if (amt > 0) {
        d.earned[cur] += amt;
        if (cur === 'corium' && /mine/i.test(note || '')) d.mined += amt;
      } else d.spent[cur] += -amt;
    },
    event(kind) {
      const d = this.today();
      if (kind === 'collapse') d.collapses++;
      if (kind === 'injury') d.injuries++;
    },
    /* stan na koniec dnia (nadpisywany przy każdym zapisie) */
    snapshot() {
      const S = GI.S, d = this.today();
      d.end = { cr: Math.round(S.cr * 100) / 100, scrap: Math.round(S.scrap), corium: Math.round(S.corium * 100) / 100,
        cycles: S.stats.cycles, mines: S.stats.mines, level: S.sector + 1, meters: Math.round(S.lyTotal) };
      d.saves++;
    },
    report() {
      const S = GI.S, J = S.journal || { days: {}, start: Date.now() };
      const keys = Object.keys(J.days).sort();
      const f = (n, p) => (Math.round(n * (p ? 100 : 1)) / (p ? 100 : 1));
      const L = [];
      L.push('CORIUM RUSH – TEST STATS');
      L.push('Generated: ' + new Date().toISOString().replace('T', ' ').slice(0, 16) + ' | mode: ' + GI.mode() + ' | test days: ' + keys.length);
      L.push('Start: ' + D.START[GI.mode()].cr + ' EMBERS, ' + D.START[GI.mode()].scrap + ' SCRAP | POWER_CORIUM ' + D.POWER_CORIUM + ' | player level ' + (S.sector + 1));
      L.push('');
      L.push('Day | EMBERS end (+in/-out) | SCRAP end (+in/-out) | CORIUM end (+in/-out) | mined | collapses | cycles | mines | level');
      let prev = null;
      keys.forEach((k) => {
        const d = J.days[k], e = d.end || {};
        const cyc = prev && prev.cycles != null && e.cycles != null ? e.cycles - prev.cycles : (e.cycles || 0);
        const mn = prev && prev.mines != null && e.mines != null ? e.mines - prev.mines : (e.mines || 0);
        L.push([k,
          (e.cr != null ? e.cr : '?') + ' (+' + f(d.earned.cr, 1) + '/-' + f(d.spent.cr, 1) + ')',
          (e.scrap != null ? e.scrap : '?') + ' (+' + f(d.earned.scrap) + '/-' + f(d.spent.scrap) + ')',
          (e.corium != null ? e.corium : '?') + ' (+' + f(d.earned.corium, 1) + '/-' + f(d.spent.corium, 1) + ')',
          f(d.mined, 1), d.collapses + (d.injuries ? ' (injuries ' + d.injuries + ')' : ''), cyc, mn, e.level != null ? e.level : '?'].join(' | '));
        if (d.end) prev = d.end;
      });
      const t = keys.reduce((a, k) => { const d = J.days[k]; a.m += d.mined; a.c += d.collapses; a.sp += d.spent.corium; return a; }, { m: 0, c: 0, sp: 0 });
      L.push('');
      L.push('TOTAL: CORIUM mined ' + f(t.m, 1) + ', CORIUM spent ' + f(t.sp, 1) + ', collapses ' + t.c + ', cycles ' + S.stats.cycles + ', mine runs ' + S.stats.mines);
      return L.join('\n');
    }
  };

  /* podpięcie pod waluty i zapis (opakowanie, bez zmiany logiki gry) */
  const add = GI.add, spend = GI.spend, save = GI.save;
  GI.add = function (cur, amt, note, silent) {
    const r = add.apply(this, arguments);
    try { GI.journal.flow(cur, amt, note); } catch (e) { /* dziennik nie może psuć gry */ }
    return r;
  };
  GI.spend = function (cur, amt, note) {
    const r = spend.apply(this, arguments);
    if (r) { try { GI.journal.flow(cur, -Math.ceil(amt), note); } catch (e) { /* j.w. */ } }
    return r;
  };
  GI.save = function () {
    try { GI.journal.snapshot(); } catch (e) { /* j.w. */ }
    return save.apply(this, arguments);
  };
})();
