/* =========================================================
   lore.js – fabuła: THE MELTDOWN BELT (sektor K-9)
   ekran wprowadzający, opisy walut (klik w pasek), CAPTAIN'S LOG w Settings
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const C = GI.cockpit;
  const L = (GI.lore = {});

  const P = {
    crash: 'Three hundred years ago, in the uncharted Sector K-9, humanity suffered the greatest catastrophe in the history of space expansion. An experimental colonization fleet, powered by next-generation reactors, fell into an uncontrolled chain reaction. Within hours, dozens of massive vessels were torn into drifting wrecks, while superheated reactor cores, burning at thousands of degrees, burrowed deep into the surrounding asteroids.',
    corium: 'In the three centuries since, the freezing vacuum of space and extreme pressure did their work. The molten mix of nuclear fuel, steel and cosmic minerals slowly cooled, crystallizing into a structure never seen before. Thus Corium was born: the densest and most valuable energy source in the known universe.',
    belt: 'Today, Sector K-9 is known as the Meltdown Belt. There is no law here and no megacorporations, only independent salvage captains risking their ships and crews every day for three remnants of the lost fleet.',
    scrap: '<b>SCRAP</b>: cold hull fragments tracked by long-range scanners across light-years, keeping your rig flying in one piece.',
    embers: '<b>EMBERS</b>: volatile, still-glowing isotope capsules that have become the primary trading currency across the frontier.',
    cor: '<b>$CORIUM</b>: the pure, pulsing hearts of ancient reactors, locked deep inside unstable asteroids.',
    you: 'You enter Sector K-9 as a rookie captain with a basic scanner and a standard mining laser. First, you sweep the safe sectors; then you deploy your crew onto irradiated wrecks to recover forgotten tech modules, until you finally face a live, glowing anomaly. In the Corium mine only one rule matters: cut the crystal and cool the reactor before a Thermal Meltdown consumes you.'
  };
  const three = '<ul class="lore-list"><li>' + P.scrap + '</li><li>' + P.embers + '</li><li>' + P.cor + '</li></ul>';

  /* ---------- ekran wprowadzający (3 slajdy) ---------- */
  const SLIDES = [
    ['THE CATASTROPHE', P.crash, 'lore_1'],
    ['THE BIRTH OF CORIUM', P.corium + '<br><br>' + P.belt, 'lore_2'],
    ['YOUR CONTRACT', P.you, 'lore_3']
  ];
  const finish = () => {
    GI.S.introSeen = true; GI.save();
    if (!GI.S.set.tut && GI.cockpit.tutorial) setTimeout(() => GI.cockpit.tutorial(0), 250);
  };
  const pic = (k, cls) => (GI.IMG && GI.IMG[k]) ? '<img class="lore-img ' + (cls || '') + '" alt="" src="' + GI.IMG[k] + '">' : '';
  L.pic = pic;
  L.intro = function (i) {
    i = i || 0;
    const last = i >= SLIDES.length - 1;
    GI.dialog({
      title: SLIDES[i][0] + ' (' + (i + 1) + '/' + SLIDES.length + ')',
      body: pic(SLIDES[i][2]) + '<p class="dlg-text lore-p">' + SLIDES[i][1] + '</p>' + (last ? three : ''),
      buttons: [{ t: last ? 'BEGIN' : 'SKIP', fn: finish }].concat(last ? [] : [{ t: 'NEXT', cls: 'primary', fn: () => { GI.tg.haptic('select'); L.intro(i + 1); } }])
    });
  };
  GI.startupHooks = (GI.startupHooks || []).concat(() => { if (!GI.S.introSeen) setTimeout(() => (GI.i18n && !GI.i18n.chosen() ? GI.i18n.choose(() => L.intro(0)) : L.intro(0)), 450); });

  /* ---------- opisy walut: klik w pasek u góry ---------- */
  const CUR = {
    scrap: ['SCRAP', P.scrap + '<br><br>You earn it from every Deep Space Scan and expedition and spend it on training, stabilizing the core and starting shuttles.'],
    cr: ['EMBERS', P.embers + '<br><br>A rare find: scans, expeditions, cargo pods and daily rewards give a few at a time. You spend EMBERS on lasers, mods, the shop and engineering fees.'],
    corium: ['CORIUM', P.cor + '<br><br>You can only extract it in the Corium Anomaly. It buys the better cargo pods. Test token (TON testnet), for family tests only.']
  };
  GI.on('cur.info', (el) => { const c = CUR[el.dataset.id]; if (c) { GI.tg.haptic('select'); GI.info(c[0], pic('cur_' + el.dataset.id, 'lore-ico') + '<p class="dlg-text lore-p">' + c[1] + '</p>'); } });

  /* ---------- CAPTAIN'S LOG: 3 rozdziały odblokowywane postępem ---------- */
  const CH = [
    { t: 'CHAPTER 1 · THE CATASTROPHE', img: 'lore_1', body: () => P.crash + '<br><br>' + P.corium, ok: () => true },
    { t: 'CHAPTER 2 · THE MELTDOWN BELT', img: 'lore_4', body: () => P.belt + three, hint: 'LOCKED — COMPLETE YOUR FIRST SALVAGE OP',
      ok: (S) => (S.stats.expeds || 0) > 0 || ((S.exped && S.exped.runs) || 0) > 0 || !!(S.exped && S.exped.active) },
    { t: 'CHAPTER 3 · YOUR CONTRACT', img: 'lore_3', body: () => P.you, hint: 'LOCKED — ENTER THE CORIUM ANOMALY',
      ok: (S) => (S.stats.mines || 0) > 0 || !!S.mine.active || ((S.mine.stats.total.runs) || 0) > 0 }
  ];
  L.html = function () {
    const S = GI.S;
    return CH.map((c) => c.ok(S)
      ? `<div class="card lore-ch"><h3>${c.t}</h3>${pic(c.img)}<p class="dlg-text lore-p">${c.body()}</p></div>`
      : `<div class="card lore-ch locked"><h3>${c.t}</h3>${pic(c.img, 'lore-dim')}<div class="exp-lock">${GI.icon('lock')}<b>${c.hint}</b></div></div>`).join('') +
      `<div class="btn-row">${GI.btn('REPLAY INTRO', 'lore.replay', { cls: 'ghost' })}</div>`;
  };
  L.log = function () { GI.modal.open('lorelog', "CAPTAIN'S LOG", L.html); };
  GI.on('lore.replay', () => { GI.modal.close(); setTimeout(() => L.intro(0), 150); });
})();
