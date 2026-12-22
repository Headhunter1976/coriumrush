/* =========================================================
   ui-games.js – minigry za Mission Points (MP): koło fortuny i memory,
   oraz samouczek. Zakładka GAMES w oknie MISSIONS.
   ========================================================= */
(function () {
  const GI = window.GI, D = GI.D, C = GI.cockpit;

  /* ---------- KOŁO FORTUNY ---------- */
  const SPIN_COST = 300;   // MP za dodatkowy obrót (pierwszy w dobie jest darmowy)
  /* Daily z wiki "Рулетка": Spin x1, 500 kości, złoto 1/5/50, punkty misji 15/50 (sektory LABR/GRAM/jackpot pomijamy; szanse w grze nie są pokazane, wagi dobrane) */
  const WHEEL = [          // [etykieta, nagroda, waga, kolor]
    ['SPIN ×1', { spin: 1 }, 9, '#1d7fa6'],
    ['500 SCRAP', { scrap: 500 }, 24, '#2c5d52'],
    ['1 EMBERS', { cr: 1 }, 22, '#7a5a24'],
    ['5 EMBERS', { cr: 5 }, 10, '#8a4b1f'],
    ['50 EMBERS', { cr: 50 }, 1, '#a63a3a'],
    ['15 MERITS', { mp: 15 }, 22, '#4f3a7a'],
    ['50 MERITS', { mp: 50 }, 12, '#3b4a63']
  ];
  const G = () => (GI.S.games = GI.S.games || { spinDay: '', mem: null, spinning: false });
  const SPIN_CD = 12 * 3600 * 1000;
  const slotNow = () => Math.floor(Date.now() / SPIN_CD);          // nowa darmowa próba po 00:00 i 12:00 UTC (wiki), nie kumuluje się
  const freeSpin = () => (G().slot || 0) !== slotNow();
  const nextFreeIn = () => ((slotNow() + 1) * SPIN_CD - Date.now()) / 1000;
  let spinning = false;

  const wInfo = (w) => { const r = w[1]; return r.scrap ? ['cur_scrap', GI.fmt(r.scrap), 'SCRAP', 'scrap'] : r.cr ? ['cur_cr', GI.fmt(r.cr), 'EMBERS', 'cr'] : r.mp ? ['cur_mp', GI.fmt(r.mp), 'MERITS', 'mp'] : [null, '×1', 'FREE SPIN', null]; };
  function wheelHTML() {
    const n = WHEEL.length, seg = 360 / n, R = 126, cx = 150;
    const pt = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cx + r * Math.sin(a)]; };
    const secs = WHEEL.map((w, i) => {
      const [x1, y1] = pt(i * seg, R), [x2, y2] = pt((i + 1) * seg, R);
      const mid = i * seg + seg / 2, [lx, ly] = pt(mid, 84), inf = wInfo(w);
      return `<path d="M${cx} ${cx}L${x1.toFixed(1)} ${y1.toFixed(1)}A${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}Z" fill="${w[3]}" stroke="#0b1424" stroke-width="2"/>
        <g transform="translate(${lx.toFixed(1)} ${ly.toFixed(1)}) rotate(${mid})">${inf[0] ? `<image href="${GI.IMG[inf[0]]}" x="-14" y="-27" width="28" height="28"/>` : `<text y="-8" text-anchor="middle" font-size="22" font-weight="900" fill="#cfefff">↻</text>`}
        <text y="${inf[0] ? 17 : 14}" text-anchor="middle" font-size="${inf[1].length > 3 ? 13 : 16}" font-weight="900" fill="#fff" stroke="#000" stroke-width=".6" paint-order="stroke">${inf[1]}</text></g>`;
    }).join('');
    const studs = Array.from({ length: 20 }, (_, i) => { const [x, y] = pt(i * 18, 137); return `<circle class="wh-stud s${i % 2}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4"/>`; }).join('');
    const free = freeSpin(), can = free || (GI.S.mp || 0) >= SPIN_COST;
    return `<div class="card wheel-card"><h3>FORTUNE WHEEL</h3>
      <div class="sub">One free spin after 00:00 and 12:00 UTC. Extra spins cost ${SPIN_COST} MERITS.${free ? '' : ' Next free spin in <b id="wh-timer">' + GI.fmtTime(nextFreeIn()) + '</b>.'}</div>
      <div class="wh-wrap"><div class="wh-pin"></div>
        <svg class="wh" id="wh" viewBox="0 0 300 300">${secs}</svg>
        <img class="wh-rim" src="${GI.IMG.wheel_rim}" alt=""><img class="wh-hub" src="${GI.IMG.logo}" alt=""></div>
      ${GI.btn(free ? 'SPIN · FREE' : 'SPIN · ' + SPIN_COST + ' MERITS', 'game.spin', { cls: 'primary block', off: !can || spinning })}</div>`;
  }
  GI.on('game.spin', () => {
    if (spinning) return;
    const g = G(), free = freeSpin();
    if (!free && (GI.S.mp || 0) < SPIN_COST) { GI.toast('Not enough MERITS', 'err'); return; }
    if (free) g.slot = slotNow(); else GI.S.mp -= SPIN_COST;
    let t = WHEEL.reduce((a, w) => a + w[2], 0), x = Math.random() * t, idx = 0;
    for (let i = 0; i < WHEEL.length; i++) { x -= WHEEL[i][2]; if (x <= 0) { idx = i; break; } }
    const seg = 360 / WHEEL.length, target = 360 * 5 + (360 - (idx * seg + seg / 2)) + GI.rnd(-seg * 0.35, seg * 0.35);
    spinning = true;
    GI.save();
    const el = document.getElementById('wh');
    if (el) { el.style.transition = 'transform 4s cubic-bezier(.12,.7,.1,1)'; el.style.transform = `rotate(${target}deg)`; }
    GI.tg.haptic('select');
    setTimeout(() => {
      spinning = false;
      const rw = WHEEL[idx][1]; let txt;
      if (rw.spin) { G().slot = 0; txt = 'Spin refunded'; } else txt = C.giveReward(rw, 'Fortune wheel');
      const inf = wInfo(WHEEL[idx]);
      GI.rewardScreen({ confetti: true, btn: 'CLAIM',
        big: `<div class="rw-amt">${rw.spin ? '' : '+'}${inf[1]} ${inf[3] ? GI.curIcon(inf[3]) : ''}</div><div class="rw-lab">${inf[2]}</div>`,
        onClose: () => { if (GI.modal.refresh) GI.modal.refresh(); } });
      C.ref();
    }, 4200);
  });

  /* ---------- MEMORY: "Find a set!" jak w Labradorze – koszt MP za każdą próbę (obrócenie dwóch kart), nagroda za każdą parę i jackpot po odkryciu wszystkich ---------- */
  const MEM_ICONS = ['mine', 'scan', 'skull', 'shield', 'wrench', 'pick', 'repair', 'beacon'];
  const TABLES = {
    gold: { n: 'EMBERS TABLE', cost: 300, d: 'Pairs pay SCRAP or EMBERS.', pair: () => (GI.chance(0.3) ? { cr: 1 } : { scrap: Math.round(GI.rnd(50, 200)) }), jp: () => ({ cr: Math.round(GI.rnd(5, 15)), scrap: 500 }), jpTxt: '5-15 EMBERS + 500 SCRAP' },
    combo: { n: 'CORIUM TABLE', cost: 1500, d: 'Pairs pay CORIUM or EMBERS.', pair: () => (GI.chance(0.35) ? { cr: 2 } : { corium: +(GI.rnd(0.2, 1)).toFixed(1) }), jp: () => ({ corium: Math.round(GI.rnd(2, 5)), cr: 5 }), jpTxt: '2-5 CORIUM + 5 EMBERS' }
  };
  let memLock = false;
  function memHTML() {
    const m = G().mem;
    if (!m) return Object.keys(TABLES).map((id) => { const t = TABLES[id];
      return `<div class="card"><h3>DATA HACK · ${t.n}</h3><div class="sub">Find all 8 pairs. Every attempt (two cards turned) costs ${t.cost} MERITS. ${t.d} Open every pair to claim the JACKPOT: ${t.jpTxt}.</div>
      ${GI.btn('PLAY · ' + t.cost + ' MERITS / ATTEMPT', 'game.mem', { cls: 'primary block', data: { id }, off: (GI.S.mp || 0) < t.cost })}</div>`; }).join('');
    const t = TABLES[m.table];
    const cells = m.cards.map((c, i) => {
      const open = m.open.includes(i) || m.done.includes(i);
      return `<button class="mem-card ${open ? 'open' : ''} ${m.done.includes(i) ? 'done' : ''}" data-act="game.flip" data-id="${i}"><img src="${GI.IMG[open ? 'card_' + MEM_ICONS[c] : 'card_back']}" alt="" draggable="false"></button>`;
    }).join('');
    return `<div class="card"><h3>DATA HACK · ${t.n}</h3><div class="kv"><span>Sets left</span><b id="mem-sets">${8 - m.done.length / 2}</b></div><div class="kv"><span>Attempts</span><b id="mem-att">${m.moves} · ${t.cost} MERITS each</b></div>
      <div class="mem-grid">${cells}</div>
      <div class="mem-jp${m.done.length === 16 ? ' ready' : ''}" id="mem-jp" style="--p:${m.done.length / 16}"><img src="${GI.IMG.jp_banner}" alt="" draggable="false"><div class="mj-plate">${t.jpTxt}</div></div></div>
      <div id="mem-claim" ${m.done.length === 16 ? '' : 'hidden'}>${GI.btn('CLAIM JACKPOT', 'game.jp', { cls: 'primary block' })}</div>
      ${GI.btn('GIVE UP', 'game.giveup', { cls: 'sm ghost block' })}</div>`;
  }
  GI.on('game.mem', (el) => {
    const t = TABLES[el.dataset.id];
    if (!t || (GI.S.mp || 0) < t.cost) return;
    const cards = [];
    for (let i = 0; i < 8; i++) cards.push(i, i);
    for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
    G().mem = { table: el.dataset.id, cards, open: [], done: [], moves: 0 };
    GI.save(); C.ref();
  });
  GI.on('game.giveup', () => GI.confirm('GIVE UP?', 'The board is lost. MERITS already spent are not refunded.', () => { G().mem = null; GI.save(); C.ref(); }, 'GIVE UP'));
  /* odświeżenie planszy bez przebudowy DOM: karty nie migają i nie skaczą */
  function memPaint(flipped) {
    const m = G().mem, grid = document.querySelector('.mem-grid');
    if (!m || !grid) { C.ref(); return; }
    grid.querySelectorAll('.mem-card').forEach((b) => {
      const i = +b.dataset.id, open = m.open.includes(i) || m.done.includes(i), done = m.done.includes(i);
      const img = b.querySelector('img'), src = GI.IMG[open ? 'card_' + MEM_ICONS[m.cards[i]] : 'card_back'];
      if (img && img.getAttribute('src') !== src) img.setAttribute('src', src);
      b.classList.toggle('open', open); b.classList.toggle('done', done);
      b.classList.toggle('flip', i === flipped);
    });
    const t = TABLES[m.table], set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
    set('mem-sets', String(8 - m.done.length / 2)); const jp = document.getElementById('mem-jp'); if (jp) { jp.style.setProperty('--p', m.done.length / 16); jp.classList.toggle('ready', m.done.length === 16); } const cl = document.getElementById('mem-claim'); if (cl) cl.hidden = m.done.length !== 16; set('mem-att', m.moves + ' · ' + t.cost + ' MERITS each'); set('mis-bal', GI.fmt(GI.S.mp || 0) + ' MERITS');
    GI.refreshTop();
  }
  GI.on('game.jp', () => {
    const m = G().mem;
    if (!m || m.done.length !== 16) return;
    const t = TABLES[m.table], moves = m.moves;
    GI.missionProg('jackpot', 1);
    G().mem = null; GI.save(); C.ref();
    GI.dialog({ title: 'JACKPOT!', body: `<p class="dlg-text" style="text-align:center">All sets found in ${moves} attempts.<br><b>${C.giveReward(t.jp(), 'Data hack jackpot')}</b></p>`, buttons: [{ t: 'GREAT', cls: 'primary' }] });
  });
  GI.on('game.flip', (el) => {
    const m = G().mem, i = +el.dataset.id;
    if (!m || memLock || m.open.includes(i) || m.done.includes(i)) return;
    const t = TABLES[m.table];
    if (m.open.length === 0) {                       // początek próby: pobierz koszt
      if ((GI.S.mp || 0) < t.cost) { GI.toast('Not enough MERITS for another attempt', 'err'); return; }
      GI.S.mp -= t.cost;
    }
    m.open.push(i); GI.tg.haptic('select');
    if (m.open.length === 2) {
      m.moves++;
      const [a, b] = m.open;
      if (m.cards[a] === m.cards[b]) {
        m.done.push(a, b); m.open = [];
        GI.toast('PAIR: ' + C.giveReward(t.pair(), 'Data hack'), 'ok'); GI.tg.haptic('success');
        if (m.done.length === 16) { GI.save(); memPaint(-1); GI.toast('All pairs found! Claim the JACKPOT', 'ok'); return; }
      } else { memLock = true; memPaint(i); setTimeout(() => { m.open = []; memLock = false; GI.save(); memPaint(-1); }, 1700); return; }
    }
    GI.save(); memPaint(i);
  });

  /* ---------- TŁO EKRANU GŁÓWNEGO (ustawienia) ---------- */
  const BGS = [['deep', 'Deep Space'], ['nebula', 'Nebula Drift'], ['ember', 'Ember Storm'], ['aurora', 'Cyan Aurora']];
  GI.applyBg = () => {
    const id = (GI.S.set && GI.S.set.bg) || 'deep', src = GI.IMG && GI.IMG['bg_' + id];
    document.documentElement.style.setProperty('--stage-bg', src ? `url(${src})` : 'none');
  };
  GI.cycleBg = () => {
    const cur = (GI.S.set.bg || 'deep'), i = BGS.findIndex((b) => b[0] === cur), n = BGS[(i + 1) % BGS.length];
    GI.S.set.bg = n[0]; GI.save(); GI.applyBg(); GI.toast('Background: ' + n[1], 'ok');
  };
  GI.startupHooks = (GI.startupHooks || []).concat(() => GI.applyBg());

  GI.gamesHTML = () => wheelHTML() + memHTML();

  /* ---------- SAMOUCZEK ---------- */
  const STEPS = [
    ['WELCOME, COMMANDER', 'Press LAUNCH SCAN on the home screen to start a deep space scan of the sector. When it ends you retrieve SCRAP and a little EMBERS. There is no passive income, only scans, expeditions, the mine and cargo pods.'],
    ['TRAIN YOURSELF', 'In the HERO tab spend SCRAP on Scanner Array, Sensor Sensitivity and Reactor Capacity training. Professions give permanent bonuses and use their own EXP.'],
    ['LASERS AND MODS', 'Buy a laser in OUTFIT. Basic Laser works for scans but cannot dig. Put up to 3-6 mods into a laser. Mods drop from expeditions or can be bought.'],
    ['CORIUM ANOMALY', 'Needs a real laser. EXTRACT for CORIUM, STABILIZE so the core does not collapse. A better upgrade level (Beam Calibration) gives extra CORIUM.'],
    ['ENGINEERING', 'CORE FUSION merges two lasers of the same rarity into one laser of the same, higher or lower tier. OVERCLOCK needs a Power Conduit of the same rarity and an unequipped laser.'],
    ['DAILY, MISSIONS, GAMES', 'Claim DAILY every day, finish missions and quests for MERITS, and spend MERITS in GAMES (Fortune Wheel and Memory).']
  ];
  C.tutorial = function (i) {
    if (GI.coach) { GI.coach.start(0); return; }      // interaktywny samouczek (coach.js); poniżej wersja tekstowa jako zapas
    i = i || 0;
    const last = i >= STEPS.length - 1;
    GI.dialog({ title: `${STEPS[i][0]} (${i + 1}/${STEPS.length})`, body: `<p class="dlg-text">${STEPS[i][1]}</p>`,
      buttons: [{ t: last ? 'DONE' : 'SKIP', fn: () => { GI.S.set.tut = true; GI.save(); } }].concat(last ? [] : [{ t: 'NEXT', cls: 'primary', fn: () => C.tutorial(i + 1) }]) });
  };
  GI.on('app.tutorial', () => C.tutorial(0));
  /* przy pierwszym uruchomieniu najpierw intro (lore.js), potem samouczek */
  GI.startupHooks = (GI.startupHooks || []).concat(() => { if (!GI.S.set.tut && GI.S.introSeen && (!GI.i18n || GI.i18n.chosen())) setTimeout(() => C.tutorial(0), 400); });
})();
