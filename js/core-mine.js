/* Logika kopalni i stałe balansu (bez DOM i bez interfejsu) – wydzielone z ui-cockpit.js.
   Interfejs używa tego przez GI.mineCore; ten plik da się później przenieść na serwer. */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const D = GI.D;
  const C = (GI.cockpit = GI.cockpit || {});

  /* ---------- Stałe balansu (kopalnia) ---------- */
  const MINE_SEC = 15 * 60;        // bazowy limit czasu wyprawy: 15 min (zegar rusza z pierwszą akcją)
  /* wytrzymałość działa w pełnych minutach: +1 min sesji za każdy pełny punkt (Labrador: 15 + 4 = 19 min przy wytrzymałości ~4.9) */
  const mineSecNow = () => MINE_SEC + Math.floor(GI.staminaCycle() + 1e-9) * 60;   // wytrzymałość bez mnożnika Scouta i bez klanu (sprawdzone: 4.935 -> 19 min)
  const MINE_CD = 24 * 3600;       // (nieużywane: wejście do kopalni raz na dobę, reset o 00:00 UTC)
  const MINE_REBUILD = 4 * 3600;   // odbudowa po zawaleniu: 4 h
  const MINE_LOCK = 72 * 3600;     // kontuzja (zawał bez wymaganych napraw): 72 h (wiki Labradora; przed 29.09.2026 było 48 h)
  const MINE_INVUL_COST = 100;     // koszt trybu Invulnerable (EMBERS)
  const MINE_ENTER_BY_TIER = [25, 50, 100, 200];   // opłata za wejście wg klasy lasera (Labrador: 30/60/120/240 Gold dla drewnianej/stalowej/tytanowej/diamentowej)
  const mineFee = () => { const sh = GI.equippedShip(); return MINE_ENTER_BY_TIER[GI.clamp(sh ? GI.rarIdx(sh.rar) : 0, 0, 3)]; };
  /* Typ kopalni jest jeden dla wszystkich i zmienia się raz na dobę o 00:00 UTC (gracz go nie wybiera) */
  const mineToday = () => { const d = Math.floor(Date.now() / 864e5); return MINE_VARIANTS[((Math.imul(d, 2654435761) >>> 0) >>> 8) % 3]; };
  C.MINE = { MINE_SEC, MINE_CD, MINE_REBUILD, MINE_LOCK, MINE_INVUL_COST };

  C.minePhase = function () {
    const m = GI.S.mine, now = Date.now();
    if (m.active) return 'active';
    if (now < m.lockUntil) return 'lock';
    if (now < m.rebuildUntil) return 'rebuild';
    if (now < m.cooldownUntil) return 'cooldown';
    return 'idle';
  };

  const MINE_ACT_SEC = 60;          // czas jednej akcji DIG / REPAIR
  const MINE_HEAL = 12;             // % integralności za jedną naprawę
  const MINE_CORIUM_PER_DIG = 0.08;     // CORIUM z jednego DIG (jedyne źródło CORIUM w grze)
  const MINE_RECOVER = 1;           // zawał: 100% łupu, gdy próg napraw spełniony, inaczej 0% (jak w grze referencyjnej)
  const MINE_VARIANTS = [           // kolor anomalii losowany przy wejściu
    { id: 'red', n: 'CRITICAL CORE (+30%)', mult: 1.3, dpr: 3 },
    { id: 'yellow', n: 'ACTIVE ANOMALY', mult: 1.0, dpr: 6 },
    { id: 'green', n: 'DORMANT ASTEROID', mult: 0.92, dpr: 18 }
  ];
  const mineMode = () => (GI.S.ui && GI.S.ui.mineMode === 'invul' ? 'invul' : 'regular');   // STANDARD BREACH / SHIELDED BREACH (wybór w oknie przed wejściem)
  /* Crystal Vein Hit: szansa na każdą akcję EXTRACT (1 min), rośnie z Sensor Sensitivity (a.lk = GI.luck() z chwili wejścia) */
  const VEIN_MULT = 2.5, VEIN_WEAR = 2;
  const veinChance = (a) => GI.clamp(0.03 + (a.lk || 0) * 0.0015, 0.03, 0.2);
  const mineDay = (key) => (GI.S.mine.stats.days[key] || { cr: 0, items: 0, runs: 0 });
  const mineVar = (a) => MINE_VARIANTS.find((v) => v.id === a.variant) || MINE_VARIANTS[1];

  C.wearMult = () => 1 - GI.clamp(GI.staminaPts() * 2 + GI.bonus('mineWear'), 0, 60) / 100;   // −1% za lvl Hull + węzeł Reinforced Drill
  C.repairCost = () => Math.ceil(300 * (1 + GI.S.sector * 0.12) * (1 - GI.clamp(GI.bonus('repair'), 0, 90) / 100));

  function canStart(type, at) {
    const a = GI.S.mine.active;
    if (!a || a.action) return false;
    const left = a.endsAt ? a.endsAt - at : Infinity;
    if (left < MINE_ACT_SEC * 1000) return false;
    return type === 'dig' ? true : a.mode !== 'invul' && GI.canPay('scrap', C.repairCost());
  }
  function canQueue(type) {
    const a = GI.S.mine.active;
    if (!a || !a.action) return false;
    return type === 'dig' ? true : a.mode !== 'invul' && GI.canPay('scrap', C.repairCost());
  }
  function startAction(type, at) {
    const a = GI.S.mine.active;
    if (type === 'repair' && !GI.spend('scrap', C.repairCost(), 'Anomaly Mine: repair')) return false;
    if (!a.endsAt) a.endsAt = at + (a.sec || MINE_SEC) * 1000;                  // zegar wyprawy rusza z pierwszą akcją
    a.action = { type, endsAt: at + MINE_ACT_SEC * 1000 };
    return true;
  }
  /* zwraca 'collapse', gdy kopalnia się zawaliła */
  function completeAction(a) {
    const S = GI.S, act = a.action, inv = a.mode === 'invul', v = mineVar(a);
    a.action = null;
    if (act.type === 'repair') { a.hp = Math.min(100, a.hp + MINE_HEAL); a.repaired++; S.stats.repairs = (S.stats.repairs || 0) + 1; return null; }
    const mult = (a.ym || GI.mineYield()) * (1 + S.sector * 0.12) * v.mult * (inv ? 0.6 : 1);   // a.ym: wydajność ze sprzętu i treningu, zamrożona przy wejściu
    /* Labrador (zmierzone): każdy DIG daje ~290 = część z łopaty (~18%, rozrzut ±10%, mnożona przez pomocników) + część z ostrzenia (~82%, stała:
       power / liczba akcji w wyprawie, np. 4509/19 = 237; w sumie power x dug / akcje) */
    const vein = Math.random() < veinChance(a), VM = vein ? VEIN_MULT : 1;
    let dShovel = MINE_CORIUM_PER_DIG * (a.hm || 1) * v.mult * (inv ? 0.6 : 1) * GI.rnd(0.9, 1.1);
    let dPower = (a.pwu || 0) * D.POWER_CORIUM / ((a.sec || MINE_SEC) / MINE_ACT_SEC) * (inv ? 0.6 : 1);
    dShovel *= VM; dPower *= VM;
    a.lastGain = dShovel + dPower;
    if (vein) { a.veins = (a.veins || 0) + 1; a.veinBonus = (a.veinBonus || 0) + a.lastGain * (1 - 1 / VM); a.vein = { at: act.endsAt, n: a.veins }; }
    a.loot.coriumS = +((a.loot.coriumS || 0) + dShovel).toFixed(5);
    a.loot.coriumP = +((a.loot.coriumP || 0) + dPower).toFixed(5);
    a.loot.corium = +((a.loot.corium || 0) + dShovel + dPower).toFixed(4);
    a.dug++;
    if (!inv) {
      a.hp -= (MINE_HEAL / v.dpr) * C.wearMult() * (vein ? VEIN_WEAR : 1);
      if (a.hp <= 0) { a.hp = 0; return 'collapse'; }
    }
    return null;
  }
  /* Postęp wyprawy do chwili `now` (też po powrocie z offline). true = coś się zmieniło */
  C.mineStep = function (now) {
    let a = GI.S.mine.active, changed = false;
    if (!a) return false;
    if (!a.variant) Object.assign(a, { variant: 'yellow', hp: a.dur || 100, dug: 0, repaired: 0, action: null, queued: null, repeat: null, endsAt: null });
    while (a.action && now >= a.action.endsAt) {
      const endedAt = a.action.endsAt;
      changed = true;
      if (completeAction(a) === 'collapse') { C.finishMine('collapse'); return true; }
      const next = a.queued || a.repeat;
      a.queued = null;
      if (next) {
        a.repeat = next;
        if (!(canStart(next, endedAt) && startAction(next, endedAt))) a.repeat = null;
      }
    }
    if (a.endsAt && now >= a.endsAt) { C.finishMine('timeout'); return true; }
    return changed;
  };


  GI.mineCore = { MINE_SEC, mineSecNow, MINE_CD, MINE_REBUILD, MINE_LOCK, MINE_INVUL_COST, MINE_ENTER_BY_TIER, mineFee, mineToday,
    MINE_ACT_SEC, MINE_HEAL, MINE_CORIUM_PER_DIG, MINE_RECOVER, MINE_VARIANTS, VEIN_MULT, veinChance, mineMode, mineDay, mineVar, canStart, canQueue, startAction, completeAction };
})();
