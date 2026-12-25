/* =========================================================
   items.js – generator przedmiotów i schematów, bonusy (GI.calc),
   logika sklepu (BUY/SELL), craftu i enchantu. Bez DOM.
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const D = GI.D;
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

  GI.CAT_LABEL = { shovel: 'LASER', rune: 'MOD', scroll: 'KIT', crystal: 'SHARD', shard: 'FRAGMENT', skin: 'SKIN' };
  GI.rar = (i) => D.RAR[GI.clamp(i, 0, D.RAR.length - 1)];
  GI.rarIdx = (id) => Math.max(0, D.RAR.findIndex((r) => r.id === id));
  /* Poziom treningu = zwykły + INTENSIVE */
  GI.tstat = (id) => { const t = D.TRAIN.find((x) => x.id === id); return D.trainStat(t, GI.S.train[id] || 0, (GI.S.trainI && GI.S.trainI[id]) || 0); };
  /* Statystyki (punkty): trening + wyposażenie (pkt przedmiotu x0.5) */
  GI.runeSum = (it, k) => { let p = 0, f = 0; for (const r of (it.runes || [])) if (r && r.k === k) { const L = D.RUNE_LV[r.l - 1]; p += L.pct; f += L.flat; } return { p, f }; };
  /* Statystyka łopaty = baza (z ulepszeniem) x (1 + suma % run) + suma płaskich run */
  GI.shovelStat = (it, k) => { const b = GI.stat(it, k), r = GI.runeSum(it, k); return +(b * (1 + r.p / 100) + r.f).toFixed(2); };
  GI.itemPts = (k) => { let v = 0; for (const it of GI.S.items) if (it.eq && it.cat === 'shovel') v += GI.shovelStat(it, k); return v; };
  /* Prędkość (m/h), wzór z wiki Labradora:
     (Trening + Laser) x (1 + %Scout + %Osiągnięć + %Staking) + Laser x %Run + Stałe z run
     (Scout/osiągnięcia/staking nie mnożą run, a trening nie mnoży run) */
  GI.speedPts = (noElix) => {
    let base = 0, plus = 0, real = false;
    for (const it of GI.S.items) if (it.eq && it.cat === 'shovel') {
      const b = GI.stat(it, 'cr'), r = GI.runeSum(it, 'cr');
      base += b; plus += b * r.p / 100 + r.f; if (!it.basic) real = true;
    }
    return ((real ? 0 : D.BASE_SPEED) + GI.tstat('scan') + base) * (1 + (noElix ? 0 : GI.elixSpeed()) / 100) * (1 + GI.bonus('cr') / 100) + plus;   // łopata bazowa (0.1) też podlega mnożnikowi Scouta, jak każda łopata
  };
  /* baza lasera i bonus z run (% od bazy lasera + stałe) dla statystyki k */
  GI.statParts = (k) => { let base = 0, plus = 0; for (const it of GI.S.items) if (it.eq && it.cat === 'shovel') { const b = GI.stat(it, k), r = GI.runeSum(it, k); base += b; plus += b * r.p / 100 + r.f; } return { base, plus }; };
  /* Wytrzymałość (wiki): (Laser + Trening) x (1 + %Scout) + Bonus run. Scout NIE mnoży run. */
  GI.staminaPts = () => { const q = GI.statParts('spd'); return (q.base + GI.tstat('hull') + (GI.vipActive() ? D.VIP.spd * 0.1 : 0)) * (1 + GI.bonus('stamPct') / 100) + q.plus; };
  /* Wytrzymałość do czasu cyklu w jamie: bez mnożnika Scouta (Scout dodaje minuty osobno, +5 min za poziom) */
  GI.staminaCycle = () => { const q = GI.statParts('spd'); return q.base + GI.tstat('hull') + (GI.vipActive() ? D.VIP.spd * 0.1 : 0) + q.plus; };
  GI.luckPts = () => GI.tstat('luck') + GI.itemPts('pls');
  /* Pomocnicy: punkty ze WSZYSTKICH laserów na koncie (także założonego; bez Basic Laser) */
  GI.helpers = () => {
    const counts = [0, 0, 0, 0];
    for (const it of GI.S.items) if (it.cat === 'shovel' && !it.basic) counts[GI.clamp(GI.rarIdx(it.rar), 0, 3)] += (it.qty || 1);
    const pts = counts.reduce((a, c, i) => a + c * D.HELPER_PTS[i], 0);
    const n = D.HELPER_AT.filter((t) => pts >= t).length;
    return { counts, pts, n, mult: 1 + n };
  };
  GI.mineYield = () => Math.sqrt(Math.max(GI.speedPts(true), D.BASE_SPEED) / D.BASE_SPEED) + GI.bonus('mineLoot') / 100;
  GI.luck = () => GI.luckPts() * 2 + GI.bonus('pls');   // % szansy na rzadkie

  /* Losowanie rzadkości z uwzględnieniem Sensor Luck (zwiększa wagę rzadkich) */
  GI.rollRarity = function (weights) {
    const lk = 1 + GI.luck() / 100;
    const w = D.RAR.map((r, i) => (weights ? weights[i] : r.w) * (i >= 2 ? lk : 1));
    let t = w.reduce((a, b) => a + b, 0), x = Math.random() * t;
    for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return i; }
    return 0;
  };

  /* ---------- Generator przedmiotu ---------- */
  GI.genItem = function (cat, ridx, opts) {
    if (ridx == null) ridx = GI.rollRarity();
    const r = GI.rar(ridx), m = r.m;
    const it = { id: GI.uid(), cat, rar: r.id, lvl: 0, serial: GI.serial(), eq: false, stats: {} };
    it.name = cat === 'shovel' || cat === 'rune' ? '' : GI.pick(D.NAMES[cat] || ['Item']);
    if (cat === 'shovel') {
      const ti = D.SHOVEL_TIER[ridx], T = D.SHOVEL[ti], rg = D.SHOVEL_RANGE[ridx];
      it.tier = ti + 1; it.name = T.n + ' Laser';
      it.stats = { cr: +GI.rnd(rg[0], rg[1]).toFixed(1), pls: +GI.rnd(rg[0], rg[1]).toFixed(1), spd: +GI.rnd(rg[0], rg[1]).toFixed(1) };
      it.runes = Array(GI.rndInt(T.slots - 2, T.slots)).fill(null);   // wiki: drewniana 1-3, stalowa 2-4, tytan 3-5, diament 4-6 slotów; stała liczba dla danego lasera
      it.price = Math.round(D.SHOVEL_PRICE[ridx] * GI.rnd(0.85, 1.2));
    } else if (cat === 'rune') {
      const rk = opts && opts.rk || GI.pick(['cr', 'pls', 'spd']), rl = opts && opts.rl || GI.clamp(ridx + 1, 1, 4);
      return GI.genRune(rk, rl);
    } else if (cat === 'scroll') {
      it.qty = 1; it.serial = ''; it.name = r.n.charAt(0) + r.n.slice(1).toLowerCase() + ' Upgrade Kit';
    } else if (cat === 'crystal') {
      it.qty = 1; it.serial = ''; it.rar = 'common'; it.name = 'Guardian Shard';
    }
    if (GI.EQ_LIMIT[cat]) { it.cc = 0; it.cdUntil = 0; }
    if (cat !== 'shovel') it.price = Math.round(D.BASE_PRICE[cat] * m * m * GI.rnd(0.85, 1.2));
    return it;
  };
  GI.genRune = function (rk, rl) {
    return { id: GI.uid(), cat: 'rune', rk, rl, rar: D.RAR[rl - 1].id, lvl: 0, serial: '', eq: false, stats: {}, qty: 1,
      name: D.RUNES[rk].mod + ' Mod ' + ROMAN[rl - 1], price: D.RUNE_PRICE[rk][rl - 1] };
  };
  GI.runeDesc = (it) => { const L = D.RUNE_LV[it.rl - 1]; return '+' + L.flat + ' & +' + L.pct + '% ' + D.RUNES[it.rk].n.toUpperCase(); };
  GI.genBasicShovel = () => ({ id: GI.uid(), cat: 'shovel', basic: true, tier: 1, rar: 'common', lvl: 0, serial: '', eq: true, name: 'Basic Laser',
    stats: { cr: 0, pls: 0, spd: 0 }, runes: [], cc: 3, cdUntil: 0, price: 1 });
  GI.modOk = (it) => !!GI.EQ_LIMIT[it.cat] && !it.basic;     // przedmioty, które można fuse/enchant/split (bez Basic Shovel)
  /* Wartość statystyki z uwzględnieniem poziomu ulepszenia (+8% / lvl, do +20) */
  GI.stat = (it, k) => +(it.stats[k] || 0).toFixed(1);     // enchant nie zmienia statystyk bazowych, daje tylko power
  GI.powerMax = (it) => D.shovelPower(it.lvl || 0, it.tier);
  GI.powerUse = (it) => Math.min(it.pw || 0, GI.powerMax(it));
  GI.powerNext = (it) => D.shovelPower((it.lvl || 0) + 1, it.tier);
  GI.itemPrice = (it) => Math.round(it.price * (1 + 0.35 * (it.lvl || 0)));
  GI.sellPrice = (it) => Math.max(1, Math.round(GI.itemPrice(it) * 0.4 * (1 + GI.bonus('sell') / 100) * (it.qty || 1)));
  GI.itemName = (it) => {
    if (it.cat === 'scroll') { const base = String(it.name || '').replace(/^Blessed /, '').replace(/ Upgrade Kit$/, '').trim(); return base + (it.bless ? ' Cryo-Stabilizer Kit' : ' Power Conduit'); }   // nazwy zapisane w save zostają, zmienia się tylko wyświetlanie
    return it.name + (it.lvl ? ' +' + it.lvl : '');
  };
  GI.statLabel = { spd: 'REACTOR CAPACITY', cr: 'SCANNER ARRAY', pls: 'SENSOR SENSITIVITY' };
  GI.itemCol = (it) => GI.rar(GI.rarIdx(it.rar)).c;

  /* Dodaj do ekwipunku (materiały się sumują) */
  GI.giveItem = function (it) {
    const S = GI.S;
    if (it.cat === 'scroll' || it.cat === 'crystal' || it.cat === 'rune' || it.cat === 'shard') {
      const same = S.items.find((x) => x.cat === it.cat && x.name === it.name && x.rar === it.rar && !!x.bless === !!it.bless);
      if (same) { same.qty += it.qty || 1; return same; }
    }
    S.items.push(it);
    return it;
  };
  GI.takeOne = function (it) {
    const S = GI.S;
    if (it.qty && it.qty > 1) { it.qty--; return; }
    S.items = S.items.filter((x) => x.id !== it.id);
  };

  /* ---------- Bonusy: jedno miejsce liczące wszystko ---------- */
  GI.elixSpeed = () => GI.activeBuffs().reduce((a, b) => a + (b.m.cr || 0) * 100, 0);
  GI.activeBuffs = () => GI.S.buffs.filter((b) => b.until > Date.now() && D.ELIXIRS.some((x) => x.id === b.id));   // stare eliksiry spoza wiki są ignorowane
  GI.achBonus = function (k) {
    let b = 0;
    for (const a of D.ACH) if (a.k === k) b += (GI.S.ach[a.id] || 0) * a.v;
    return b;
  };
  GI.stakeBonus = () => GI.S.stakes.filter((s) => !s.claimed).reduce((a, s) => a + s.inc, 0);
  GI.vipActive = () => GI.S.vip > Date.now();
  /* klucz: spd, cr, pls, craft, ench, repair, mineLoot, mineWear, sell, fsdDur (w %) */
  GI.bonus = function (k) {
    const S = GI.S;
    let v = 0;
    if (k !== 'cr' && k !== 'spd' && k !== 'pls') for (const it of S.items) if (it.eq && it.stats[k]) v += GI.stat(it, k);   // cr/spd/pls = punkty statystyk (speedPts/staminaPts/luckPts)
    if (k === 'cr') v += GI.stakeBonus();
    v += GI.achBonus(k);
    for (const p of D.PROFS) p.nodes.forEach((n, i) => { if (n.k === k) v += S.prof.nodes[p.id][i] * n.v; if (n.k2 === k) v += S.prof.nodes[p.id][i] * n.v2; });
    if (GI.vipActive()) { if (k === 'cr') v += D.VIP.cr; }
    if (k !== 'cr') for (const b of GI.activeBuffs()) if (b.m[k]) v += b.m[k] * 100;   // eliksir prędkości ('cr') to osobny mnożnik: GI.elixSpeed
    return v;
  };
  /* ---------- Świat: sklep, kod polecający ---------- */
  GI.SHOP_REFRESH_SEC = 1800;
  GI.rollShop = function () {
    const S = GI.S, items = [];
    for (const [c, n] of [['shovel', 6], ['scroll', 6]]) {
      for (let i = 0; i < n; i++) items.push(GI.genItem(c));
    }
    for (const rk of ['cr', 'pls', 'spd']) for (let rl = 1; rl <= 2; rl++) items.push(GI.genRune(rk, rl));   // mody I-II zawsze w sprzedaży
    if (Math.random() < 0.5) items.push(GI.genRune(GI.pick(['cr', 'pls', 'spd']), 3));                          // mod III tylko czasem (jeden na odświeżenie)
    // mody IV: wyłącznie z craftu (wiki Labradora)
    S.shop.items = items;
    S.shop.refreshAt = Date.now() + GI.SHOP_REFRESH_SEC * 1000;
  };
  GI.refreshCost = () => 1500 + GI.S.sector * 300;     // SCRAP
  GI.initWorld = function () {
    GI.ensureBasic();
    const S = GI.S;
    if (!S.caps || S.caps.wooden == null) S.caps = { wooden: 0 };
    S.capNext = S.capNext || 0; S.mp = S.mp || 0;
    for (const x of S.items.concat((S.shop && S.shop.items) || [])) if (x.rar === 'legendary') { x.rar = 'epic'; if (x.cat === 'shovel') x.tier = 4; }   // Legendary usunięte (4 tiery jak w Labradorze)
    /* migracja starych zapisów (statki/boostery/rdzenie -> łopaty) + Basic Shovel */
    S.items = S.items.filter((x) => ['shovel', 'rune', 'scroll', 'crystal', 'shard'].includes(x.cat));
    if (S.shop.items && S.shop.items.some((x) => x.cat === 'ship' || x.cat === 'booster' || x.cat === 'core')) S.shop.items = null;
    if (!S.items.some((x) => x.cat === 'shovel')) S.items.unshift(GI.genBasicShovel());
    if (!S.items.some((x) => x.cat === 'shovel' && x.eq)) S.items.find((x) => x.cat === 'shovel').eq = true;
    if (S.shop.items && S.shop.items.some((x) => x.cat === 'rune' && x.rl >= 4)) S.shop.items = null;   // migracja: mody IV znikają ze sklepu
    if (!S.shop.items) GI.rollShop();
    if (!S.refs.code) S.refs.code = 'CMDR' + Math.random().toString(36).slice(2, 8).toUpperCase();
    GI.missionRoll();
  };

  /* ---------- Sklep: kupno / sprzedaż ---------- */
  /* Zniżka z koła zniżek (Portfel → Store): jedna na następny zakup, potem znika */
  GI.discPct = () => Math.max(0, ((GI.S.dwheel || {}).pct) || 0);
  GI.discPrice = (p) => (p > 0 && GI.discPct() ? Math.max(1, Math.round(p * (1 - GI.discPct() / 100))) : p);
  GI.discUse = () => { if (GI.S.dwheel) GI.S.dwheel.pct = 0; };
  GI.buyItem = function (it) {
    const S = GI.S;
    if (!GI.spend('cr', GI.discPrice(it.price), 'Buy: ' + GI.itemName(it))) return false;
    GI.discUse();
    const list = S.shop.items;
    const i = list.findIndex((x) => x.id === it.id);
    if (i >= 0 && it.cat !== 'rune') list.splice(i, 1);
    const copy = JSON.parse(JSON.stringify(it));
    if (it.cat === 'rune') copy.id = GI.uid();
    GI.giveItem(copy);
    S.stats.buys++;
    if (it.cat === 'shovel') GI.missionProg('buyL', 1);
    GI.tg.haptic('success');
    return true;
  };
  GI.sellItem = function (it) {
    if (it.eq) { GI.toast('Unequip the item first', 'err'); return false; }
    if (it.basic) { GI.toast('The Basic Laser cannot be sold', 'err'); return false; }
    if (it.cdUntil && it.cdUntil > Date.now()) { GI.toast('Synthesized items cannot be sold for 48 h', 'err'); return false; }
    if ((it.runes || []).some(Boolean)) { GI.toast('Take the mods out before selling', 'err'); return false; }   // wiki: lasera z modami nie da się sprzedać
    const p = GI.sellPrice(it);
    GI.S.items = GI.S.items.filter((x) => x.id !== it.id);
    GI.add('cr', p, 'Sell: ' + GI.itemName(it));
    if (it.cat === 'shovel') GI.missionProg('sellL', 1);
    GI.tg.haptic('light');
    return p;
  };
  GI.EQ_LIMIT = { shovel: 1 };
  GI.equipToggle = function (it) {
    const lim = GI.EQ_LIMIT[it.cat];
    if (!lim) return false;
    const S = GI.S;
    if (GI.shovelBusy()) { GI.toast('Cannot change the laser while it is in use (cycle, expedition or mine)', 'err'); return false; }
    if (it.eq && it.cat === 'shovel') { GI.toast('The tool is already equipped and in use', 'err'); return false; }   // Basic Laser: nie da się zdjąć (jak w Labradorze) – zastępuje go dopiero inny laser
    if (it.eq) { it.eq = false; if (it.cat === 'shovel') GI.ensureBasic(); return true; }
    const same = S.items.filter((x) => x.cat === it.cat && x.eq);
    if (same.length >= lim) {
      if (lim === 1) same[0].eq = false;
      else { GI.toast('Slots full (' + lim + ') – unequip one first', 'err'); return false; }
    }
    it.eq = true;
    GI.tg.haptic('select');
    return true;
  };
  GI.ensureBasic = () => { const S = GI.S; if (!S || !S.items) return; if (!S.items.some((x) => x.cat === 'shovel' && x.eq)) { const bs = S.items.find((x) => x.cat === 'shovel' && x.basic); if (bs) bs.eq = true; } };
  GI.equippedShip = () => GI.S.items.find((x) => x.cat === 'shovel' && x.eq) || null;
  GI.shovelBusy = () => !!(GI.S.mine.active || (GI.S.secBusy || 0) > Date.now() || (GI.S.exped && GI.S.exped.active) || (GI.cycle && GI.cycle.state() === 'run'));   // laser w użyciu: kopalnia, wyprawa albo trwający cykl
  GI.canMine = () => { const sh = GI.equippedShip(); return !!sh && !sh.basic; };

  /* ---------- RUNY: sloty na łopacie, łączenie ---------- */
  GI.unsocketAll = function (it) {
    for (let i = 0; i < (it.runes || []).length; i++) { const r = it.runes[i]; if (r) { GI.giveItem(GI.genRune(r.k, r.l)); it.runes[i] = null; } }
  };
  GI.socketRune = function (shovel, slot, rune) {
    if (!shovel || shovel.cat !== 'shovel' || shovel.basic) return false;
    if (GI.shovelBusy() && shovel.eq) { GI.toast('Mods can be changed only when the laser is not in use', 'err'); return false; }
    if (shovel.runes[slot]) return false;
    shovel.runes[slot] = { k: rune.rk, l: rune.rl };
    GI.takeOne(rune);
    GI.tg.haptic('select');
    return true;
  };
  GI.unsocketRune = function (shovel, slot) {
    if (GI.shovelBusy() && shovel.eq) { GI.toast('Mods can be changed only when the laser is not in use', 'err'); return false; }
    const r = shovel.runes[slot];
    if (!r) return false;
    shovel.runes[slot] = null;
    GI.giveItem(GI.genRune(r.k, r.l));
    return true;
  };
  /* Zmiana run na łopacie etapami: pend = docelowe sloty [{k,l}|null]; opłata tylko za runy dokładane (poza tymi, które już są) */
  GI.runeKey = (r) => r.k + r.l;
  GI.runeFee = function (shovel, pend) {
    const have = {}, need = {};
    for (const r of shovel.runes) if (r) have[GI.runeKey(r)] = (have[GI.runeKey(r)] || 0) + 1;
    let fee = 0;
    for (const r of pend) if (r) { const k = GI.runeKey(r); need[k] = (need[k] || 0) + 1; if (need[k] > (have[k] || 0)) fee += D.RUNE_FEE[r.l - 1]; }
    return fee;
  };
  GI.runeAvail = function (shovel, pend, k, l) {      // ile sztuk runy (k,l) można jeszcze dołożyć do pend
    const inv = GI.S.items.filter((x) => x.cat === 'rune' && x.rk === k && x.rl === l).reduce((a, x) => a + (x.qty || 1), 0);
    const inShovel = shovel.runes.filter((r) => r && r.k === k && r.l === l).length;
    const inPend = pend.filter((r) => r && r.k === k && r.l === l).length;
    return inv + inShovel - inPend;
  };
  GI.applyRunes = function (shovel, pend) {
    if (!shovel || shovel.basic) return false;
    if (GI.shovelBusy() && shovel.eq) { GI.toast('Mods can be changed only when the laser is not in use', 'err'); return false; }
    const fee = GI.runeFee(shovel, pend);
    if (fee > 0 && !GI.canPay('cr', fee)) { GI.toast('Not enough EMBERS', 'err'); return false; }
    for (const r of pend) if (r && GI.runeAvail(shovel, pend.filter((x) => x !== r).concat([r]), r.k, r.l) < 0) { GI.toast('Missing mods', 'err'); return false; }
    if (fee > 0) GI.spend('cr', fee, 'Mod slots');
    GI.unsocketAll(shovel);
    pend.forEach((r, i) => {
      if (!r) return;
      const st = GI.S.items.find((x) => x.cat === 'rune' && x.rk === r.k && x.rl === r.l);
      if (st) { GI.takeOne(st); shovel.runes[i] = { k: r.k, l: r.l }; }
    });
    GI.tg.haptic('success');
    return true;
  };
  GI.genShard = (n) => ({ id: GI.uid(), cat: 'shard', rar: 'uncommon', lvl: 0, serial: '', eq: false, stats: {}, qty: n || 1, name: 'Data Fragment', price: 5 });
  GI.shardCount = () => GI.S.items.filter((x) => x.cat === 'shard').reduce((a, x) => a + (x.qty || 1), 0);
  GI.runeChance = (shards, rl) => GI.clamp(D.RUNE_COMBINE.chanceByLvl[(rl || 1) - 1] + (shards || 0) * D.RUNE_COMBINE.shardPct + GI.bonus('modChance'), 1, 99);
  GI.combineFee = (rl) => Math.max(1, Math.round((D.RUNE_CRAFT_FEE[rl - 1] || D.RUNE_CRAFT_FEE[2]) * (1 - GI.clamp(GI.bonus('modCost'), 0, 60) / 100)));
  GI.combineRunes = function (rune, shards) {
    const C = D.RUNE_COMBINE;
    if (!rune || rune.rl >= 4 || (rune.qty || 1) < C.need) { GI.toast('Need ' + C.need + ' identical mods (below level IV)', 'err'); return null; }
    const rk = rune.rk, rl = rune.rl;
    shards = Math.min(shards || 0, C.maxShards, GI.shardCount());
    const fee = GI.combineFee(rl);
    if (!GI.spend('cr', fee, 'Mod combine fee')) return null;
    GI.addExp('blacksmith', D.EXP_RUNE[Math.min(rl, 3) - 1] || 1);
    for (let i = 0; i < C.need; i++) GI.takeOne(rune);
    for (let i = 0; i < shards; i++) GI.takeOne(GI.S.items.find((x) => x.cat === 'shard'));
    if (Math.random() * 100 < GI.runeChance(shards, rl)) { const n = GI.genRune(rk, rl + 1); GI.giveItem(n); GI.missionProg('ru' + (rl + 1), 1); GI.tg.haptic('success'); return { ok: true, item: n }; }
    if (C.need > C.lose) { const back = GI.genRune(rk, rl); back.qty = C.need - C.lose; GI.giveItem(back); }
    const dr = D.SHARD_DROP[rl - 1]; let got = 0;
    if (dr && GI.chance(dr[0])) { got = dr[1]; GI.giveItem(GI.genShard(got)); }
    GI.tg.haptic('error');
    return { ok: false, lost: C.lose, shards: got };
  };

  /* ---------- FUSE (odpowiednik craftu łopat): 2 moduły tej samej rzadkości → 1 wyższej ---------- */
  GI.FUSE_MAX = 3; GI.FUSE_CD = 48 * 3600 * 1000;
  GI.hasRunes = (it) => (it.runes || []).some(Boolean);
  GI.fuseOk = (it) => GI.modOk(it) && !it.eq && !GI.hasRunes(it) && (it.cc || 0) < GI.FUSE_MAX && !(it.cdUntil && it.cdUntil > Date.now());
  GI.fusePreview = function (a, b) {
    if (!a || !b) return null;
    const ri = GI.rarIdx(a.rar), cc = Math.max(a.cc || 0, b.cc || 0), used = Math.min(4, (a.cc || 0) + (b.cc || 0)), top = Math.min(ri + 1, D.RAR.length - 1);
    const bad = a.cat !== b.cat ? 'Both modules must be the same type' : a.rar !== b.rar ? 'Both modules must have the same rarity' : '';
    const fee = Math.max(1, Math.round((D.FUSE_FEE[ri] || D.FUSE_FEE[3]) * D.FUSE_CHG_MULT[used] * (1 - GI.clamp(GI.bonus('fuseCost'), 0, 60) / 100)));
    return { bad, exp: D.EXP_FUSE[Math.min(ri, 3)], ridx: top, rar: GI.rar(top), up: bad ? 0 : D.FUSE_OUT[ri][1], down: bad ? 0 : D.FUSE_OUT[ri][0], cost: fee, cc };
  };
  GI.doFuse = function (a, b) {
    const pv = GI.fusePreview(a, b);
    if (!pv || pv.bad) { GI.toast(pv ? pv.bad : 'Pick two modules', 'err'); return null; }
    if (!GI.fuseOk(a) || !GI.fuseOk(b) || a.id === b.id) { GI.toast('A laser has no craft charges left, is equipped, still has mods or is cooling down', 'err'); return null; }
    if (!GI.spend('cr', pv.cost, 'Synthesize fee')) return null;
    GI.addExp('blacksmith', pv.exp);   // EXP Blacksmitha za próbę kraftu rośnie z tierem wyniku (Diamond = 64, zmierzone; pozostałe tiery: x2 na tier - założenie)
    GI.S.stats.fuses++;
    GI.missionProg('fuse', 1);
    const ri = GI.rarIdx(a.rar), roll = Math.random() * 100;
    const out = roll < pv.up ? ri + 1 : roll < pv.up + pv.down ? ri - 1 : ri;   // rodzice zostają (po 1 ładunku mniej), wynik to awans / ten sam / spadek tieru
    GI.missionProg('fu' + GI.clamp(out, 0, 3), 1);
    a.cc = Math.min(GI.FUSE_MAX, (a.cc || 0) + 1); b.cc = Math.min(GI.FUSE_MAX, (b.cc || 0) + 1);   // rodzice zostają, tracą po 1 ładunku i odpoczywają 48 h
    a.cdUntil = b.cdUntil = Date.now() + GI.FUSE_CD;
    const it = GI.genItem(a.cat, out);
    for (const k of Object.keys(it.stats)) it.stats[k] = +Math.max(it.stats[k], ((a.stats[k] || 0) + (b.stats[k] || 0)) / 2 * 1.15).toFixed(1);
    it.cc = 0; it.cdUntil = 0;   // nowy laser: komplet 3 ładunków, bez odpoczynku (48 h dostają dopiero rodzice użyci w kraftcie)
    GI.giveItem(it);
    GI.tg.haptic('success');
    return { ok: true, item: it, out, ri };
  };

  /* ---------- ENCHANT: moduł + zwój tej samej rzadkości (+ do 2 kryształów), do +20 ---------- */
  GI.enchantChance = (lvl) => D.ENCH_P[GI.clamp(lvl, 0, D.ENCH_P.length - 1)];
  GI.enchantPreview = function (target, scroll, crystals) {
    if (!target) return null;
    const lvl = target.lvl || 0, nc = crystals || 0;
    const chance = GI.clamp(GI.enchantChance(lvl) + GI.bonus('ench') + nc * 2, 3, 100);
    const cost = Math.max(1, Math.round(D.ENCH_FEE[Math.min(GI.rarIdx(target.rar), 3)] * (1 - GI.clamp(GI.bonus('enchCost'), 0, 60) / 100)));      // EMBERS, stała wg materiału (nie zależy od poziomu)
    const bad = target.eq ? 'Unequip the laser first (it cannot be in use)' : !scroll ? 'Choose a Power Conduit' : scroll.rar !== target.rar ? 'The conduit must match the module rarity' : '';
    return { chance, cost, maxed: lvl >= D.MAX_LVL, bad, bless: !!(scroll && scroll.bless) };
  };
  GI.doEnchant = function (target, scroll, crystals) {
    const pv = GI.enchantPreview(target, scroll, crystals);
    if (!pv || pv.maxed) { GI.toast('Max level reached', 'err'); return null; }
    if (pv.bad) { GI.toast(pv.bad, 'err'); return null; }
    if (!GI.spend('cr', pv.cost, 'Upgrade fee')) return null;
    GI.takeOne(scroll);
    const cs = GI.S.items.find((x) => x.cat === 'crystal');
    for (let i = 0; i < (crystals || 0) && cs; i++) GI.takeOne(cs);
    GI.addExp('enchanter', D.EXP_ENCH[Math.min(GI.rarIdx(target.rar), 3)]);
    GI.S.stats.enchants++;
    if (Math.random() * 100 < pv.chance) { target.lvl++; GI.S.stats.maxEnch = Math.max(GI.S.stats.maxEnch || 0, target.lvl); target.pw = Math.min(GI.powerMax(target), Math.max(target.pw || 0, Math.round(GI.powerMax(target) * 0.1))); GI.tg.haptic('success'); GI.missionProg && GI.missionProg('ench', 1); return { ok: true }; }
    let drop = 0;
    if (!(scroll && scroll.bless)) { drop = 2 + GI.rarIdx(target.rar); const c = GI.genItem('crystal', 0); c.qty = drop; GI.giveItem(c); }   // zwykły zwój: kryształy zawsze (ilość wg jakości łopaty)
    const reset = !pv.bless && (target.lvl || 0) > 0;
    if (reset) target.lvl = 0;
    GI.tg.haptic('error');
    return { ok: false, reset, drop };
  };
  /* SPLIT: moduł się niszczy, daje 6 zwojów jego rzadkości (+ szansa na dodatkowy) */
  GI.doSplit = function (it) {
    if (!it || !GI.modOk(it) || it.eq) { GI.toast('Choose an unequipped laser', 'err'); return null; }
    const n = 6;
    if ((it.runes || []).some((r) => r)) { GI.toast('Remove the mods first', 'err'); return null; }   // wiki: laser z runami nie może być rozbity
    const fee = D.SPLIT_FEE[Math.min(3, (it.tier || 1) - 1)];
    if (!GI.canPay('cr', fee)) { GI.toast('Not enough EMBERS', 'err'); return null; }
    GI.spend('cr', fee, 'Split fee');
    GI.S.items = GI.S.items.filter((x) => x.id !== it.id);
    const base = GI.rarIdx(it.rar), got = [];
    for (let i = 0; i < n; i++) {       // każdy zwój osobno: 1% wyższa jakość, mała szansa na blessed, jeszcze mniejsza na wyższy blessed
      const up = GI.chance((1 + GI.bonus('splitQ')) / 100) && base < D.RAR.length - 1, bl = GI.chance(0.05), ubl = !up && !bl && GI.chance(0.005) && base < D.RAR.length - 1;
      const sc = GI.genItem('scroll', base + (up || ubl ? 1 : 0));
      if (bl || ubl) { sc.bless = true; sc.name = 'Blessed ' + sc.name; }
      GI.giveItem(sc); got.push(sc);
    }
    GI.addExp('enchanter', D.EXP_SPLIT[Math.min(base, 3)]);
    GI.S.stats.splits++;
    GI.missionProg('split', 1);
    GI.tg.haptic('success');
    return { n, rar: it.rar, special: got.filter((x) => x.bless || GI.rarIdx(x.rar) > base).length };
  };

  /* ---------- Nagrody: losowy łup (kapsuły, kopalnia) ---------- */
  GI.rollLoot = function (weights) {
    return GI.genItem('shovel', GI.rollRarity(weights));
  };
})();
