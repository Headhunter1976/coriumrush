/* =========================================================
   sector.js – WSPÓLNA KOPALNIA ("Sector Anomaly"), jedna dla wszystkich graczy.
   Stan, losowanie i nagrody liczy serwer (Worker); gra pokazuje stan i wysyła akcje.
   Działa tylko w Telegramie (jak wypłaty). CORIUM zabezpieczone (EVACUATE) trafia na konto w grze.
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const X = (GI.sector = { state: null, err: '', busy: false, last: 0 });
  const NANO = 1e9;
  const cor = (n) => GI.fmt(n / NANO, 2);
  const view = () => GI.S.ui.mineView || 'own';
  const open = () => GI.modal && GI.modal.id === 'mine' && view() === 'sector';

  X.available = () => !!(GI.chain && GI.chain.available());

  /* CORIUM zabezpieczone na serwerze doliczamy do konta w grze (tylko różnicę względem tego, co już dostaliśmy) */
  X.apply = (m) => {
    if (!m) return;
    X.state = m;
    const S = GI.S, diff = (m.you.banked || 0) / NANO - (S.sBank || 0);
    if (diff > 1e-9) { S.sBank = (m.you.banked || 0) / NANO; GI.add('corium', diff, 'Sector Anomaly: cargo secured'); GI.save(); GI.refreshTop && GI.refreshTop(); }
  };
  X.fetch = async (force) => {
    if (!X.available() || X.busy) return;
    if (!force && Date.now() - X.last < 4000) return;
    X.last = Date.now(); X.busy = true;
    try {
      const j = await GI.chain.call('mine_state');
      if (j && j.ok) { X.err = ''; X.apply(j.mine); } else X.err = (j && j.error) || 'Server error';
    } catch (e) { X.err = /HTTP 401|403/.test(String(e && e.message)) ? 'Server rejected the login: open the game from Telegram' : 'No connection to the server'; }
    X.busy = false;
    if (open()) GI.modal.refresh();
  };

  const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  const BAND = { stable: ['STABLE', 'good', 92], unstable: ['UNSTABLE', '', 50], critical: ['CRITICAL', 'bad', 18] };

  function statsHTML(st) {
    const row = (lab, w) => `<div class="kv"><span>${lab}</span><b>${w.dig} ⛏ · ${w.repair} 🔧 · ${w.visitors} 👤${w.collapse ? ' · ' + w.collapse + ' ✖' : ''}</b></div>`;
    return `<div class="card mine-stats"><h3>SECTOR ACTIVITY</h3>
      ${row('Last 30 min', st.stats.m30)}${row('Last hour', st.stats.h1)}${row('Last 2 hours', st.stats.h2)}
      <div class="sub">⛏ extractions · 🔧 stabilizations · 👤 pilots · ✖ meltdowns</div>
      <div class="kv"><span>Meltdowns today</span><b>${st.collapses}</b></div></div>`;
  }

  X.html = function () {
    if (!X.available()) return '<div class="card"><p class="dlg-text">The Sector Anomaly is shared by all pilots, so it works only when the game is opened inside Telegram.</p></div>';
    const m = X.state;
    if (!m) { X.fetch(true); return `<div class="card"><p class="dlg-text" style="text-align:center">${X.err ? GI.esc(X.err) : 'Connecting to the sector…'}</p></div>`; }
    const now = Date.now(), y = m.you, c = m.cfg;
    const coll = m.status === 'collapsed', dep = m.status === 'depleted';
    const b = BAND[m.band] || ['', '', 50];
    const art = GI.anomalySVG(coll || dep ? 0 : b[2], coll || dep ? 'dead' : '', 'yellow');
    const cdLeft = Math.max(0, y.nextAct - now), evLeft = Math.max(0, y.evacUntil - now);
    const can = !coll && !dep && cdLeft <= 0;
    const canDig = can && evLeft <= 0;
    const statusChip = coll ? `<span class="chip bad">COLLAPSED · reopens in ${mmss(m.reopenAt - now)}</span>`
      : dep ? '<span class="chip amber">DEPLETED until 00:00 UTC</span>' : `<span class="chip on">ONLINE</span> <span class="chip ${b[1] === 'bad' ? 'bad' : b[1] === 'good' ? 'on' : 'amber'}">CORE ${b[0]}</span>`;
    const btn = (act, label, sub, ok, cls) => `<button class="btn ${cls} mine-act ${ok ? '' : 'disabled'}" data-act="sector.act" data-id="${act}"><span>${label}</span><small>${sub}</small></button>`;
    return `<div class="mine-art">${art}</div>
      <div class="card"><h3>SECTOR ANOMALY</h3>
        <div class="kv"><span>Status</span><b>${statusChip}</b></div>
        <div class="kv"><span>Daily reserve</span><b>${m.poolPct}%</b></div>${GI.bar(m.poolPct, m.poolPct > 25 ? 'cyan' : 'bad', m.poolPct + '%')}
        <div class="sub">Shared by all pilots. Resets at 00:00 UTC (in ${mmss(m.dayEnds - now)}).</div></div>
      <div class="card mine-loot"><h3>CARGO ON BOARD</h3>
        <div class="kv"><span>CORIUM (lost if the core collapses)</span><b>${GI.cur('corium', cor(y.pending))}</b></div>
        <div class="kv"><span>Secured so far</span><b>${GI.cur('corium', cor(y.banked))}</b></div>
        <div class="kv"><span>Extracted / Stabilized</span><b>${y.digs} / ${y.repairs}</b></div></div>
      <div class="btn-row" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        ${btn('dig', 'EXTRACT', coll || dep ? 'closed' : cdLeft > 0 ? mmss(cdLeft) : evLeft > 0 ? 'cooling ' + mmss(evLeft) : 'ready', canDig, 'primary')}
        ${btn('repair', 'STABILIZE', coll || dep ? 'closed' : cdLeft > 0 ? mmss(cdLeft) : 'ready', can, 'cyan')}</div>
      <div class="btn-row">${GI.btn('EVACUATE · SECURE CARGO', 'sector.act', { cls: 'block', icon: 'deposit', data: { id: 'evac' }, off: coll || !(y.pending > 0) })}</div>
      <p class="muted small-note" style="text-align:center">EVACUATE banks your cargo, then you cannot extract for ${c.evacMin} min.</p>
      ${X.err ? `<div class="sub warn">${GI.esc(X.err)}</div>` : ''}
      ${statsHTML(m)}`;
  };

  /* przełącznik w oknie ANOMALY: osobista | wspólna */
  X.wrap = function (own) {
    const v = view();
    const sw = `<div class="switch cyan" style="margin:0 0 8px">${[['own', 'MY ANOMALY'], ['sector', 'SECTOR ANOMALY']].map((x) => `<button class="${x[0] === v ? 'active' : ''}" data-act="mine.view" data-id="${x[0]}">${x[1]}</button>`).join('')}</div>`;
    const inf = v === 'sector' ? `<button class="icon-btn" data-act="sector.info" aria-label="Rules" style="float:right;margin-top:-44px">${GI.icon('info')}</button>` : '';
    return sw + inf + (v === 'sector' ? X.html() : own());
  };
  GI.on('mine.view', (el) => { GI.S.ui.mineView = el.dataset.id === 'sector' ? 'sector' : 'own'; if (view() === 'sector') X.fetch(true); GI.modal.refresh(); });

  GI.on('sector.act', async (el) => {
    const type = el.dataset.id, m = X.state;
    if (!X.available() || X.busy || !m) return;
    X.busy = true;
    let j = null;
    try { j = await GI.chain.call('mine_act', { type }); } catch (e) { GI.toast('No connection to the server', 'err'); }
    X.busy = false;
    if (!j) return;
    if (j.mine) X.apply(j.mine);
    if (!j.ok) { GI.toast(j.error || 'Action refused', 'err'); GI.tg.haptic('error'); if (open()) GI.modal.refresh(); return; }
    const ev = j.event || {};
    if (ev.collapsed) {
      GI.tg.haptic('error');
      GI.dialog({ title: 'CORE COLLAPSE!', body: 'The Sector Anomaly collapsed. ' + (ev.lost > 0 ? 'You lost ' + cor(ev.lost) + ' CORIUM of unsecured cargo. ' : '') + 'Every pilot lost their unsecured cargo. It rebuilds in ' + j.mine.cfg.rebuildMin + ' min.', buttons: [{ t: 'OK', cls: 'primary' }] });
    } else if (ev.type === 'evac') {
      GI.tg.haptic('success');
      GI.rewardScreen({ title: 'CARGO SECURED', sub: 'Sector Anomaly', fx: 'sparks', big: `<div class="rw-amt">+${cor(ev.amount)}</div><div class="rw-lab">CORIUM</div>`, btn: 'COLLECT', onClose: () => { if (open()) GI.modal.refresh(); } });
    } else if (ev.type === 'dig') {
      GI.tg.haptic(ev.vein ? 'success' : 'select');
      GI.toast((ev.vein ? 'CRYSTAL VEIN! ' : '') + '+' + cor(ev.reward) + ' CORIUM on board', 'ok');
    } else { GI.tg.haptic('select'); GI.toast('Core stabilized: +' + cor(ev.reward) + ' CORIUM on board', 'ok'); }
    if (open()) GI.modal.refresh();
  });
  GI.on('sector.info', () => GI.info('SECTOR ANOMALY – RULES', `<ul>
    <li>One anomaly shared by <b>all pilots</b>. The server decides every result.</li>
    <li><b>EXTRACT</b> adds CORIUM to your cargo and wears the core. <b>STABILIZE</b> restores the core for everyone and adds a little cargo. Each action has a short cooldown.</li>
    <li>You only see the core band: <b>STABLE / UNSTABLE / CRITICAL</b>. The exact value is hidden, and below the safe zone every extraction can collapse the core.</li>
    <li><b>Collapse:</b> every pilot loses the cargo they have not secured, and the anomaly is closed while it rebuilds.</li>
    <li><b>EVACUATE</b> secures your cargo into your CORIUM balance. Afterwards you cannot extract for a while, so do not evacuate after every dig.</li>
    <li>There is a <b>daily reserve</b> of CORIUM for the whole sector. When it runs out the anomaly is closed until 00:00 UTC.</li>
    <li>You get a notification when a collapsed anomaly reopens.</li></ul>`));

  /* odświeżanie na żywo, gdy okno wspólnej kopalni jest otwarte */
  GI.startupHooks = (GI.startupHooks || []).concat(() => {
    setInterval(() => { if (!document.hidden && open() && X.available()) { X.fetch(false); if (X.state) GI.modal.refresh(); } }, 1000);
  });
})();
