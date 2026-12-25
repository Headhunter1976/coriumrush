/* =========================================================
   sector.js – WSPÓLNA KOPALNIA ("Sector Anomaly"), jedna dla wszystkich graczy.
   Stan, losowanie i nagrody liczy serwer (Worker); gra pokazuje stan i wysyła akcje.
   Działa tylko w Telegramie (jak wypłaty). CORIUM zabezpieczone (koniec wyprawy lub stabilizacja) trafia na konto w grze.
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const X = (GI.sector = { state: null, err: '', busy: false, last: 0 });
  const NANO = 1e9;
  const cor = (n) => GI.fmt(n / NANO, 2);
  const view = () => GI.S.ui.mineView || (X.available() ? 'sector' : 'own');
  const open = () => GI.modal && GI.modal.id === 'mine' && view() === 'sector';

  /* te same warunki wejścia co w kopalni osobistej: statek musi być wolny */
  X.blocked = () => {
    const S = GI.S;
    if (GI.cycle && GI.cycle.asleep && GI.cycle.asleep()) return 'Your commander is in hibernation – finish one deep space scan to wake up';
    if (S.exped && S.exped.active) return 'Ship busy on an expedition';
    if (GI.canMine && !GI.canMine()) return 'The Basic Laser cannot extract here – equip a crafted or bought laser';
    if (S.cycle && S.cycle.state !== 'idle') return 'Finish and claim your scan first';
    return '';
  };
  X.fee = (m) => Math.max(0, Math.round(GI.mineCore.mineFee() * ((m && m.cfg && m.cfg.feeMult != null) ? m.cfg.feeMult : 1)));      // jak w kopalni osobistej: wg klasy lasera
  X.available = () => !!(GI.chain && GI.chain.available());

  /* CORIUM zabezpieczone na serwerze doliczamy do konta w grze (tylko różnicę względem tego, co już dostaliśmy) */
  X.apply = (m) => {
    if (!m) return;
    const prev = X.state;
    X.state = m;
    { const y = m.you || {}, now = Date.now(); GI.S.secBusy = m.status === 'open' && (y.cur || y.runEnd > now || y.waitUntil > now) ? Math.max(y.runEnd || 0, y.waitUntil || 0, now + 60000) : 0; }   // statek zajęty w kopalni sektora: blokuje skan, wyprawy i zmianę lasera
    if (m.status === 'collapsed' && m.reopenAt !== X.seenCollapse) {          // zawał zgłaszamy raz, także gdy nastąpił pod nieobecność gracza
      X.seenCollapse = m.reopenAt;
      const kept = prev && prev.you ? Math.max(0, ((m.you.banked || 0) - (prev.you.banked || 0))) : 0;
      const lost = prev && prev.you ? Math.max(0, prev.you.pending - kept) : 0;
      const injured = (m.you.lockUntil || 0) > Date.now();
      if (prev && open()) {
        GI.tg.haptic('error');
        if (kept > 0 || lost > 0 || injured) {
          const bad = lost > 0 || injured, ic = (n) => GI.icon(n);
          GI.rewardScreen({
            title: 'CORE COLLAPSE!', fx: bad ? 'smoke' : 'sparks', btn: 'OK',
            sub: bad ? 'The core gave way. Your unsecured cargo is lost and you are injured.' : 'Thanks to your stabilizing, your cargo is safe.',
            big: `<div class="exp-res-img sec-collapse${bad ? ' fail' : ''}">${GI.anomalySVG(0, 'dead', m.cfg.color || 'yellow')}</div>`,
            items: [bad ? { icon: GI.curIcon('corium'), txt: '−' + cor(lost) } : { icon: GI.curIcon('corium'), txt: '+' + cor(kept) },
              bad ? { icon: ic('skull'), txt: m.cfg.lockH + ' H' } : { icon: ic('shield'), txt: 'SAFE' },
              { icon: ic('clock'), txt: m.cfg.rebuildMin + ' MIN' }],
            onClose: () => { if (open()) GI.modal.refresh(); }
          });
        } else GI.toast('The Sector Anomaly collapsed. It rebuilds in ' + m.cfg.rebuildMin + ' min.', 'err');
      }
    } else if (prev && prev.you && prev.you.runEnd > 0 && !(m.you.runEnd > 0) && m.status !== 'collapsed' && open()) {       // koniec wyprawy: ładunek zabezpieczony automatycznie
      const got = ((m.you.banked || 0) - (prev.you.banked || 0)) / NANO;
      if (got > 1e-9) { GI.tg.haptic('success'); GI.rewardScreen({ title: 'RUN COMPLETE', sub: 'Cargo secured', fx: 'sparks', big: `<div class="rw-amt">+${GI.fmt(got, 2)}</div><div class="rw-lab">CORIUM</div>`, btn: 'COLLECT', onClose: () => { if (open()) GI.modal.refresh(); } }); }
      else GI.toast('Your run is over.', 'ok');
    }
    const S = GI.S, diff = (m.you.banked || 0) / NANO - (S.sBank || 0);
    if (diff > 1e-9) { S.sBank = (m.you.banked || 0) / NANO; GI.add('corium', diff, 'Sector Anomaly: cargo secured'); GI.save(); GI.refreshTop && GI.refreshTop(); }
  };
  X.fetch = async (force) => {
    if (!X.available() || X.busy) return;
    const due = X.state && X.state.you && X.state.you.cur && Date.now() >= X.state.you.curEnd - 300;   // akcja właśnie się kończy: pytaj częściej
    if (!force && Date.now() - X.last < (due ? 1200 : 4000)) return;
    X.last = Date.now(); X.busy = true; const ver = X.ver || 0;
    try {
      const j = await GI.chain.call('mine_state');
      if (j && j.ok) { X.err = ''; if (ver === (X.ver || 0)) X.apply(j.mine); }      // odpowiedź starsza niż Twoja akcja nie nadpisuje nowszego stanu else X.err = (j && j.error) || 'Server error';
    } catch (e) { X.err = /HTTP 401|403/.test(String(e && e.message)) ? 'Server rejected the login: open the game from Telegram' : 'No connection to the server'; }
    X.busy = false;
    if (open()) GI.modal.refresh();
  };

  const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  const VN = { red: 'CRITICAL CORE (+30%)', yellow: 'ACTIVE ANOMALY', green: 'DORMANT ASTEROID (−8%)' };
  const BAND = { stable: ['STABLE', 'good', 92], unstable: ['UNSTABLE', '', 50], critical: ['CRITICAL', 'bad', 18] };

  function statsHTML(st) {
    const row = (lab, w) => `<div class="kv"><span>${lab}</span><b>${w.dig} ⛏ · ${w.repair} 🔧 · ${w.visitors} 👤${w.collapse ? ' · ' + w.collapse + ' ✖' : ''}</b></div>`;
    return `<div class="card mine-stats"><h3>SECTOR ACTIVITY</h3>
      <div class="kv"><span>In the mine now</span><b>${st.inside || 0} 👤${st.status === 'open' && (st.you.runEnd > Date.now() || st.you.waitUntil > Date.now()) ? ' · you are inside' : ''}</b></div>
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
    const coreV = typeof m.core === 'number' ? m.core : (m.band === 'stable' ? 90 : m.band === 'unstable' ? 50 : 20);
    const art = GI.anomalySVG(coll || dep ? 0 : coreV, coll || dep ? 'dead' : '', c.color || 'yellow');
    const statusChip = coll ? `<span class="chip bad">COLLAPSED · reopens in ${mmss(m.reopenAt - now)}</span>`
      : dep ? '<span class="chip amber">DEPLETED until 00:00 UTC</span>' : `<span class="chip on">ONLINE</span> <span class="chip ${b[1] === 'bad' ? 'bad' : b[1] === 'good' ? 'on' : 'amber'}">CORE ${b[0]}</span>`;
    const au = y.auto, cur = y.cur, injured = y.lockUntil > now, waiting = y.waitUntil > now && !cur && !(y.runEnd > now), inRun = y.runEnd > now || !!cur || waiting, runLeft = Math.max(0, y.runEnd - now), nm = (a) => (a === 'dig' ? 'EXTRACT' : 'STABILIZE');
    const btn = (act, label, ok, cls) => {
      const on = cur === act, queued = !!cur && au === act && cur !== act, left = Math.max(0, y.curEnd - now);
      const sub = coll || dep ? 'closed' : !inRun ? 'enter first' : on ? 'IN PROGRESS · ' + (left > 0 ? mmss(left) : 'now') : queued ? 'NEXT' : cur ? 'tap to queue' : 'tap to start';
      return `<button class="btn ${cls} mine-act ${ok ? '' : 'disabled'} ${on ? 'is-active' : ''} ${queued ? 'is-queued' : ''}" data-act="sector.auto" data-id="${act}"><span>${label}</span><small>${sub}</small></button>`;
    };
    const extra = Math.max(0, Math.min(c.maxExtra || 0, Math.floor((GI.staminaCycle && GI.staminaCycle()) || 0)));
    const noEntry = !inRun && !injured && y.entriesLeft <= 0;
    const run = !inRun ? `<div class="mine-status">${injured ? 'YOU ARE INJURED' : noEntry ? 'ONE ENTRY PER DAY' : 'ENTER TO START YOUR RUN'}</div>`
      : cur ? `<div class="mine-status">NOW: ${nm(cur)}${au && au !== cur ? ' · NEXT: ' + nm(au) : ' · REPEATS'} · run ends in ${mmss(runLeft)}</div>`
      : waiting ? `<div class="mine-status">PICK AN ACTION · ${Math.round((y.runLen || 0) / 60000)} min run starts with your first action</div>`
      : `<div class="mine-status">PICK AN ACTION · run ends in ${mmss(runLeft)}</div>`;
    const blk = inRun || injured || noEntry || coll || dep ? '' : X.blocked();
    const enter = inRun ? '' : noEntry ? `<div class="btn-row"><button class="btn block mine-act disabled"><span>ALREADY ENTERED TODAY</span><small>Next entry in ${mmss(y.nextEntry - now)} (00:00 UTC)</small></button></div>` : injured ? `<div class="btn-row"><button class="btn block mine-act disabled"><span>INJURED</span><small>Cannot enter for ${mmss(y.lockUntil - now)}</small></button></div>`
      : `<div class="btn-row"><button class="btn primary block mine-act ${coll || dep || blk ? 'disabled' : ''}" data-act="sector.enter"><span>ENTER THE ANOMALY</span><small>Fee ${X.fee(m)} EMBERS · run ${c.sessionMin + extra} min</small></button></div>${blk ? `<div class="sub warn" style="text-align:center">${blk}</div>` : ''}`;
    return `<div class="mine-head"><div class="mine-art">${art}</div><button class="icon-btn" data-act="sector.info" aria-label="Rules">${GI.icon('info')}</button></div>
      <div class="card"><h3>SECTOR ANOMALY</h3>
        <div class="kv"><span>Status</span><b>${statusChip}</b></div>
        <div class="kv"><span>Today's anomaly</span><b>${VN[c.color] || VN.yellow}</b></div>
        <div class="sub">1 stabilization per ${c.dpr} extractions keeps your cargo in a collapse.</div>
        <div class="kv"><span>Daily reserve</span><b>${m.poolPct}%</b></div>${GI.bar(m.poolPct, m.poolPct > 25 ? 'cyan' : 'bad', m.poolPct + '%')}
        <div class="sub">Shared by all pilots. Resets at 00:00 UTC (in ${mmss(m.dayEnds - now)}).</div>
        ${coll || dep ? '' : `<div class="kv"><span>Anomaly core</span><b>${coreV}%</b></div>${GI.bar(coreV, coreV > 60 ? 'good' : coreV > 35 ? '' : 'bad', coreV + '%')}
        <div class="sub">EXTRACT wears the core, STABILIZE repairs it. When the core reaches 0% the anomaly collapses.</div>`}</div>
      <div class="card mine-loot"><h3>CARGO ON BOARD</h3>
        <div class="kv"><span>CORIUM (secured when your run ends)</span><b>${GI.cur('corium', cor(y.pending))}</b></div>
        <div class="kv"><span>Secured so far</span><b>${GI.cur('corium', cor(y.banked))}</b></div>
        ${inRun ? `<div class="kv"><span>Extracted this run</span><b>${y.runDigs}</b></div>
        <div class="kv"><span>Stabilized this run</span><b>${y.runRepairs}</b></div>
        <div class="kv"><span>Stabilizations needed to be safe</span><b class="${y.runRepairs * c.dpr >= y.runDigs ? 'good' : 'warn'}">${Math.ceil(y.runDigs / c.dpr)}</b></div>` : ''}
      ${run}${enter}
      <div class="btn-row" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        ${btn('dig', 'EXTRACT', inRun && !coll && !dep, 'primary')}
        ${btn('repair', 'STABILIZE', inRun && !coll && !dep, 'cyan')}</div>
      <p class="muted small-note" style="text-align:center">You cannot leave early: cargo is secured when your run ends. A collapse costs you all of it, unless you stabilized enough (the ratio depends on the anomaly colour) to keep your cargo. Otherwise you are also injured for 72 h. Stabilizing pays at once.</p>
      ${X.err ? `<div class="sub warn">${GI.esc(X.err)}</div>` : ''}
      ${statsHTML(m)}`;
  };

  /* przełącznik w oknie ANOMALY: osobista | wspólna */
  X.wrap = function (own) {
    const v = view();
    const sw = `<div class="switch cyan" style="margin:0 0 8px">${[['sector', 'SECTOR ANOMALY'], ['own', 'MY ANOMALY']].map((x) => `<button class="${x[0] === v ? 'active' : ''}" data-act="mine.view" data-id="${x[0]}">${x[1]}</button>`).join('')}</div>`;
    return sw + (v === 'sector' ? X.html() : own());
  };
  GI.on('mine.view', (el) => { GI.S.ui.mineView = el.dataset.id === 'sector' ? 'sector' : 'own'; if (view() === 'sector') X.fetch(true); GI.modal.refresh(); });

  async function call(action, type, ext) {
    if (!X.available() || !X.state) return null;
    for (let i = 0; i < 60 && X.busy; i++) await new Promise((r) => setTimeout(r, 100));      // trwa odpytywanie o stan: poczekaj, zamiast gubić dotknięcie
    if (X.busy) return null;
    X.busy = true;
    let j = null;
    try { j = await GI.chain.call(action, Object.assign({ type }, ext || {})); } catch (e) { GI.toast('No connection to the server', 'err'); }
    X.busy = false; X.ver = (X.ver || 0) + 1;
    if (!j) return null;
    if (j.mine) X.apply(j.mine);
    if (!j.ok) { GI.toast(j.error || 'Action refused', 'err'); GI.tg.haptic('error'); }
    if (open()) GI.modal.refresh();
    return j.ok ? j : null;
  }
  /* wybór akcji: powtarza się sama co minutę przez całą sesję (także przy zamkniętej grze); ponowne wybranie drugiej akcji przełącza */
  GI.on('sector.auto', async (el) => {
    const j = await call('mine_auto', el.dataset.id);
    if (!j || el.dataset.id === 'off') return;
    GI.tg.haptic('select');
    const s = X.state && X.state.you;
    if (s && s.cur) GI.toast(s.cur === el.dataset.id ? 'Started: ' + (s.cur === 'dig' ? 'EXTRACT' : 'STABILIZE') + ', result in ' + mmss(s.curEnd - Date.now()) : 'Queued next: ' + (el.dataset.id === 'dig' ? 'EXTRACT' : 'STABILIZE'), 'ok');
  });
  GI.on('sector.enter', async () => {
    const m = X.state; if (!m || m.status !== 'open') return;
    const blk = X.blocked(); if (blk) { GI.toast(blk, 'err'); GI.tg.haptic('error'); return; }
    if (m.you.entriesLeft <= 0) { GI.toast('You already entered the anomaly today', 'err'); GI.tg.haptic('error'); return; }
    const fee = X.fee(m);
    if (!GI.canPay('cr', fee)) { GI.toast('Not enough EMBERS', 'err'); GI.tg.haptic('error'); return; }
    const extra = Math.max(0, Math.min(m.cfg.maxExtra || 0, Math.floor((GI.staminaCycle && GI.staminaCycle()) || 0)));
    const j = await call('mine_enter', '', { extra });
    if (!j) return;
    if (fee > 0) GI.spend('cr', fee, 'Sector Anomaly entry');
    GI.save(); GI.refreshTop && GI.refreshTop(); GI.tg.haptic('success');
    GI.toast('Entered the anomaly · the timer starts with your first action', 'ok');
  });
  GI.on('sector.act', async (el) => {
    const j = await call('mine_act', el.dataset.id);
    if (!j) return;
    const ev = j.event || {};
    if (ev.type === 'evac') {
      GI.tg.haptic('success');
      GI.rewardScreen({ title: 'CARGO SECURED', sub: 'Sector Anomaly', fx: 'sparks', big: `<div class="rw-amt">+${cor(ev.amount)}</div><div class="rw-lab">CORIUM</div>`, btn: 'COLLECT', onClose: () => { if (open()) GI.modal.refresh(); } });
    }
  });
  GI.on('sector.info', () => GI.info('SECTOR ANOMALY – RULES', `<ul>
    <li>One anomaly shared by <b>all pilots</b>. The server decides every result. Its colour is the same for everyone and changes daily at 00:00 UTC: <b>Critical Core</b> (red, +30% yield, 1 stabilization per 3 extractions), <b>Active Anomaly</b> (yellow, base, 1:6), <b>Dormant Asteroid</b> (green, −8%, 1:18).</li>
    <li><b>ENTER</b> the anomaly for a fee in EMBERS, <b>once per day</b> (resets at 00:00 UTC). Your own run timer (15 minutes + 1 minute per full point of your Stamina) starts with your first action. You cannot leave early.</li>
    <li><b>EXTRACT</b> adds CORIUM to your cargo and wears the core. <b>STABILIZE</b> restores the core for everyone and pays a small reward <b>at once</b>. Tap an action once: it takes a minute, pays out at the end and then <b>repeats by itself</b>, even when the game is closed. Tap the other action to queue it after the current one.</li>
    <li>The <b>core bar</b> shows how stable the anomaly is (rounded to 5%, exact below 10%). The anomaly collapses only when the core drops to 0%. Low core = danger, so STABILIZE in time.</li>
    <li>When your timer ends, your extracted cargo is <b>secured automatically</b> into your CORIUM balance.</li>
    <li><b>Collapse:</b> the anomaly is closed while it rebuilds. If you stabilized enough in your run (the ratio depends on today's colour: red 1:3, yellow 1:6, green 1:18), you keep all of your cargo. Otherwise you lose it and you are <b>injured: no entry for 72 h</b>. Rewards for stabilizing are already yours.</li>
    <li>There is a <b>daily reserve</b> of CORIUM for the whole sector. When it runs out the anomaly is closed until 00:00 UTC.</li>
    <li>You get a notification when your run ends, when the core collapses, and when a collapsed anomaly reopens.</li></ul>`));

  /* odświeżanie na żywo, gdy okno wspólnej kopalni jest otwarte */
  GI.startupHooks = (GI.startupHooks || []).concat(() => {
    setInterval(() => { if (!document.hidden && open() && X.available()) { X.fetch(false); if (X.state) GI.modal.refresh(); } }, 1000);
  });
})();
