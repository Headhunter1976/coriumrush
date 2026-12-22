/* =========================================================
   app.js – inicjalizacja, przełączanie głównych zakładek, ustawienia/reset,
   główna pętla czasowa (liczniki, auto-zapis)
   Musi być ładowany jako ostatni.
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const D = GI.D;

  GI.tab = 'home';
  const VIEWS = { home: () => GI.cockpit, hero: () => GI.hero, inventory: () => GI.inventory, wallet: () => GI.wallet };

  /* Motyw tła (body[data-theme]) */
  GI.applyTheme = function () {
    document.body.setAttribute('data-theme', GI.S.cur.bg || 'deep');
  };

  /* ---------- Przełączanie zakładek ---------- */
  GI.setTab = function (t) {
    if (!VIEWS[t]) return;
    GI.tab = t;
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + t));
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === t));
    const m = VIEWS[t]();
    if (m && m.render) m.render();
    GI.tg.haptic('select');
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.nav-btn');
    if (b && b.dataset.tab) GI.setTab(b.dataset.tab);
  });

  /* ---------- Kopiowanie statystyk testu ---------- */
  GI.copyStats = function () {
    const txt = GI.journal.report();
    const done = () => GI.toast('Test report copied to clipboard', 'ok');
    const manual = () => GI.dialog({ title: 'TEST REPORT', body: `<p class="dlg-text">Copying failed. Select all and copy manually:</p><textarea id="stats-ta" class="stats-ta" readonly rows="12">${txt.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</textarea>`, buttons: [{ t: 'CLOSE' }] });
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(done, () => legacy()); return; }
    } catch (e) { /* przejdź do wersji zapasowej */ }
    legacy();
    function legacy() {
      try {
        const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;left:-9999px;top:0';
        document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, txt.length);
        const ok = document.execCommand('copy'); ta.remove();
        if (ok) done(); else manual();
      } catch (e) { manual(); }
    }
  };

  /* ---------- Ustawienia / reset ---------- */
  GI.on('app.settings', () => {
    GI.dialog({
      title: 'SETTINGS',
      body: `<p class="dlg-text">Haptics: <b>${GI.S.set.haptic === false ? 'OFF' : 'ON'}</b><br>${GI.D.NOTIFY_URL ? 'Notifications: <b>' + (GI.notify.on() ? 'ON' : 'OFF') + '</b><br>' : ''}Game mode: <b>${GI.mode() === 'normal' ? 'NORMAL' : 'TEST'}</b> <span class="muted">(${GI.mode() === 'normal' ? 'start with ' + D.START.normal.cr + ' EMBERS / ' + D.START.normal.scrap + ' SCRAP' : 'start with ' + D.START.test.cr + ' EMBERS / ' + D.START.test.scrap + ' SCRAP'})</span></p><p class="dlg-text">Pilot: <b>${GI.esc(GI.tg.name())}</b><br>Playing since: ${GI.fmtDate(GI.S.created)}<br>Total distance: ${GI.fmt(GI.S.lyTotal, 2)} LY</p>
        <p class="dlg-text muted">Progress is stored in this browser / Telegram app (localStorage).</p>`,
      buttons: [
        { t: 'CLOSE' },
        { t: GI.i18n ? GI.i18n.label() : 'LANGUAGE', fn: () => GI.i18n && GI.i18n.toggle() },
        { t: 'COPY TEST REPORT', fn: () => GI.copyStats() },
        { t: 'BACKGROUND', fn: () => GI.cycleBg() },
        ...(GI.D.NOTIFY_URL ? [{ t: 'NOTIFICATIONS: ' + (GI.notify.on() ? 'ON' : 'OFF'), fn: () => { GI.S.set.notify = !GI.notify.on(); GI.save(); GI.notify.push(); GI.toast('Notifications ' + (GI.S.set.notify ? 'on' : 'off'), 'ok'); } }] : []),
        { t: 'HAPTICS: ' + (GI.S.set.haptic === false ? 'OFF' : 'ON'), fn: () => { GI.S.set.haptic = GI.S.set.haptic === false; GI.save(); GI.toast('Haptics ' + (GI.S.set.haptic ? 'on' : 'off'), 'ok'); } },
        { t: GI.mode() === 'normal' ? 'SWITCH TO TEST MODE' : 'SWITCH TO NORMAL MODE', fn: () => {
          const to = GI.mode() === 'normal' ? 'test' : 'normal';
          GI.confirm('SWITCH TO ' + to.toUpperCase() + ' MODE?', 'Test mode starts with ' + D.START.test.cr + ' EMBERS and ' + D.START.test.scrap + ' SCRAP, normal mode with ' + D.START.normal.cr + ' EMBERS and ' + D.START.normal.scrap + ' SCRAP.<br><b>Switching starts a NEW game: your current save will be deleted.</b>', () => {
            GI.setMode(to); GI.reset(); GI.S.ui = {}; GI.applyTheme(); GI.modal.close(); GI.rerender(); GI.setTab('home');
            GI.toast(to.toUpperCase() + ' mode: new game started', 'amber');
          }, 'SWITCH');
        } },
        { t: "CAPTAIN'S LOG", fn: () => GI.lore.log() },
        { t: 'TUTORIAL', fn: () => GI.cockpit.tutorial(0) },
        { t: 'RESET PROGRESS', cls: 'danger', fn: () => GI.confirm('RESET EVERYTHING?', 'This permanently deletes your whole save. This cannot be undone.', () => {
          GI.reset();
          GI.S.ui = {};
          GI.applyTheme();
          GI.modal.close();
          GI.rerender();
          GI.setTab('home');
          GI.toast('Progress reset', 'amber');
        }, 'DELETE') }
      ]
    });
  });

  /* Wysokość widoczna naprawdę (WebView / przeglądarka mogą mieć większy "layout viewport" niż widać) */
  function setVh() {
    const vv = window.visualViewport, c = document.documentElement.clientHeight || 0;
    const h = Math.min(window.innerHeight || 9999, vv ? vv.height : 9999, c || 9999);
    if (h && h < 9999) document.documentElement.style.setProperty('--vh', (h / 100) + 'px');
  }
  setVh();
  window.addEventListener('resize', setVh);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', setVh);
  window.addEventListener('orientationchange', () => setTimeout(setVh, 200));

  /* ---------- Start ---------- */
  function start() {
    try {
      const sp = document.createElement('div'); sp.id = 'splash';
      if (GI.IMG.splash_bg) sp.style.backgroundImage = `linear-gradient(rgba(2,4,10,.35), rgba(2,4,10,.15) 40%, rgba(2,4,10,.5)), url(${GI.IMG.splash_bg})`;
      sp.innerHTML = `<img src="${GI.IMG.logo}" alt=""><b>CORIUM RUSH</b><small>SECTOR K-9 · THE MELTDOWN BELT</small>`;
      document.body.appendChild(sp);
      setTimeout(() => sp.classList.add('out'), 1600);
      setTimeout(() => sp.remove(), 2300);
    } catch (e) {}
    GI.tg.init();
    GI.load();
    if (GI.i18n) GI.i18n.start();
    GI.initWorld();
    GI.hydrateIcons();
    GI.applyOffline();
    GI.applyTheme();
    GI.refreshTop();
    GI.setTab('home');
    if (GI.cycle.state() === 'ready') GI.toast('Your cycle is complete: claim the reward', 'amber');
    GI.save();
    (GI.startupHooks || []).forEach((f) => f());
    loop();
  }

  /* ---------- Główna pętla ---------- */
  let last = Date.now(), tickN = 0;
  function loop() {
    setInterval(tick, 250);
    setInterval(() => GI.save(), 10000);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) GI.save();
      else { tick(); }
    });
    window.addEventListener('pagehide', () => GI.save());
  }
  function tick() {
    const S = GI.S, now = Date.now();
    let dt = (now - last) / 1000;
    last = now;
    if (dt <= 0) return;
    if (dt > 20) GI.refreshTop();
    GI.cockpit.tick();
    tickN++;
    if (tickN % 4 === 0) {                      // co ~1 s
      GI.refreshTop();
      if (GI.wallet && GI.wallet.tick) GI.wallet.tick();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
