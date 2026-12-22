/* =========================================================
   coach.js – interaktywny samouczek: podświetla element, który gracz ma dotknąć, i czeka na jego ruch.
   Nie zmienia logiki gry: tylko nakładka (#coach), odczyt stanu i flaga S.set.tut przy zakończeniu.
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const K = (GI.coach = {});
  const $ = (s) => document.querySelector(s);
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden'; };
  const modalOpen = () => !!GI.modal.id;
  const dlgBtn = () => $('#dialog-root .btn.primary');
  const subOn = (act, id) => !!$('.subtab.active[data-act="' + act + '"][data-id="' + id + '"], .switch .active[data-act="' + act + '"][data-id="' + id + '"]');
  const subBtn = (act, id) => $('[data-act="' + act + '"][data-id="' + id + '"]');
  const body = (v) => $('#view-' + v + ' .bench-card') || $('#view-' + v + ' .tab-body') || $('#view-' + v);
  const SCAN_BTN = '#cyc-idle [data-act="cycle.main"]';

  /* kroki: sel = selektor lub funkcja; done = warunek przejścia po ruchu gracza; next = krok informacyjny z przyciskiem NEXT;
     skip = warunek pominięcia kroku; modalInfo = okno opisowe (bez przyciemniania, żeby widać było zawartość) */
  const STEPS = [
    { sel: SCAN_BTN, txt: 'Tap LAUNCH SCAN. Your ship will scan the sector for a few hours, even when the game is closed.', done: () => GI.S.cycle.state !== 'idle', skip: () => GI.S.cycle.state !== 'idle' },
    { sel: '#scan-radar', txt: 'This is your radar. When the scan ends you get SCRAP and a little EMBERS. The lightning bolt (Hyper-Pulse) can finish a scan at once, once every 24 h.', next: true, skipIf: () => !vis($('#scan-radar')) },
    { sel: '.nav-btn[data-tab="hero"]', txt: 'Now open the HERO tab to train your skills.', done: () => GI.tab === 'hero' },
    { sel: () => dlgBtn() || $('#view-hero [data-act="train.up"]:not(.disabled)') || $('#view-hero [data-act="train.up"]'), txt: 'Tap TRAIN on Scanner Array. It costs SCRAP and makes your scans faster. Then confirm.', done: () => Object.values(GI.S.train || {}).some((v) => v > 0) || Object.values(GI.S.trainI || {}).some((v) => v > 0), skip: () => Object.values(GI.S.train || {}).some((v) => v > 0), onDone: () => { const c = $('#dialog-root .btn:not(.primary)'); if (c) c.click(); } },
    { sel: '.nav-btn[data-tab="home"]', txt: 'Go back to HOME.', done: () => GI.tab === 'home' },
    { sel: '#rb-outfit', txt: 'Tap OUTFIT. Here you buy lasers and fit mods.', done: modalOpen },
    { sel: '#modal-root .modal-head', modalInfo: true, txt: 'Lasers decide what you can mine. The Basic Laser only scans. Buy a better one here with EMBERS and put mods into it.', next: true, after: () => GI.modal.close() },
    { sel: '#rb-exped', txt: 'Tap EXPEDITION to send a shuttle to wrecks for mods.', done: modalOpen },
    { sel: '#modal-root .modal-head', modalInfo: true, txt: 'Pick a target. Harder ones pay more but fail more often. A failed run still gives 1 Data Fragment.', next: true, after: () => GI.modal.close() },
    { sel: '#rb-mine', txt: 'Tap ANOMALY. This is the only place to mine $CORIUM.', done: modalOpen },
    { sel: '#modal-root .modal-head', modalInfo: true, txt: 'You need a real laser. EXTRACT to mine, STABILIZE so the core does not collapse. You can enter once a day.', next: true, after: () => GI.modal.close() },
    { sel: '#rb-beacon', txt: 'Tap DAILY for a free reward every day.', done: modalOpen },
    { sel: '#modal-root .modal-head', modalInfo: true, txt: 'Come back every day: a streak gives bigger rewards, plus a free Fortune Wheel spin.', next: true, after: () => GI.modal.close() },
    { sel: null, txt: "Basics done, Captain! Next, part 2: Professions, Achievements, crafting (Engineering, Overclock) and the Wallet. Tap NEXT to continue, or SKIP TUTORIAL.", next: true },
    { sel: '.nav-btn[data-tab="hero"]', txt: 'Part 2. Open HERO again.', done: () => GI.tab === 'hero' },
    { sel: () => subBtn('hero.tab', 'prof'), txt: 'Tap PROFESSIONS.', done: () => subOn('hero.tab', 'prof') },
    { sel: () => body('hero'), modalInfo: true, top: true, txt: 'Three professions: Scout, Technician and Engineer. You earn EXP by playing (scans, expeditions, crafting). Tap a circle to spend EXP on a permanent bonus. RESET lets you respec.', next: true },
    { sel: () => subBtn('hero.tab', 'ach'), txt: 'Tap ACHIEVEMENTS.', done: () => subOn('hero.tab', 'ach') },
    { sel: () => body('hero'), modalInfo: true, top: true, txt: 'Reach milestones (scans, expeditions...) and tap CLAIM for permanent bonuses. A green dot on a tab means something is ready to claim.', next: true },
    { sel: '.nav-btn[data-tab="inventory"]', txt: 'Open INVENTORY. Here you keep lasers and mods and craft better ones.', done: () => GI.tab === 'inventory' },
    { sel: () => subBtn('inv.tab', 'craft'), txt: 'Tap ENGINEERING. This is crafting.', done: () => subOn('inv.tab', 'craft') },
    { sel: () => subBtn('craft.kind', 'laser'), txt: 'CORE FUSION makes new lasers. Tap it.', done: () => subOn('craft.kind', 'laser') },
    { sel: () => body('inventory'), modalInfo: true, top: true, txt: 'CORE FUSION: put two lasers of the SAME rarity into the two slots (tap + and pick). You get one new laser, usually the same tier, sometimes higher or lower. Take their mods out first. Each laser has 3 craft charges and rests 48 h after fusing.', next: true },
    { sel: () => subBtn('craft.kind', 'mod'), txt: 'Now tap MOD SYNTHESIS.', done: () => subOn('craft.kind', 'mod') },
    { sel: () => body('inventory'), modalInfo: true, top: true, txt: 'MOD SYNTHESIS: 4 identical mods (blue slots) become 1 mod of the next level. It costs EMBERS and can fail, then the mods burn out. Each Data Fragment (green slots) adds +2% chance. AUTO-FILL fills the slots for you.', next: true },
    { sel: () => subBtn('inv.tab', 'ench'), txt: 'Tap OVERCLOCK.', done: () => subOn('inv.tab', 'ench') },
    { sel: () => body('inventory'), modalInfo: true, top: true, txt: 'OVERCLOCK: pick a laser (left slot) and a scroll or crystals (middle) to upgrade the laser with a bonus. Guardian Shards raise the chance. The preview below shows the odds before you pay.', next: true },
    { sel: () => subBtn('ench.mode', 'split'), txt: 'Tap DECONSTRUCT.', done: () => subOn('ench.mode', 'split') },
    { sel: () => body('inventory'), modalInfo: true, top: true, txt: 'DECONSTRUCT: destroy a spare laser you do not use and get materials (conduits) back for crafting. Only unequipped lasers can be deconstructed.', next: true },
    { sel: '.nav-btn[data-tab="wallet"]', txt: 'Last stop: open WALLET.', done: () => GI.tab === 'wallet' },
    { sel: () => body('wallet'), modalInfo: true, top: true, txt: 'STORE: buy items with EMBERS. Once a day (00:00 UTC) spin the Discount Wheel: the prize applies to your next purchase here or in Outfitting.', next: true },
    { sel: () => subBtn('wallet.tab', 'bank'), txt: 'Tap DEPOSIT / WITHDRAW.', done: () => subOn('wallet.tab', 'bank') },
    { sel: () => body('wallet'), modalInfo: true, top: true, txt: 'Here you move $CORIUM between the game and your TON wallet. This is a TEST network for now, so it is only for testing. Never send real money.', next: true },
    { sel: () => subBtn('wallet.tab', 'stake'), txt: 'Tap STAKING.', done: () => subOn('wallet.tab', 'stake') },
    { sel: () => body('wallet'), modalInfo: true, top: true, txt: 'STAKING: lock $CORIUM for a time to get a mining speed bonus. Your best active stake counts under ACHIEVEMENTS (Staker). REFS shows friends you invited.', next: true },
    { sel: null, txt: "That's it, Captain! The Captain's Protocol card on HOME will guide you further. You can replay this tutorial in Settings. Good luck in the Meltdown Belt!", next: true, last: true }
  ];

  let root, parts, idx = -1, timer = null, missing = 0, cur = null, advancing = false;
  const build = () => {
    root = document.createElement('div'); root.id = 'coach';
    root.innerHTML = '<i class="ch-b t"></i><i class="ch-b b"></i><i class="ch-b l"></i><i class="ch-b r"></i><i class="ch-ring"></i><div class="ch-tip"><div class="ch-step"></div><p class="ch-txt"></p><div class="ch-btns"><button class="ch-skip" type="button">SKIP TUTORIAL</button><button class="ch-next btn primary" type="button">NEXT</button></div><i class="ch-arrow"></i></div>';
    document.body.appendChild(root);
    parts = { b: [...root.querySelectorAll('.ch-b')], ring: root.querySelector('.ch-ring'), tip: root.querySelector('.ch-tip'), step: root.querySelector('.ch-step'), txt: root.querySelector('.ch-txt'), next: root.querySelector('.ch-next'), skip: root.querySelector('.ch-skip'), arrow: root.querySelector('.ch-arrow') };
    parts.next.addEventListener('click', () => { const s = STEPS[idx]; GI.tg.haptic('select'); if (s && s.last) { K.stop(true); return; } if (s && s.after) s.after(); go(idx + 1); });
    parts.skip.addEventListener('click', () => K.stop(true));
  };
  const place = () => {
    const s = STEPS[idx]; if (!s) return;
    const W = window.innerWidth, H = window.innerHeight;
    const el = cur && document.contains(cur) ? cur : null, [bt, bb, bl, br] = parts.b;
    parts.step.textContent = 'STEP ' + (idx + 1) + '/' + STEPS.length;
    const tw = Math.min(300, W - 16); parts.tip.style.width = tw + 'px';
    if (!el) {      // krok bez celu: karta na środku
      parts.b.forEach((b) => { b.style.cssText = 'left:0;top:0;width:100%;height:100%'; });
      bt.style.cssText = 'left:0;top:0;width:100%;height:100%'; [bb, bl, br].forEach((b) => { b.style.display = 'none'; }); bt.style.display = 'block';
      parts.ring.style.display = 'none'; parts.arrow.style.display = 'none';
      parts.tip.style.left = ((W - tw) / 2) + 'px'; parts.tip.style.top = Math.max(80, H / 2 - 90) + 'px'; return;
    }
    const r = el.getBoundingClientRect(), p = 6, x = Math.max(0, r.left - p), y = Math.max(0, r.top - p), w = Math.min(W, r.right + p) - x, h = Math.min(H, r.bottom + p) - y;
    parts.ring.style.display = 'block'; parts.ring.style.cssText += `;left:${x}px;top:${y}px;width:${w}px;height:${h}px;display:block`;
    if (s.modalInfo) { parts.b.forEach((b) => { b.style.display = 'none'; }); }
    else {
      parts.b.forEach((b) => { b.style.display = 'block'; });
      bt.style.cssText = `display:block;left:0;top:0;width:100%;height:${y}px`; bb.style.cssText = `display:block;left:0;top:${y + h}px;width:100%;height:${Math.max(0, H - y - h)}px`;
      bl.style.cssText = `display:block;left:0;top:${y}px;width:${x}px;height:${h}px`; br.style.cssText = `display:block;left:${x + w}px;top:${y}px;width:${Math.max(0, W - x - w)}px;height:${h}px`;
    }
    const th = parts.tip.offsetHeight || 130;
    let top, up = false;
    if (s.modalInfo) { top = s.top ? 8 : H - th - 76; up = false; parts.arrow.style.display = 'none'; }
    else if (y + h + 14 + th < H - 8) { top = y + h + 14; parts.arrow.style.display = 'block'; }
    else { top = Math.max(8, y - th - 14); up = true; parts.arrow.style.display = 'block'; }
    const left = Math.min(Math.max(8, x + w / 2 - tw / 2), W - tw - 8);
    parts.tip.style.left = left + 'px'; parts.tip.style.top = top + 'px';
    parts.arrow.className = 'ch-arrow' + (up ? ' down' : ''); parts.arrow.style.left = Math.min(Math.max(14, x + w / 2 - left - 7), tw - 28) + 'px';
  };
  const resolve = (s) => (typeof s.sel === 'function' ? s.sel() : s.sel ? $(s.sel) : null);
  const go = (i) => {
    advancing = false; missing = 0;
    while (i < STEPS.length && STEPS[i].skip && STEPS[i].skip() && !STEPS[i].next) i++;
    if (i >= STEPS.length) { K.stop(true); return; }
    idx = i; const s = STEPS[i];
    parts.txt.textContent = s.txt;
    parts.next.style.display = s.next ? '' : 'none';
    parts.next.textContent = s.last ? 'DONE' : 'NEXT';
    parts.skip.style.display = s.last ? 'none' : '';
    cur = resolve(s); place();
  };
  const tick = () => {
    const s = STEPS[idx]; if (!s) return;
    cur = resolve(s);
    if (s.sel && !vis(cur)) {      // celu nie ma na ekranie (np. inny ekran): chwilę czekamy, potem pomijamy krok
      cur = null; parts.ring.style.display = 'none';
      if (++missing > 10) { go(idx + 1); return; }
    } else missing = 0;
    if (s.done && s.done() && !advancing) { advancing = true; if (s.onDone) s.onDone(); setTimeout(() => { if (STEPS[idx] === s) go(idx + 1); }, 450); return; }
    if (s.skipIf && s.skipIf()) { go(idx + 1); return; }
    place();
  };
  K.start = function (i) {
    K.stop(false);
    if (GI.modal.id) GI.modal.close();
    if (GI.setTab && GI.tab !== 'home') GI.setTab('home');
    build();
    go(i || 0);
    timer = setInterval(tick, 250);
    window.addEventListener('resize', place);
  };
  K.stop = function (finished) {
    if (timer) { clearInterval(timer); timer = null; }
    window.removeEventListener('resize', place);
    if (root) { root.remove(); root = null; }
    idx = -1;
    if (finished) { GI.S.set.tut = true; GI.save(); if (GI.modal.id) GI.modal.close(); }
  };
  K.active = () => !!root;
})();
