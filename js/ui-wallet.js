/* =========================================================
   ui-wallet.js – zakładka WALLET (BANK):
   STORE, DEPOSIT / WITHDRAW, BALANCE HISTORY, REFS, STAKING, ACTIVE STAKINGS
   Wszystkie operacje są lokalne (tryb testowy) – bez prawdziwych płatności.
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const D = GI.D;
  const W = (GI.wallet = {});
  const esc = (s) => GI.esc(s);

  const TABS = [
    { id: 'store', n: 'STORE', icon: 'gift' },
    { id: 'swap', n: 'EXCHANGE', icon: 'deposit' },
    { id: 'bank', n: 'DEPOSIT / WITHDRAW', icon: 'deposit' },
    { id: 'hist', n: 'BALANCE HISTORY', icon: 'history' },
    { id: 'refs', n: 'REFS', icon: 'users' },
    { id: 'stake', n: 'STAKING', icon: 'chart' },
    { id: 'active', n: 'ACTIVE STAKINGS', icon: 'clock' }
  ];
  const tab = () => GI.S.ui.walletTab || 'store';
  const after = () => { GI.save(); GI.refreshTop(); GI.applyTheme && GI.applyTheme(); W.render(); };
  const sw = (act, cur, opts, cls) =>
    `<div class="switch ${cls || ''}">${opts.map((x) => `<button class="${x[0] === cur ? 'active' : ''}" data-act="${act}" data-id="${x[0]}">${x[1]}</button>`).join('')}</div>`;
  const msLeft = (ts) => Math.max(0, ts - Date.now());
  const promo = (p) => (p > 0 ? GI.discPrice(Math.max(1, Math.round(p * (1 - D.PROMO_PCT / 100)))) : 0);

  /* =======================================================
     STORE
     ======================================================= */
  const priceTag = (cur, base) => base === 0 ? '<span class="muted">FREE</span>'
    : GI.discPct() ? `<span class="cur-inline ${cur}">${GI.curIcon(cur)}<s class="muted">${GI.fmt(base)}</s> <b>${GI.fmt(promo(base))}</b></span>`
    : `<span class="cur-inline ${cur}">${GI.curIcon(cur)}<b>${GI.fmt(base)}</b></span>`;

  function buyBtn(kind, id, cur, base, owned, active) {
    if (active) return GI.btn('IN USE', 'store.use', { cls: 'sm block', data: { kind, id }, off: true });
    if (owned) return GI.btn('USE', 'store.use', { cls: 'sm block primary', data: { kind, id } });
    return GI.btn('BUY ' + GI.fmt(promo(base)) + ' ' + GI.curName(cur), 'store.buy', { cls: 'sm block ' + (cur === 'corium' ? 'cyan' : 'primary'), data: { kind, id } });
  }
  function storeHTML() {
    const S = GI.S, vip = GI.vipActive();
    const vipLeft = vip ? Math.ceil((S.vip - Date.now()) / 86400000) : 0;
    const bgs = D.BGS.map((b) => `<div class="card store-card"><div class="sc-art">${GI.bgPreview(b)}</div><h3>${b.n}</h3>
      <div class="sc-price">${priceTag(b.cur, b.price)}</div>${buyBtn('bg', b.id, b.cur, b.price, S.owned.bg.includes(b.id), S.cur.bg === b.id)}</div>`).join('');
    const skins = D.SKINS.map((k) => `<div class="card store-card"><div class="sc-art">${GI.skinPreview(k)}</div><h3>${k.n}</h3>
      <div class="sc-price">${priceTag(k.cur, k.price)}</div>${buyBtn('skin', k.id, k.cur, k.price, S.owned.skin.includes(k.id), S.cur.skin === k.id)}</div>`).join('');
    const frames = D.FRAMES.map((f) => `<div class="card store-card"><div class="sc-art">${GI.framePreview(f.id)}</div><h3>${f.n}</h3>
      <div class="sc-price">${priceTag(f.cur, f.price)}</div>${buyBtn('frame', f.id, f.cur, f.price, S.owned.frame.includes(f.id), S.cur.frame === f.id)}</div>`).join('');
    const elx = D.ELIXIRS.map((x) => {
      const b = GI.activeBuffs().find((q) => q.id === x.id);
      const spdOn = x.m && GI.activeBuffs().length > 0;   // blokuje tylko picie
      return `<div class="card store-card"><div class="sc-art elixir">${GI.IMG['elix_' + x.id] ? `<img src="${GI.IMG['elix_' + x.id]}" alt="">` : GI.icon('flask')}</div><h3>${x.n}</h3><div class="sub">${x.d}</div>
        ${b ? `<div class="chip on" data-end="${b.until}">ACTIVE ${GI.fmtTime(msLeft(b.until) / 1000)}</div>` : x.auto && (GI.S.autoCyc || 0) ? `<div class="chip on">QUEUED ×${GI.S.autoCyc}</div>` : ''}
        <div class="sc-price">${priceTag(x.cur, x.price)}</div>
        <div class="sub">In stock: <b>${(S.elix || {})[x.id] || 0}</b></div>
        ${GI.btn('BUY', 'store.buy', { cls: 'sm block ' + (x.cur === 'corium' ? 'cyan' : 'primary'), data: { kind: 'elixir', id: x.id } })}
        ${GI.btn('DRINK', 'store.drink', { cls: 'sm block cyan', off: !((S.elix || {})[x.id] > 0) || spdOn, data: { id: x.id } })}</div>`;
    });
    return dwheelHTML() + `
      <div class="card vip-card ${vip ? 'on' : ''}"><div class="vip-top">${GI.icon('crown')}<div><h3>${D.VIP.n}</h3>
        <div class="sub">${D.VIP.days} days · +${D.VIP.cr}% yield · +${D.VIP.spd}% cycle length · +${GI.fmt(D.VIP.daily)} EMBERS daily from the Beacon</div></div></div>
        ${vip ? `<div class="kv"><span>Active</span><b>${vipLeft} days left</b></div>` : ''}
        ${GI.btn((vip ? 'EXTEND ' : 'ACTIVATE ') + GI.fmt(promo(D.VIP.price)) + ' CORIUM', 'store.vip', { cls: 'cyan block', icon: 'crown' })}</div>
      <h4 class="sec-title">BACKGROUNDS</h4><div class="store-grid">${bgs}</div>
      <h4 class="sec-title">SCANNER BONUS ELIXIRS</h4><div class="store-grid">${elx.slice(0, 3).join('')}</div>
      <h4 class="sec-title">AUTOSCAN ELIXIRS</h4><div class="store-grid">${elx.slice(3).join('')}</div>
      <h4 class="sec-title">SHIP SKINS</h4><div class="store-grid skins-col">${skins}</div>
      <h4 class="sec-title">PROFILE FRAMES</h4><div class="store-grid">${frames}</div>`;
  }

  /* =======================================================
     DISCOUNT WHEEL (jak w Labradorze: im większa zniżka, tym mniejsza szansa; jedna zniżka na następny zakup)
     ======================================================= */
  const DW = [['4%', 4, 40, '#2f6fb5'], ['8%', 8, 28, '#b8453f'], ['12%', 12, 18, '#2f8a55'], ['16%', 16, 10, '#c8791f'], ['20%', 20, 4, '#7a4ea3']];
  const dwS = () => (GI.S.dwheel = GI.S.dwheel || { day: -1, pct: 0 });
  const dwDay = () => Math.floor(Date.now() / 864e5);
  const dwFree = () => dwS().day !== dwDay();
  let dwSpin = false;
  function dwheelHTML() {
    const n = DW.length, seg = 360 / n, R = 126, cx = 150;
    const pt = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cx + r * Math.sin(a)]; };
    const secs = DW.map((w, i) => {
      const [x1, y1] = pt(i * seg, R), [x2, y2] = pt((i + 1) * seg, R), mid = i * seg + seg / 2, [lx, ly] = pt(mid, 84);
      return `<path d="M${cx} ${cx}L${x1.toFixed(1)} ${y1.toFixed(1)}A${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}Z" fill="${w[3]}" stroke="#0b1424" stroke-width="2"/>
        <g transform="translate(${lx.toFixed(1)} ${ly.toFixed(1)}) rotate(${mid > 90 && mid < 270 ? mid + 180 : mid})"><text y="6" text-anchor="middle" font-size="22" font-weight="900" fill="#fff" stroke="#000" stroke-width=".8" paint-order="stroke">−${w[0]}</text></g>`;
    }).join('');
    const studs = Array.from({ length: 20 }, (_, i) => { const [x, y] = pt(i * 18, 137); return `<circle class="wh-stud s${i % 2}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4"/>`; }).join('');
    const free = dwFree(), pct = GI.discPct();
    const left = ((dwDay() + 1) * 864e5 - Date.now()) / 1000;
    return `<div class="card wheel-card dw-card"><h3>DISCOUNT WHEEL</h3>
      <div class="sub">One free spin per day (00:00 UTC). The bigger the discount, the lower the chance. The prize applies to your <b>next purchase</b> in the Store or in Outfitting.</div>${free ? '' : '<div class="sub">Next spin in <b>' + GI.fmtTime(left) + '</b>.</div>'}
      ${pct ? `<div class="dw-have">YOUR DISCOUNT <b>−${pct}%</b> · applied automatically to the next purchase</div>` : ''}
      <div class="wh-wrap"><div class="wh-pin"></div>
        <svg class="wh" id="dwh" viewBox="0 0 300 300">${secs}</svg>
        <img class="wh-rim" src="${GI.IMG.wheel_rim}" alt=""><img class="wh-hub" src="${GI.IMG.logo}" alt=""></div>
      ${GI.btn(free ? 'SPIN · FREE' : 'COME BACK TOMORROW', 'dw.spin', { cls: 'primary block', off: !free || dwSpin })}</div>`;
  }
  GI.on('dw.spin', () => {
    if (dwSpin || !dwFree()) return;
    const d = dwS(); d.day = dwDay();
    let t = DW.reduce((a, w) => a + w[2], 0), x = Math.random() * t, idx = 0;
    for (let i = 0; i < DW.length; i++) { x -= DW[i][2]; if (x <= 0) { idx = i; break; } }
    const seg = 360 / DW.length, target = 360 * 5 + (360 - (idx * seg + seg / 2)) + GI.rnd(-seg * 0.35, seg * 0.35);
    dwSpin = true; GI.save();
    const el = document.getElementById('dwh');
    if (el) { el.style.transition = 'transform 4s cubic-bezier(.12,.7,.1,1)'; el.style.transform = `rotate(${target}deg)`; }
    GI.tg.haptic('select');
    setTimeout(() => {
      dwSpin = false;
      const pct = DW[idx][1], old = GI.discPct(), keep = Math.max(pct, old);
      d.pct = keep; GI.save();
      GI.rewardScreen({ title: 'DISCOUNT WON!', sub: keep > pct ? 'You keep your better discount of −' + keep + '%' : 'Applies to your next purchase', art: `<img class="cap-img" src="${GI.IMG.rw_mp}" alt="" draggable="false">`, confetti: true, btn: 'CLAIM',
        big: `<div class="rw-amt">−${pct}%</div><div class="rw-lab">DISCOUNT</div>`, onClose: () => W.render() });
      W.render();
    }, 4200);
  });
  const DEF = { bg: () => D.BGS, skin: () => D.SKINS, frame: () => D.FRAMES, elixir: () => D.ELIXIRS };
  GI.on('store.use', (el) => {
    const S = GI.S, k = el.dataset.kind, id = el.dataset.id;
    if (!S.owned[k] || !S.owned[k].includes(id)) return;
    S.cur[k] = id;
    GI.tg.haptic('select');
    after();
  });
  GI.on('store.buy', (el) => {
    const S = GI.S, k = el.dataset.kind, id = el.dataset.id;
    const def = DEF[k] && DEF[k]().find((x) => x.id === id);
    if (!def) return;
    const price = promo(def.price);
    if (!GI.spend(def.cur, price, 'Store: ' + def.n)) return;
    GI.discUse();
    if (k === 'elixir') {
      S.elix = S.elix || {}; S.elix[id] = (S.elix[id] || 0) + 1;      // jak w Labradorze: eliksir trafia do zapasu, pije się go osobno
      GI.toast(def.n + ' added to your stock', 'ok');
      GI.missionProg('buyE', 1);
    } else {
      S.owned[k].push(id);
      S.cur[k] = id;
      GI.toast('Unlocked: ' + def.n, 'ok');
    }
    GI.tg.haptic('success');
    after();
  });
  GI.on('store.drink', (el) => {
    const S = GI.S, id = el.dataset.id, def = D.ELIXIRS.find((x) => x.id === id);
    if (!def || !((S.elix || {})[id] > 0)) return;
    if (def.m && GI.activeBuffs().length) { GI.toast('A speed elixir is already active', 'err'); return; }   // wiki: dwa eliksiry na ten sam parametr nie działają razem
    S.elix[id]--;
    if (def.auto) { S.autoCyc = (S.autoCyc || 0) + def.auto; GI.toast(def.n + ': ' + S.autoCyc + ' queued', 'ok'); }
    else { S.buffs = S.buffs.filter((q) => q.id !== id); S.buffs.push({ id, m: def.m, until: Date.now() + def.secs * 1000 }); GI.toast(def.n + ' active (applies from the next cycle)', 'ok'); }
    GI.tg.haptic('success');
    after();
  });
  GI.on('store.vip', () => {
    const S = GI.S, price = promo(D.VIP.price);
    if (!GI.spend('corium', price, 'Store: ' + D.VIP.n)) return;
    GI.discUse();
    const base = GI.vipActive() ? S.vip : Date.now();
    S.vip = base + D.VIP.days * 86400000;
    GI.toast(D.VIP.n + ' active for ' + D.VIP.days + ' days', 'ok');
    GI.tg.haptic('success');
    after();
  });

  /* =======================================================
     DEPOSIT / WITHDRAW  (tryb lokalny / testowy)
     ======================================================= */
  /* ---------- Wymiana: testowy TON (z połączonego portfela) -> EMBERS ---------- */
  const EXCH_RATE = () => (GI.chain && GI.chain.depInfo && GI.chain.depInfo.rate) || 100;
  const EXCH_MIN = () => (GI.chain && GI.chain.depInfo && GI.chain.depInfo.min) || 0.05;
  const bonusPct = (ton) => (ton >= 5 ? 12 : ton >= 2 ? 8 : ton >= 1 ? 5 : 0);      // te same progi ma serwer
  const embFor = (ton) => Math.floor(ton * EXCH_RATE() * (1 + bonusPct(ton) / 100) + 1e-9);
  const PACKS = [0.1, 0.5, 1, 2, 5, 10];
  const depWaiting = () => !!(GI.S.ui.depWait && Date.now() < GI.S.ui.depWait);
  const tonTxt = (x) => String(+x.toFixed(4));

  function connectBarHTML() {
    const w = GI.S.wallet, C = GI.chain;
    if (!C || !C.url()) return '<div class="sub warn">Exchange works only on the server-enabled build.</div>';
    if (!w.connected || !w.tc) return `<div class="sub">Connect a wallet first.</div><div class="btn-row">${GI.btn('CONNECT WALLET', 'bank.connect', { cls: 'primary', icon: 'link' })}</div>`;
    return `<div class="kv"><span>Paying from</span><b class="addr">${esc(shortAddr(w.addr))}</b></div>`;
  }
  function depStatusHTML() {
    const C = GI.chain, d = C && C.dep, S = GI.S;
    const rows = ((d && d.list) || []).map((x) => `<div class="kv"><span>${esc(GI.fmtDate(x.t))} · ${tonTxt(x.ton)} TON</span><b class="up">+${GI.fmt(x.embers)} EMBERS</b></div>`).join('');
    return `${depWaiting() ? '<div class="sub"><span class="chip amber">WAITING FOR THE BLOCKCHAIN…</span> This usually takes under a minute.</div>' : ''}
      ${C && C.depErr ? `<div class="sub warn">${esc(C.depErr)}</div>` : ''}
      ${rows ? '<h3 style="margin-top:10px">LAST DEPOSITS</h3>' + rows : ''}
      <div class="btn-row">${GI.btn('CHECK DEPOSITS', 'dep.check', { cls: 'ghost sm', icon: 'history', off: !(C && C.available()) })}</div>`;
  }
  function swapHTML() {
    const w = GI.S.wallet, C = GI.chain, ready = !!(C && C.available() && w.connected && w.tc) && !depBusy && !depWaiting();
    const cards = PACKS.map((ton, i) => {
      const bp = bonusPct(ton), emb = embFor(ton), n = 1 + Math.min(2, Math.floor(i / 2)), img = GI.IMG && GI.IMG.cur_cr;
      return `<div class="card store-card">${bp ? `<span class="chip on">+${bp}% BONUS</span>` : '<span style="height:21px"></span>'}
        <div class="sc-art swap-art">${img ? `<img src="${img}" alt="" style="height:${28 + i * 6}px">`.repeat(n) : GI.curIcon('cr')}</div>
        <h3>${GI.fmt(emb)} EMBERS</h3>
        <div class="sub">${GI.fmt(ton * EXCH_RATE())} base${bp ? ' + ' + GI.fmt(emb - ton * EXCH_RATE()) + ' bonus' : ''}</div>
        ${GI.btn(tonTxt(ton) + ' TON', 'swap.buy', { cls: 'sm block cyan', data: { id: String(ton) }, off: !ready })}</div>`;
    }).join('');
    return `<div class="card"><h3>EXCHANGE TON → EMBERS</h3>
        <div class="sub warn">TESTNET only: free test TON, no real value. Pay from your connected wallet.</div>
        <div class="kv"><span>Rate</span><b>1 TON = ${GI.fmt(EXCH_RATE())} EMBERS</b></div>
        ${connectBarHTML()}${depStatusHTML()}</div>
      <div class="store-grid">${cards}</div>
      <div class="sub">Want a different amount? Use the DEPOSIT / WITHDRAW tab.</div>`;
  }
  function bankHTML() {
    const S = GI.S, w = S.wallet, b = S.ui.bank || (S.ui.bank = { amt: '' }), C = GI.chain;
    const ready = !!(C && C.available() && w.connected && w.tc) && !depBusy && !depWaiting();
    return `<div class="card"><h3>ACCOUNT BALANCE</h3>
        <div class="bal-row"><div class="bal corium">${GI.curIcon('corium')}<b>${GI.fmt(S.corium, 2)}</b><em>CORIUM</em></div>
          <div class="bal scrap">${GI.curIcon('scrap')}<b>${GI.fmt(S.scrap)}</b><em>SCRAP</em></div>
          <div class="bal cr">${GI.curIcon('cr')}<b>${GI.fmtCr(S.cr)}</b><em>EMBERS</em></div></div>
        <div class="sub">Rate: 1 TON = ${GI.fmt(EXCH_RATE())} EMBERS (test TON). CORIUM is earned only in the Anomaly Mine and can be withdrawn below.</div></div>
      <div class="card"><h3>WALLET</h3>
        <div class="kv"><span>Status</span><span class="chip ${w.connected ? 'on' : ''}">${w.connected ? 'CONNECTED' : 'NOT CONNECTED'}</span></div>
        ${w.connected ? `<div class="kv"><span>Address</span><b class="addr">${esc(w.tc ? shortAddr(w.addr) : w.addr)}</b></div>` : GI.tc && GI.tc.available() ? '' : `<input type="text" id="wal-addr" placeholder="Wallet address (test)" maxlength="64" value="${esc(S.ui.addrDraft || '')}" autocomplete="off">`}
        <div class="btn-row">${GI.btn(w.connected ? 'DISCONNECT' : 'CONNECT WALLET', 'bank.connect', { cls: w.connected ? 'danger' : 'primary', icon: 'link' })}</div>
        <div class="sub warn">${GI.tc && GI.tc.available() ? 'Connects through TON Connect (TESTNET only). The game only sees your public address.' : 'Local test mode: no real blockchain transactions. In the Telegram release this panel connects to TON Connect.'}</div></div>
      <div class="card"><h3>DEPOSIT TON → EMBERS</h3>
        <input type="number" id="bank-amt" min="0" step="0.01" inputmode="decimal" placeholder="Amount of TON" value="${esc(b.amt)}">
        <div class="sub" id="bank-prev"></div>
        <div class="btn-row">${GI.btn('DEPOSIT', 'bank.go', { cls: 'cyan', icon: 'deposit', off: !ready })}</div>
        ${w.connected && w.tc ? '' : '<div class="sub">Connect a wallet first.</div>'}
        ${depStatusHTML()}</div>
      ${chainCardHTML()}`;
  }
  /* ---------- Wypłata CORIUM na TON TESTNET (serwer: testy rodzinne) ---------- */
  const shortAddr = (a) => (a && a.length > 14 ? a.slice(0, 6) + '…' + a.slice(-6) : a || '');
  const CH_ST = { queued: 'QUEUED', sending: 'SENDING', sent: 'SENT', failed: 'FAILED' };
  function chainInfoHTML() {
    const C = GI.chain, st = C.state, f = (n) => GI.fmt(n / 1e9, 4);
    if (!C.available()) return '<div class="sub warn">Available only when the game is opened inside Telegram.</div>';
    if (!st) return `<div class="sub">${C.err ? esc(C.err) : 'Loading…'}</div>`;
    const rows = (st.list || []).map((x) => `<div class="kv"><span>${esc(GI.fmtDate(x.t))} · ${esc(shortAddr(x.addr))}</span><b>${GI.fmt(x.amount, 4)} <span class="chip ${x.status === 'sent' ? 'on' : ''}">${CH_ST[x.status] || esc(x.status)}</span></b></div>${x.status === 'failed' && x.err ? `<div class="sub warn">${esc(x.err)}</div>` : ''}`).join('');
    return `${C.configured ? '' : '<div class="sub warn">Withdrawals are not enabled on the server yet.</div>'}
      ${C.err ? `<div class="sub warn">${esc(C.err)}</div>` : ''}
      <div class="kv"><span>Mined (counted by the server)</span><b>${f(st.mined)}</b></div>
      <div class="kv"><span>Spent in the game</span><b>− ${f(st.spent || 0)}</b></div>
      <div class="kv"><span>Already withdrawn</span><b>− ${f(st.withdrawn || 0)}</b></div>
      <div class="kv"><span>Available to withdraw</span><b>${f(st.avail)}</b></div>
      <div class="kv"><span>Daily limit left</span><b>${f(st.dayLeft)}</b></div>
      ${rows ? '<h3 style="margin-top:10px">LAST WITHDRAWALS</h3>' + rows : ''}`;
  }
  function chainCardHTML() {
    const C = GI.chain;
    if (!C || !C.url()) return '';
    const S = GI.S;
    return `<div class="card"><h3>WITHDRAW TO TON TESTNET</h3>
        <div class="sub warn">Family test only. Tokens go to a TESTNET wallet and have no real value.</div>
        <input type="text" id="chain-addr" placeholder="Your testnet wallet address (0Q… / kQ…)" maxlength="64" value="${esc(S.wallet.tc && S.wallet.addr ? S.wallet.addr : (S.ui.chainAddr !== undefined ? S.ui.chainAddr : (S.chainAddr || '')))}" autocomplete="off">
        <input type="number" id="chain-amt" min="0" step="0.01" inputmode="decimal" placeholder="Amount of CORIUM" value="${esc(S.ui.chainAmt || '')}">
        <div class="btn-row">${GI.btn('WITHDRAW TO TESTNET', 'chain.go', { cls: 'cyan', icon: 'withdraw', off: !C.available() })}</div>
        <div id="chain-info">${chainInfoHTML()}</div></div>`;
  }
  GI.on('chain.go', async () => {
    const C = GI.chain, S = GI.S;
    const addr = ((document.getElementById('chain-addr') || {}).value || '').trim();
    const amt = parseFloat((document.getElementById('chain-amt') || {}).value);
    const r = await C.withdraw(addr, amt);
    if (r.ok) {
      S.chainAddr = addr; S.ui.chainAmt = '';
      GI.toast('Withdrawal queued: ' + GI.fmt(r.amount, 4) + ' CORIUM', 'ok');
      GI.tg.haptic('success');
      after();
    } else { GI.toast(r.error || 'Withdrawal failed', 'err'); GI.tg.haptic('error'); }
  });
  if (GI.chain) {
    GI.chain.onUpdate = () => {
      if (GI.tab !== 'wallet' || tab() !== 'bank') return;
      const typing = document.activeElement && /^chain-/.test(document.activeElement.id || '');
      if (typing) { const e = document.getElementById('chain-info'); if (e) e.innerHTML = chainInfoHTML(); } else W.render();
    };
  }

  const bankPrev = () => {
    const a = parseFloat(GI.S.ui.bank.amt) || 0, e = document.getElementById('bank-prev');
    if (e) e.textContent = a >= EXCH_MIN() ? `You get: ${GI.fmt(embFor(a))} EMBERS` + (bonusPct(a) ? ` (incl. +${bonusPct(a)}% bonus)` : '') : `Minimum deposit: ${EXCH_MIN()} TON`;
  };
  GI.on('bank.connect', () => {
    const w = GI.S.wallet;
    if (GI.tc && GI.tc.available() && (!GI.tc.ui || w.tc || !w.connected) && GI.tc.toggle()) return;
    if (w.connected) { w.connected = false; w.addr = ''; }
    else {
      const v = ((document.getElementById('wal-addr') || {}).value || '').trim();
      w.addr = v.length >= 6 ? v : 'TEST-' + Math.random().toString(36).slice(2, 10).toUpperCase();
      w.connected = true;
      GI.S.ui.addrDraft = '';
    }
    GI.toast(w.connected ? 'Wallet connected (test)' : 'Wallet disconnected', 'ok');
    after();
  });
  /* ---- wpłata: przelew z połączonego portfela na adres serwera, potem serwer sprawdza blockchain ---- */
  let depBusy = false, polling = false;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function pollDeposit() {
    if (polling) return;
    polling = true;
    const C = GI.chain;
    while (depWaiting()) {
      await sleep(6000);
      if (document.hidden) continue;
      const before = GI.S.dEmb || 0;
      await C.depCheck(true);
      if ((GI.S.dEmb || 0) > before) { GI.S.ui.depWait = 0; break; }
    }
    polling = false;
    if (GI.S.ui.depWait && !depWaiting()) { GI.S.ui.depWait = 0; GI.toast('Payment not seen yet. Use CHECK DEPOSITS in a minute.', 'err'); }
    if (GI.tab === 'wallet') W.render();
  }
  async function depositTon(ton) {
    const C = GI.chain, S = GI.S;
    if (depBusy || depWaiting()) return;
    if (!C || !C.available()) { GI.toast('Open the game inside Telegram', 'err'); return; }
    if (!S.wallet.connected || !S.wallet.tc) { GI.toast('Connect a wallet first.', 'err'); return; }
    if (!(ton > 0)) { GI.toast('Enter an amount', 'err'); return; }
    depBusy = true; W.render();
    try {
      const info = await C.depGetInfo();
      if (!info || !info.ok) { GI.toast((info && info.error) || 'Server error', 'err'); return; }
      if (ton < info.min - 1e-9) { GI.toast('Minimum deposit: ' + info.min + ' TON', 'err'); return; }
      const r = await GI.tc.send(info.addr, Math.round(ton * 1e9), info.comment);
      if (!r.ok) { GI.toast(r.error, 'err'); return; }
      S.ui.depWait = Date.now() + 5 * 60000; S.ui.bank.amt = '';
      GI.toast('Payment sent. Waiting for the blockchain…', 'ok'); GI.tg.haptic('success');
      pollDeposit();
    } catch (e) { GI.toast('No connection to the server', 'err'); }
    finally { depBusy = false; GI.save(); if (GI.tab === 'wallet') W.render(); }
  }
  if (GI.chain) GI.chain.onDeposit = (diff) => {
    GI.S.ui.depWait = 0;
    GI.rewardScreen({ title: 'DEPOSIT RECEIVED', sub: 'Test TON exchanged for EMBERS', art: GI.IMG && GI.IMG.cur_cr ? `<img class="cap-img" src="${GI.IMG.cur_cr}" alt="" draggable="false">` : '', confetti: true, btn: 'COLLECT',
      big: `<div class="rw-amt">+${GI.fmt(diff)}</div><div class="rw-lab">EMBERS</div>`, onClose: () => { if (GI.tab === 'wallet') W.render(); } });
    if (GI.tab === 'wallet') W.render();
  };
  GI.on('bank.go', () => depositTon(parseFloat(GI.S.ui.bank.amt)));
  GI.on('swap.buy', (el) => depositTon(parseFloat(el.dataset.id)));
  GI.on('dep.check', async () => {
    const C = GI.chain; if (!C || !C.available()) return;
    const before = GI.S.dEmb || 0;
    GI.toast('Checking the blockchain…');
    const j = await C.depCheck(true);
    if (!j) GI.toast('No connection to the server', 'err');
    else if ((GI.S.dEmb || 0) === before) GI.toast(C.depErr || 'No new deposits found yet', C.depErr ? 'err' : undefined);
    if (GI.tab === 'wallet') W.render();
  });

  /* =======================================================
     BALANCE HISTORY
     ======================================================= */
  const H_PER = 12;
  function histHTML() {
    const S = GI.S, h = S.ui.hist || (S.ui.hist = { cur: 'all', range: 'all', page: 0 });
    const now = Date.now();
    const lim = { all: 0, today: new Date().setHours(0, 0, 0, 0), '7d': now - 7 * 86400000 }[h.range];
    let list = S.hist.filter((x) => (h.cur === 'all' || x.cur === h.cur) && x.t >= lim);
    const pages = Math.max(1, Math.ceil(list.length / H_PER));
    h.page = GI.clamp(h.page, 0, pages - 1);
    const view = list.slice(h.page * H_PER, (h.page + 1) * H_PER);
    const rows = view.map((x) => `<div class="hist-row"><div class="hr-l"><b>${esc(x.note)}</b><span>${GI.fmtDate(x.t)}</span></div>
      <div class="hr-r ${x.amt >= 0 ? 'plus' : 'minus'} ${x.cur}"><b>${x.amt >= 0 ? '+' : ''}${GI.fmt(x.amt, 1)} ${GI.curName(x.cur)}</b><span>bal. ${GI.fmt(x.bal, 1)}</span></div></div>`).join('');
    return `<div class="hist-filters">${sw('hist.cur', h.cur, [['all', 'ALL'], ['scrap', 'SCRAP'], ['cr', 'EMBERS'], ['corium', 'CORIUM']])}${sw('hist.range', h.range, [['all', 'ALL'], ['today', 'TODAY'], ['7d', '7 DAYS']], 'cyan')}</div>
      ${rows ? `<div class="hist-list">${rows}</div>` : GI.empty('No transactions match the filters.', 'history')}
      ${GI.pager(h.page, pages, 'hist.page')}`;
  }
  GI.on('hist.cur', (el) => { const h = GI.S.ui.hist; h.cur = el.dataset.id; h.page = 0; W.render(); });
  GI.on('hist.range', (el) => { const h = GI.S.ui.hist; h.range = el.dataset.id; h.page = 0; W.render(); });
  GI.on('hist.page', (el) => { GI.S.ui.hist.page = +el.dataset.id; W.render(); });

  /* =======================================================
     REFS
     ======================================================= */
  const refLink = () => `https://t.me/${D.BOT}?startapp=${GI.S.refs.code}`;
  function refsHTML() {
    const S = GI.S, r = S.refs, st = S.ui.refTab || 'details';
    const lv = D.REF_LEVELS.map((l) => `<div class="kv ${r.friends.length >= l.need ? 'ok' : ''}"><span>LEVEL ${l.lv} · needs ${l.need} friends</span><b>${l.pct}%</b></div>`).join('');
    let body;
    if (st === 'comm') {
      body = r.comm.length ? r.comm.map((c) => `<div class="hist-row"><div class="hr-l"><b>${esc(c.name)}</b><span>${GI.fmtDate(c.t)} · level ${c.lv}</span></div><div class="hr-r plus corium"><b>+${GI.fmt(c.corium, 2)} CORIUM</b></div></div>`).join('')
        : GI.empty('No commissions yet. Invite friends to earn CORIUM from their activity.', 'percent');
    } else if (st === 'friends') {
      body = r.friends.length ? r.friends.map((f) => `<div class="hist-row"><div class="hr-l"><b>${esc(f.name)}</b><span>joined ${GI.fmtDate(f.t)}</span></div><div class="hr-r"><b>${GI.fmt(f.earned || 0, 2)} CORIUM</b></div></div>`).join('')
        : GI.empty('No friends yet. Share your link!', 'users');
    } else {
      body = `<div class="card"><h3>COMMISSION LEVELS</h3>${lv}</div>
        <div class="card"><div class="kv"><span>Friends invited</span><b>${r.friends.length}</b></div>
        <div class="kv"><span>Total commissions</span><b>${GI.fmt(r.comm.reduce((a, c) => a + c.corium, 0), 2)} CORIUM</b></div></div>
        <div class="btn-row">${GI.mode() === 'test' ? GI.btn('+ TEST FRIEND', 'ref.test', { cls: 'ghost sm' }) : ''}</div>
        <div class="sub" style="text-align:center">Test button simulates a friend joining and earning (local mode).</div>`;
    }
    return `<div class="card"><h3>YOUR REFERRAL LINK</h3>
        <div class="ref-code"><code id="ref-link">${esc(refLink())}</code></div>
        <div class="btn-row">${GI.btn('COPY LINK', 'ref.copy', { cls: 'primary', icon: 'copy' })}</div></div>
      ${GI.subtabs([{ id: 'details', n: 'DETAILS' }, { id: 'comm', n: 'COMMISSIONS' }, { id: 'friends', n: 'FRIENDS' }], st, 'ref.tab', 'small cyan')}${body}`;
  }
  GI.on('ref.tab', (el) => { GI.S.ui.refTab = el.dataset.id; W.render(); });
  GI.on('ref.copy', () => {
    const t = refLink();
    const ok = () => GI.toast('Link copied', 'ok');
    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = t; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ok(); } catch (e) { GI.toast(t, 'amber'); }
      ta.remove();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, fallback); else fallback();
  });
  GI.on('ref.test', () => {
    if (GI.mode() !== 'test') { GI.toast('Disabled during the test', 'err'); return; }
    const r = GI.S.refs, n = r.friends.length + 1;
    r.friends.push({ name: 'friend_' + n, t: Date.now(), earned: 0 });
    const lv = GI.rndInt(1, 3), pct = D.REF_LEVELS[lv - 1].pct, spent = GI.rndInt(20, 200);
    const corium = spent * pct / 100;
    r.friends[r.friends.length - 1].earned = corium;
    r.comm.unshift({ name: 'friend_' + n, t: Date.now(), lv, corium });
    GI.add('corium', corium, 'Referral commission (test)');
    GI.toast('+' + GI.fmt(corium, 2) + ' CORIUM commission', 'ok');
    after();
  });

  /* =======================================================
     STAKING
     ======================================================= */
  const stk = () => GI.S.ui.stk || (GI.S.ui.stk = { cur: 'cr', amt: '', id: 'd1' });
  const stakeOptions = () => D.STAKES.filter((s) => !s.test || GI.S.wallet.test);
  const durTxt = (s) => (s.secs < 3600 ? s.secs / 60 + ' MIN' : s.secs < 86400 ? s.secs / 3600 + ' H' : s.secs / 86400 + ' D');
  function stakeHTML() {
    const S = GI.S, k = stk();
    if (!stakeOptions().find((x) => x.id === k.id)) k.id = 'd1';
    const tiles = stakeOptions().map((s) => `<button class="stake-tile ${s.id === k.id ? 'active' : ''}" data-act="stk.pick" data-id="${s.id}">
      <b>${s.test ? 'TEST' : durTxt(s)}</b><span class="pct">+${s.pct}%</span><em>+${s.inc}% yield bonus</em></button>`).join('');
    const pcts = [10, 25, 50, 75, 100].map((p) => `<button class="btn sm ghost" data-act="stk.pct" data-id="${p}">${p}%</button>`).join('');
    return `<div class="card stake-status"><div class="kv"><span>Active staking bonus</span><b class="up">+${GI.stakeBonus()}% yield</b></div>
        <div class="kv"><span>Balance</span><b>${GI.fmt(S[k.cur], 1)} ${GI.curName(k.cur)}</b></div></div>
      <div class="card"><div class="kv"><span>Source</span>${sw('stk.cur', k.cur, [['cr', 'EMBERS'], ['corium', 'CORIUM']], k.cur === 'corium' ? 'cyan' : '')}</div>
        <input type="number" id="stk-amt" min="0" step="1" inputmode="decimal" placeholder="Amount" value="${esc(k.amt)}">
        <div class="btn-row pcts">${pcts}</div></div>
      <div class="stake-tiles">${tiles}</div>
      <div class="card"><div class="kv"><span>Potential profit</span><b id="stk-prof" class="up">—</b></div>
        <div class="kv"><span>Payout</span><b id="stk-total">—</b></div>
        <div class="btn-row">${GI.btn('STAKE', 'stk.go', { cls: 'primary', icon: 'chart' })}</div>
        <div class="btn-row"><label class="test-toggle"><input type="checkbox" id="stk-test" ${S.wallet.test ? 'checked' : ''}> Show 1-minute test cycle</label></div></div>`;
  }
  const stkPrev = () => {
    const k = stk(), s = D.STAKES.find((x) => x.id === k.id), a = parseFloat(k.amt) || 0;
    const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
    const prof = s ? a * s.pct / 100 : 0;
    set('stk-prof', a > 0 ? '+' + GI.fmt(prof, 1) + ' ' + GI.curName(k.cur) : '—');
    set('stk-total', a > 0 ? GI.fmt(a + prof, 1) + ' ' + GI.curName(k.cur) : '—');
  };
  GI.on('stk.cur', (el) => { const k = stk(); k.cur = el.dataset.id; k.amt = ''; W.render(); });
  GI.on('stk.pick', (el) => { stk().id = el.dataset.id; W.render(); });
  GI.on('stk.pct', (el) => {
    const k = stk(), v = Math.floor(GI.S[k.cur] * (+el.dataset.id / 100));
    k.amt = String(Math.max(0, v));
    const i = document.getElementById('stk-amt'); if (i) i.value = k.amt;
    stkPrev();
  });
  GI.on('stk.go', () => {
    const S = GI.S, k = stk(), s = D.STAKES.find((x) => x.id === k.id), a = Math.floor(parseFloat(k.amt));
    if (!s || !(a > 0)) { GI.toast('Enter an amount', 'err'); return; }
    if (!GI.spend(k.cur, a, 'Stake: ' + s.n)) return;
    const now = Date.now();
    S.stakes.push({ id: GI.uid(), sid: s.id, n: s.n, cur: k.cur, amt: a, pct: s.pct, inc: s.inc, start: now, end: now + s.secs * 1000, claimed: false });
    k.amt = '';
    GI.toast('Staked ' + GI.fmt(a) + ' ' + GI.curName(k.cur), 'ok');
    GI.tg.haptic('success');
    S.ui.walletTab = 'active';
    after();
  });

  /* =======================================================
     ACTIVE STAKINGS
     ======================================================= */
  function activeHTML() {
    const S = GI.S, now = Date.now();
    if (!S.stakes.length) return GI.empty('No active stakings.', 'chart') + `<div class="btn-row">${GI.btn('NEW STAKE', 'stk.new', { cls: 'primary', icon: 'plus' })}</div>`;
    return S.stakes.map((s) => {
      const done = now >= s.end, prof = s.amt * s.pct / 100, pct = GI.clamp(((now - s.start) / (s.end - s.start)) * 100, 0, 100);
      return `<div class="card stake-card"><div class="mis-top"><h3>${esc(s.n)}</h3><span class="chip ${done ? 'on' : 'amber'}">${done ? 'READY' : '+' + s.inc + '% yield'}</span></div>
        <div class="kv"><span>Staked</span><b>${GI.fmt(s.amt)} ${GI.curName(s.cur)}</b></div>
        <div class="kv"><span>Profit</span><b class="up">+${GI.fmt(prof, 1)} ${GI.curName(s.cur)} (${s.pct}%)</b></div>
        <div class="kv"><span>${done ? 'Finished' : 'Time left'}</span><b data-sid="${s.id}" data-end="${s.end}">${done ? '—' : GI.fmtTime((s.end - now) / 1000)}</b></div>
        <div class="sbar" data-start="${s.start}" data-end2="${s.end}">${GI.bar(pct, done ? 'good' : 'cyan', Math.floor(pct) + '%')}</div>
        ${GI.btn(done ? 'CLAIM ' + GI.fmt(s.amt + prof, 1) + ' ' + GI.curName(s.cur) : 'LOCKED', 'stk.claim', { cls: 'sm primary block', data: { id: s.id }, off: !done })}</div>`;
    }).join('') + `<div class="btn-row">${GI.btn('NEW STAKE', 'stk.new', { cls: 'ghost', icon: 'plus' })}</div>`;
  }
  GI.on('stk.new', () => { GI.S.ui.walletTab = 'stake'; W.render(); });
  GI.on('stk.claim', (el) => {
    const S = GI.S, i = S.stakes.findIndex((x) => x.id === el.dataset.id), s = S.stakes[i];
    if (!s || Date.now() < s.end) return;
    S.stakes.splice(i, 1);
    const total = s.amt + s.amt * s.pct / 100;
    GI.add(s.cur, total, 'Staking payout: ' + s.n);
    GI.toast('Payout: ' + GI.fmt(total, 1) + ' ' + GI.curName(s.cur), 'ok');
    GI.tg.haptic('success');
    after();
  });

  /* ---------- Render + pola input ---------- */
  GI.on('wallet.tab', (el) => { GI.S.ui.walletTab = el.dataset.id; W.render(); });
  W.render = function () {
    const t = tab(), root = document.getElementById('view-wallet');
    const scroll = root.scrollTop;
    const body = { store: storeHTML, swap: swapHTML, bank: bankHTML, hist: histHTML, refs: refsHTML, stake: stakeHTML, active: activeHTML }[t]();
    root.innerHTML = `<div class="tab-wrap">${GI.subtabs(TABS, t, 'wallet.tab')}<div class="tab-body">${body}</div></div>`;
    root.scrollTop = scroll;
    const on = (id, ev, fn) => { const e = document.getElementById(id); if (e) e.addEventListener(ev, fn); };
    on('bank-amt', 'input', (e) => { GI.S.ui.bank.amt = e.target.value; bankPrev(); });
    on('wal-addr', 'input', (e) => { GI.S.ui.addrDraft = e.target.value; });
    on('chain-addr', 'input', (e) => { GI.S.ui.chainAddr = e.target.value; });
    on('chain-amt', 'input', (e) => { GI.S.ui.chainAmt = e.target.value; });
    on('stk-amt', 'input', (e) => { stk().amt = e.target.value; stkPrev(); });
    on('stk-test', 'change', (e) => { GI.S.wallet.test = e.target.checked; W.render(); });
    if (t === 'bank') { bankPrev(); GI.chain && GI.chain.refresh(); }
    if ((t === 'bank' || t === 'swap') && GI.chain && GI.chain.available()) { if (!GI.chain.depInfo && !GI.chain.depTried) { GI.chain.depTried = true; GI.chain.depGetInfo().then(() => { if (GI.tab === 'wallet' && tab() === t && !depBusy) W.render(); }).catch(() => {}); } if (depWaiting()) pollDeposit(); }
    if (t === 'stake') stkPrev();
  };

  /* Liczniki w otwartej zakładce (wołane co sekundę z app.js) */
  let lastDone = -1;
  W.tick = function () {
    if (GI.tab !== 'wallet') return;
    const now = Date.now();
    document.querySelectorAll('#view-wallet [data-end]').forEach((e) => {
      const left = (+e.dataset.end - now) / 1000;
      if (e.dataset.sid) { if (left > 0) e.textContent = GI.fmtTime(left); }
      else e.textContent = 'ACTIVE ' + GI.fmtTime(left);
    });
    document.querySelectorAll('#view-wallet .sbar').forEach((e) => {    // pasek postępu na żywo
      const a = +e.dataset.start, z = +e.dataset.end2, pc = GI.clamp((now - a) / (z - a) * 100, 0, 100);
      const i = e.querySelector('i'), sp = e.querySelector('span');
      if (i) i.style.width = pc + '%';
      if (sp) sp.textContent = Math.floor(pc) + '%';
    });
    if (tab() === 'active') {
      const n = GI.S.stakes.filter((s) => now >= s.end).length;
      if (lastDone !== -1 && n !== lastDone) W.render();
      lastDone = n;
    } else lastDone = -1;
  };
})();
