/* =========================================================
   state.js – stan gry, formatowanie, zapis/odczyt localStorage,
   postęp offline, bezpieczny wrapper Telegram.WebApp, waluty + log
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const D = GI.D;
  const KEY = 'coriumrush.save.v1';
  const OLD_KEY = 'graidle.save.v1';   // stara nazwa zapisu (migracja)

  /* ---------- Narzędzia ---------- */
  GI.now = () => Date.now();
  GI.rnd = (a, b) => a + Math.random() * (b - a);
  GI.rndInt = (a, b) => Math.floor(GI.rnd(a, b + 1));
  GI.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  GI.chance = (p) => Math.random() < p;
  GI.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  GI.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  GI.serial = () => '#' + Math.random().toString(36).slice(2, 8).toUpperCase();
  GI.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  GI.dayKey = (ts) => {
    const d = new Date(ts || Date.now());
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  GI.fmtCr = (n) => { n = Number(n) || 0; return Number.isInteger(n) || Math.abs(n) >= 100 ? GI.fmt(n) : (Math.floor(n * 100 + 1e-6) / 100).toFixed(2).replace(/\.?0+$/, ''); };
  GI.fmt = function (n, dec) {
    n = Number(n) || 0;
    const a = Math.abs(n);
    const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
    for (const [v, s] of u) {
      if (a >= v) return (n / v).toFixed(a >= v * 100 ? 0 : a >= v * 10 ? 1 : 2).replace(/\.?0+$/, '') + s;
    }
    return dec ? n.toFixed(dec) : String(Math.floor(n));
  };
  GI.fmtTime = function (sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const p = (x) => String(x).padStart(2, '0');
    return h > 0 ? `${p(h)}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
  };
  GI.fmtDate = (ts) => {
    const d = new Date(ts);
    const p = (x) => String(x).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };

  /* ---------- Telegram (bezpieczny wrapper) ---------- */
  GI.tg = {
    app: () => window.Telegram?.WebApp || null,
    init() {
      try {
        const w = this.app();
        if (!w) return;
        w.ready();
        w.expand();
        w.setHeaderColor?.('#02040a');
        w.setBackgroundColor?.('#02040a');
      } catch (e) { /* tryb przeglądarki */ }
    },
    user: () => window.Telegram?.WebApp?.initDataUnsafe?.user || null,
    name: () => window.Telegram?.WebApp?.initDataUnsafe?.user?.username || 'CMDR_PILOT',
    haptic(kind) {
      try {
        const h = window.Telegram?.WebApp?.HapticFeedback;
        if (!h || (GI.S && GI.S.set && GI.S.set.haptic === false)) return;
        if (kind === 'success' || kind === 'error' || kind === 'warning') h.notificationOccurred(kind);
        else if (kind === 'select') h.selectionChanged();
        else h.impactOccurred(kind || 'light');
      } catch (e) { /* ignoruj */ }
    }
  };

  /* ---------- Stan domyślny ---------- */
  GI.mode = () => { try { const m = localStorage.getItem('coriumrush.mode') || localStorage.getItem('graidle.mode'); return m === 'test' ? 'test' : 'normal'; } catch (e) { return 'normal'; } };   // domyślnie tryb normalny (start 5 EMBERS)
  GI.setMode = (m) => { try { localStorage.setItem('coriumrush.mode', m === 'test' ? 'test' : 'normal'); } catch (e) { /* ignoruj */ } };
  GI.defaultState = function () {
    const t = Date.now();
    return {
      v: 1, created: t, lastTs: t,
      cr: D.START[GI.mode()].cr, scrap: D.START[GI.mode()].scrap, corium: 0,
      sector: 0, ly: 0, lyTotal: 0,
      fsd: { until: 0, cd: 0 },
      train: { scan: 0, luck: 0, hull: 0 },
      trainI: { scan: 0, luck: 0, hull: 0 },
      prof: {
        exp: { scout: 0, enchanter: 0, blacksmith: 0 },
        nodes: { scout: [0, 0, 0], enchanter: [0, 0, 0], blacksmith: [0, 0, 0] },
        resets: {}
      },
      ach: {},
      stats: { clicks: 0, cycles: 0, scrapEarned: 0, lyTotal: 0, crEarned: 0, mines: 0, crafts: 0, enchants: 0, fsd: 0, buys: 0, repairs: 0, expeds: 0, splits: 0, fuses: 0 },
      cycle: { state: 'idle', start: 0, end: 0, dur: 0, lastEnd: 0 },
      items: [],
      shop: { items: null, refreshAt: 0, mode: 'buy' },
      owned: { skin: ['std'], bg: ['deep'], frame: ['none'] },
      cur: { skin: 'std', bg: 'deep', frame: 'none' },
      journal: { start: Date.now(), days: {} },
      buffs: [], vip: 0,
      mine: {
        cooldownUntil: 0, lockUntil: 0, rebuildUntil: 0, active: null,
        stats: { days: {}, total: { cr: 0, items: 0, runs: 0 } }
      },
      exped: { cd: [], active: null, runs: 0 },
      caps: { wooden: 0 }, capNext: 0, mp: 0,
      beacon: { last: 0, streak: 0 },
      set: { haptic: true, tut: false },
      games: { spinDay: '', mem: null },
      missions: { day: '', prog: {}, claimed: {} },
      hist: [],
      wallet: { connected: false, addr: '', test: true },
      refs: { code: '', friends: [], comm: [] },
      stakes: [],
      introSeen: false,   // ekran wprowadzający (fabuła) obejrzany
      onboardStep: 0, onboardReady: false,   // CAPTAIN'S PROTOCOL: kroki 0-5, 6 = ukończony (karta ukryta); Ready = cel bieżącej misji spełniony, czeka na CLAIM
      ui: {}
    };
  };

  function merge(base, src) {
    if (Array.isArray(base) || typeof base !== 'object' || base === null) return src === undefined ? base : src;
    const out = {};
    for (const k of Object.keys(base)) out[k] = merge(base[k], src && src[k]);
    if (src && typeof src === 'object') for (const k of Object.keys(src)) if (!(k in out)) out[k] = src[k];
    return out;
  }

  /* ---------- Zapis / odczyt ---------- */
  GI.save = function () {
    try {
      GI.S.lastTs = Date.now();
      localStorage.setItem(KEY, JSON.stringify(GI.S));
    } catch (e) { /* pełny storage / tryb prywatny */ }
  };
  GI.load = function () {
    let data = null;
    try {
      let raw = localStorage.getItem(KEY);
      if (!raw) {
        const old = localStorage.getItem(OLD_KEY);   // zapis sprzed zmiany nazwy: ARX -> CORIUM
        if (old) { raw = old.replace(/"arx"/g, '"corium"').replace(/"arx(S|P)"/g, '"corium$1"'); localStorage.setItem(KEY, raw); }
      }
      data = JSON.parse(raw || 'null');
    } catch (e) { data = null; }
    GI.S = data ? merge(GI.defaultState(), data) : GI.defaultState();
    /* migracja: zapis sprzed samouczka z jakimkolwiek postępem nie dostaje onboardingu od zera */
    if (data && data.onboardStep === undefined) {
      const q = GI.S, prog = ((q.stats && q.stats.cycles) || 0) >= 1 || (q.corium || 0) > 0 || ((q.mine && q.mine.stats && q.mine.stats.total && q.mine.stats.total.corium) || 0) > 0 || (q.sector || 0) > 0;
      if (prog) q.onboardStep = 6;
    }
    GI.isNew = !data;
    return GI.S;
  };
  GI.reset = function () {
    try { localStorage.removeItem(KEY); localStorage.removeItem(OLD_KEY); } catch (e) { /* ignoruj */ }
    GI.S = GI.defaultState();
    GI.isNew = true;
    GI.initWorld?.();
  };

  /* ---------- Waluty + dziennik transakcji ---------- */
  GI.log = function (cur, amt, note) {
    const S = GI.S;
    S.hist.unshift({ t: Date.now(), cur, amt, note, bal: S[cur] });
    if (S.hist.length > 300) S.hist.length = 300;
  };
  /* silent=true: bez wpisu w historii (np. pasywny przychód) */
  /* CORIUM spoza kopalni (nagrody, bonusy) serwer nie liczy jako "wykopane". Wydatki najpierw pokrywa się z niego (cFree), dopiero reszta zmniejsza kwotę do wypłaty. */
  const MINED_NOTE = /^(Anomaly Mine: CORIUM mined|Sector Anomaly: cargo secured)$/;
  GI.cFreeInit = function () {
    const S = GI.S;
    if (S.cFree === undefined) { const m = (S.mine && S.mine.stats && S.mine.stats.total && S.mine.stats.total.corium) || 0; S.cFree = Math.max(0, S.corium + (S.cSpent || 0) - m - (S.sBank || 0)); }   // stare zapisy: szacunek (lekko zaniżony = ostrożny)
    return S.cFree;
  };
  GI.add = function (cur, amt, note, silent) {
    const S = GI.S;
    if (cur === 'corium') { GI.cFreeInit(); if (amt > 0 && !MINED_NOTE.test(note || '')) S.cFree += amt; }
    S[cur] += amt;
    if (cur === 'cr' && amt > 0) S.stats.crEarned += amt;
    if (cur === 'scrap' && amt > 0) S.stats.scrapEarned += amt;
    if (!silent) GI.log(cur, amt, note || 'Operation');
    GI.refreshTop?.();
  };
  GI.curName = (cur) => (cur === 'corium' ? 'CORIUM' : cur === 'cr' ? 'EMBERS' : String(cur).toUpperCase());   // nazwa wyświetlana (klucz w zapisie nadal 'corium')
  GI.canPay = (cur, amt) => GI.S[cur] + 1e-9 >= amt;
  GI.spend = function (cur, amt, note) {
    amt = Math.ceil(amt);
    if (!GI.canPay(cur, amt)) {
      GI.toast?.('Not enough ' + GI.curName(cur), 'err');
      GI.tg.haptic('error');
      return false;
    }
    GI.S[cur] -= amt;
    if (cur === 'corium') GI.S.cSpent = (GI.S.cSpent || 0) + amt;   // licznik dla serwera (wypłaty testnet)
    GI.log(cur, -amt, note || 'Purchase');
    GI.refreshTop?.();
    return true;
  };

  /* ---------- Postęp: dystans, sektory, EXP, ranga ---------- */
  GI.addExp = function (prof, n) {
    GI.S.prof.exp[prof] = (GI.S.prof.exp[prof] || 0) + n;
  };
  /* Głębokość (wiki „Копание ямы”): kopanie staje na dolnej granicy piętra, dopóki nie odbierzesz skrzyni (S.chest).
     Cykl w trakcie przerywa się wtedy od razu, a jego (częściowa) nagroda wypłaca się razem ze skrzynią. Zwraca realnie dodane metry. */
  GI.addLY = function (amt) {
    const S = GI.S;
    if (!(amt > 0) || S.chest) return 0;
    const room = Math.max(0, D.depthAt(S.sector + 1) - S.lyTotal);
    const hit = amt >= room - 1e-9;
    if (hit) amt = room;
    S.lyTotal += amt; S.stats.lyTotal = S.lyTotal;
    S.ly = S.lyTotal - D.depthAt(S.sector);
    if (hit) S.chest = { L: S.sector + 2, note: null };
    return amt;
  };
  GI.CHEST_M = { chest_lvl: 17.5, rw_d1: 20, rw_d7: 6.39, rw_d56: 1.39 };
  GI.chestArt = function (key) {
    const IM = GI.IMG || {}, m = GI.CHEST_M[key] || 0, op = IM[key + '_open'];
    const art = IM[key] ? `<img class="cap-img" src="${IM[key]}" alt="" draggable="false">` : '';
    return { art, artOpen: op ? `<img class="cap-img chest-open" style="margin-top:-${m}%" src="${op}" alt="" draggable="false">` : null, pad: op ? Math.round(m * 2.1) + 8 : 0 };
  };
  GI.chestDialog = function () {
    const S = GI.S, ch = S.chest;
    if (!ch || !GI.dialog) return;
    const r = D.levelReward(ch.L), cn = ch.note;
    if (document.getElementById('reward')) return;
    const sc = r.scrap + (cn ? cn.scrap : 0), cr = r.cr + (cn ? cn.cr : 0);
    const ca = GI.IMG && GI.IMG.chest_lvl ? GI.chestArt('chest_lvl') : { art: GI.capsImg ? GI.capsImg({ id: 'gold' }) : '', artOpen: null, pad: 0 };
    GI.rewardScreen({
      title: 'SIGNAL CACHE OPENED!', confetti: true, btn: 'CLAIM & RELOCATE', art: ca.art, artOpen: ca.artOpen, pad: ca.pad,
      sub: `You reached <b>SECTOR ${ch.L}</b> (${GI.fmt(D.depthAt(ch.L - 1))} LY) — ${D.sectorName(ch.L - 1)}`,
      items: [{ icon: GI.curIcon('scrap'), txt: 'x' + GI.fmtCr(sc) }, { icon: GI.curIcon('cr'), txt: 'x' + GI.fmtCr(cr) }].concat(cn ? [{ icon: GI.icon('star'), txt: '+1 EXP' }] : []),
      onClose: GI.claimChest
    });
  };
  GI.claimChest = function () {
    const S = GI.S, ch = S.chest;
    if (!ch) return;
    S.sector++;
    const r = D.levelReward(S.sector + 1);
    GI.add('scrap', r.scrap, 'Sector reward: ' + (S.sector + 1));
    GI.add('cr', r.cr, 'Sector reward: ' + (S.sector + 1));
    if (ch.note) {
      GI.add('scrap', ch.note.scrap, 'Scan reward'); GI.add('cr', ch.note.cr, 'Scan reward');
      S.stats.cycles++; GI.missionProg('cycle', 1); GI.addExp('scout', 1);
    }
    S.chest = null;
    S.ly = S.lyTotal - D.depthAt(S.sector);
    GI.tg.haptic('success');
    GI.save();
    GI.cockpit && GI.cockpit.ref();
  };
  GI.rank = function () {
    let r = D.RANKS[0];
    for (const k of D.RANKS) if (GI.S.lyTotal >= k.ly) r = k;
    return r;
  };

  /* ---------- Misje dobowe (reset o północy lokalnej) ---------- */
  GI.missionRoll = function () {
    const m = GI.S.missions, k = GI.dayKey();
    if (m.day !== k) { m.day = k; m.prog = {}; m.claimed = {}; }
    if (!m.prog.login) m.prog.login = 1;   // misja „Log in” jest zaliczona od razu
  };
  GI.missionProg = function (id, n) {
    GI.missionRoll();
    GI.S.missions.prog[id] = (GI.S.missions.prog[id] || 0) + (n || 1);
  };

  /* ---------- Postęp offline (50% wydajności, max 8 h) ---------- */
  GI.applyOffline = function () {         // cykle liczą się po znacznikach czasu, nie ma pasywnego przychodu
    GI.S.lastTs = Date.now();
    return null;
  };
})();
