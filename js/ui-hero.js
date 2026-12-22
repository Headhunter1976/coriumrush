/* =========================================================
   ui-hero.js – zakładka HERO (CMDR): TRAINING, PROFESSIONS, ACHIEVEMENTS
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const D = GI.D;
  const H = (GI.hero = {});

  const TABS = [
    { id: 'train', n: 'TRAINING', icon: 'scan' },
    { id: 'prof', n: 'PROFESSIONS', icon: 'compass' },
    { id: 'ach', n: 'ACHIEVEMENTS', icon: 'trophy' }
  ];
  const tab = () => GI.S.ui.heroTab || 'train';
  const done = () => { GI.save(); H.render(); GI.refreshTop(); GI.cockpit && GI.cockpit.update && GI.cockpit.update(); };

  /* ---------- TRAINING ---------- */
  const trainReady = () => { const S = GI.S; return D.TRAIN.some((t) => {
    const c = D.trainCost(t, S.train[t.id]), i = D.trainIntCost(t, S.trainI[t.id]);
    return (c != null && GI.canPay('scrap', c)) || (i != null && GI.canPay('cr', i)); }); };
  const achReady = () => D.ACH.some((a) => { const got = GI.S.ach[a.id] || 0; return got < a.tiers.length && (GI.S.stats[a.stat] || 0) >= a.tiers[got]; });
  function trainHTML() {
    const S = GI.S, MAX = D.TRAIN_MAX;
    return D.TRAIN.map((t) => {
      const n = S.train[t.id], m = S.trainI[t.id], cost = D.trainCost(t, n), ic = D.trainIntCost(t, m);
      const okS = cost != null && GI.canPay('scrap', cost), okC = ic != null && GI.canPay('cr', ic);
      return `<div class="card train-card ${okS || okC ? 'ready' : ''}">
        <div class="train-top">
          <div class="train-ico ${GI.IMG['tr_' + t.id] ? 'emb' : ''}">${GI.IMG['tr_' + t.id] ? `<img src="${GI.IMG['tr_' + t.id]}" alt="" draggable="false">` : GI.icon(t.icon)}</div>
          <div class="train-body">
            <h3>${t.n}</h3>
            <div class="sub">${t.d}</div>
            <div class="tr-stat"><span>BONUS</span><b>+${D.trainStat(t, n, m).toFixed(2)}${t.unit}</b></div>
          </div>
        </div>
        <div class="tr-bars">
          <div class="tr-bar"><label>SCRAP</label>${GI.bar(n / MAX * 100, 'good', n + ' / ' + MAX)}</div>
          <div class="tr-bar"><label>EMBERS</label>${GI.bar(m / MAX * 100, 'cyan', m + ' / ' + MAX)}</div>
        </div>
        <div class="tr-btns">
          ${cost == null ? GI.btn('MAX', 'train.up', { cls: 'sm block', off: true }) : GI.btn('TRAIN ' + GI.cur('scrap', cost), 'train.up', { cls: 'sm block' + (okS ? ' primary' : ''), data: { id: t.id }, off: !okS })}
          ${ic == null ? GI.btn('MAX', 'train.int', { cls: 'sm block', off: true }) : GI.btn('INTENSIVE ' + GI.cur('cr', ic), 'train.int', { cls: 'sm block' + (okC ? ' primary' : ''), data: { id: t.id }, off: !okC })}
        </div></div>`;
    }).join('');
  }
  const trainAsk = (el, intensive) => {
    const t = D.TRAIN.find((x) => x.id === el.dataset.id), S = GI.S;
    if (!t) return;
    const cur = intensive ? 'cr' : 'scrap';
    const costNow = () => intensive ? D.trainIntCost(t, S.trainI[t.id]) : D.trainCost(t, S.train[t.id]);
    const content = () => {
      const cost = costNow();
      if (cost == null) return null;
      const n = S.train[t.id], m = S.trainI[t.id], n2 = intensive ? n : n + 1, m2 = intensive ? m + 1 : m;
      const T = D.TRAIN_TBL[t.tbl], tb = (arr, L) => L > 0 ? arr[L - 1] : 0;
      const b0 = intensive ? tb(T.gBonus, m) : tb(T.bBonus, n), b1 = intensive ? tb(T.gBonus, m2) : tb(T.bBonus, n2);
      return { title: (intensive ? 'INTENSIVE TRAINING: ' : 'TRAIN ') + t.n + '?', body: `<div class="kv"><span>Level</span><b>${n} / ${m} → ${n2} / ${m2}</b></div>
       <div class="kv"><span>Bonus</span><b>${b0.toFixed(2)} <span style="color:var(--amber,#f90)">+${+(b1 - b0).toFixed(2)}</span> → ${b1.toFixed(2)}</b></div>
       <div class="kv"><span>Cost</span><b>${GI.cur(cur, cost)}</b></div>`, cost };
    };
    const c0 = content();
    if (!c0) return;
    // jak w Labradorze: CONFIRM nie zamyka okna (treść odświeża się w miejscu), zamyka dopiero CANCEL
    GI.dialog({ title: c0.title, body: c0.body, buttons: [{ t: 'CANCEL' }, { t: 'CONFIRM', cls: 'primary', stay: true, fn: () => {
      const c = content(); if (!c) return null;
      if (!GI.spend(cur, c.cost, 'Training: ' + t.n)) return c;
      if (intensive) S.trainI[t.id]++; else S.train[t.id]++;
      GI.tg.haptic('success');
      done();
      GI.toast('Updated: ' + t.n, 'ok');
      return content();       // przy maksymalnym poziomie null => okno się zamyka
    } }] });
  };
  GI.on('train.up', (el) => trainAsk(el, false));
  GI.on('train.int', (el) => trainAsk(el, true));

  /* ---------- PROFESSIONS ---------- */
  const fmtB = (n, lvl) => { const sg = n.d.indexOf('−') >= 0 ? '−' : '+'; return (lvl ? sg + +(lvl * n.v).toFixed(2) + n.u : '0' + n.u) + (n.k2 ? ' · +' + (lvl * n.v2) + n.u2 : ''); };
  const spentExp = (p) => GI.S.prof.nodes[p.id].reduce((a, lvl, i) => { for (let l = 0; l < lvl; l++) a += D.profNodeCost(l, p.id); return a; }, 0);

  const profReady = () => D.PROFS.some((p) => p.nodes.some((n, i) => { const l = GI.S.prof.nodes[p.id][i]; return l < D.PROF_MAX && GI.S.prof.exp[p.id] >= D.profNodeCost(l, p.id); }));
  function profHTML() {
    const S = GI.S;
    const canAny = (p) => p.nodes.some((n, i) => { const l = S.prof.nodes[p.id][i]; return l < D.PROF_MAX && S.prof.exp[p.id] >= D.profNodeCost(l, p.id); });
    const sel = D.PROFS.find((x) => x.id === S.ui.profSel) || D.PROFS[0];
    const tabs = D.PROFS.map((p) => {
      const hot = canAny(p), im = GI.IMG['pf_' + p.id];
      return `<button class="pf-tab ${p.id === sel.id ? 'active' : ''} ${hot ? 'hot' : ''}" style="--pc:${p.color}" data-act="prof.sel" data-id="${p.id}">
        <span class="pf-emb">${im ? `<img src="${im}" alt="" draggable="false">` : GI.icon(p.icon)}</span><b>${p.n}</b>
        <em>${GI.fmt(Math.floor(S.prof.exp[p.id]))} EXP</em></button>`;
    }).join('');
    const p = sel, exp = Math.floor(S.prof.exp[p.id]);
    const nodes = p.nodes.map((n, i) => {
      const lvl = S.prof.nodes[p.id][i], max = lvl >= D.PROF_MAX, cost = D.profNodeCost(lvl, p.id);
      const can = !max && S.prof.exp[p.id] >= cost;
      return `<div class="node-wrap">
        <button class="node ${max ? 'max' : ''} ${can ? 'can' : ''} ${GI.IMG['sk_' + p.id + '_' + i] ? 'has-img' : ''} ${lvl ? '' : 'zero'}" style="--lp:${lvl / D.PROF_MAX * 100}" data-act="prof.node" data-id="${p.id}:${i}" aria-label="${n.n}">
          ${GI.IMG['sk_' + p.id + '_' + i] ? `<span class="node-in"><img src="${GI.IMG['sk_' + p.id + '_' + i]}" alt="" draggable="false"></span>` : ''}<span class="node-lvl">${lvl}</span></button>
        <button class="node-info" data-act="prof.info" data-id="${p.id}:${i}" aria-label="Info">${GI.icon('info')}</button>
        <div class="node-name">${n.n}</div>
        <div class="node-bonus">${fmtB(n, lvl).replace(' · ', '<br>')}</div>
        <div class="node-cost">${max ? 'MAX' : GI.fmt(cost) + ' EXP'}</div></div>`;
    }).join('');
    return `<div class="pf-tabs">${tabs}</div>
      <div class="card prof-card" style="--pc:${p.color}">
        <div class="prof-head"><div class="prof-ico ${GI.IMG['pf_' + p.id] ? 'emb' : ''}">${GI.IMG['pf_' + p.id] ? `<img src="${GI.IMG['pf_' + p.id]}" alt="" draggable="false">` : GI.icon(p.icon)}</div>
          <div class="prof-title"><h3>${p.n}</h3><div class="sub">${p.src}</div></div>
          ${GI.btn('RESET', 'prof.reset', { cls: 'sm danger', data: { id: p.id } })}</div>
        <div class="kv pf-exp ${canAny(p) ? 'hot' : ''}"><span>Available EXP</span><b>${GI.fmt(exp)}</b></div>
        <div class="nodes">${nodes}</div></div>
      <p class="muted small-note">Tap a circle to spend EXP on the next level (max ${D.PROF_MAX}). The first reset of each profession is free, later resets cost ${GI.fmt(D.PROF_RESET_FEE)} EMBERS.</p>`;
  }
  GI.on('prof.sel', (el) => { GI.S.ui.profSel = el.dataset.id; GI.tg.haptic('select'); H.render(); });
  const parseNode = (el) => {
    const [pid, i] = el.dataset.id.split(':');
    const p = D.PROFS.find((x) => x.id === pid);
    return { p, i: +i, n: p && p.nodes[+i] };
  };
  GI.on('prof.node', (el) => {
    const S = GI.S, { p, i, n } = parseNode(el);
    if (!n) return;
    const lvl = S.prof.nodes[p.id][i];
    if (lvl >= D.PROF_MAX) { GI.toast('Node at max level', 'amber'); return; }
    const cost = D.profNodeCost(lvl, p.id);
    if (S.prof.exp[p.id] < cost) { GI.toast('Not enough ' + p.n + ' EXP (' + cost + ' needed)', 'err'); GI.tg.haptic('error'); return; }
    S.prof.exp[p.id] -= cost;
    S.prof.nodes[p.id][i]++;
    GI.tg.haptic('success');
    GI.toast(n.n + ' → LVL ' + (lvl + 1), 'ok');
    done();
  });
  GI.on('prof.info', (el) => {
    const S = GI.S, { p, i, n } = parseNode(el);
    if (!n) return;
    const img = GI.IMG['sk_' + p.id + '_' + i];
    const content = () => {
      const lvl = S.prof.nodes[p.id][i], max = lvl >= D.PROF_MAX, cost = max ? 0 : D.profNodeCost(lvl, p.id), exp = Math.floor(S.prof.exp[p.id]);
      const ok = !max && exp >= cost;
      return { title: n.n.toUpperCase(), body: `<div class="pi-top" style="--pc:${p.color}">
          ${img ? `<span class="pi-ico"><img src="${img}" alt="" draggable="false"></span>` : ''}
          <div><div class="pi-desc">${n.d}</div><div class="pi-prof">${p.n}</div></div></div>
        ${GI.bar(lvl / D.PROF_MAX * 100, max ? 'good' : 'cyan', 'LEVEL ' + lvl + ' / ' + D.PROF_MAX)}
        <div class="pi-bonus"><div><small>NOW</small><b>${fmtB(n, lvl).replace(' · ', '<br>')}</b></div>
          ${max ? '' : `<span class="pi-arrow">→</span><div class="nx"><small>NEXT LEVEL</small><b>${fmtB(n, lvl + 1).replace(' · ', '<br>')}</b></div>`}</div>
        <div class="kv"><span>${max ? 'Status' : 'Cost'}</span><b>${max ? 'MAX LEVEL' : GI.fmt(cost) + ' EXP'}</b></div>
        <div class="kv"><span>Your ${p.n} EXP</span><b class="${ok || max ? 'up' : ''}" style="${ok || max ? '' : 'color:#ff6b7a'}">${GI.fmt(exp)}</b></div>`, ok, max, cost };
    };
    const c0 = content();
    GI.dialog({ title: c0.title, body: c0.body, buttons: [{ t: 'CLOSE' }, { t: c0.max ? 'MAX' : 'UPGRADE', cls: c0.ok ? 'primary' : '', stay: true, fn: () => {
      const lvl = S.prof.nodes[p.id][i];
      if (lvl >= D.PROF_MAX) return content();
      const cost = D.profNodeCost(lvl, p.id);
      if (S.prof.exp[p.id] < cost) { GI.toast('Not enough ' + p.n + ' EXP (' + cost + ' needed)', 'err'); GI.tg.haptic('error'); return content(); }
      S.prof.exp[p.id] -= cost; S.prof.nodes[p.id][i]++;
      GI.tg.haptic('success'); GI.toast(n.n + ' → LVL ' + (lvl + 1), 'ok');
      done();
      return content();
    } }] });
  });
  GI.on('prof.reset', (el) => {
    const p = D.PROFS.find((x) => x.id === el.dataset.id), S = GI.S;
    if (!p) return;
    const back = spentExp(p);
    if (!back) { GI.toast('Nothing to reset', 'amber'); return; }
    const free = !S.prof.resets[p.id], fee = free ? 0 : D.PROF_RESET_FEE;
    GI.confirm('RESET ' + p.n, `All nodes go back to 0 and you get <b>${GI.fmt(back)} EXP</b> back.<br>Fee: ${free ? '<b>free (first reset)</b>' : GI.cur('cr', fee)}`, () => {
      if (fee && !GI.spend('cr', fee, 'Profession reset: ' + p.n)) return;
      S.prof.resets[p.id] = (S.prof.resets[p.id] || 0) + 1;
      S.prof.exp[p.id] += back;
      S.prof.nodes[p.id] = [0, 0, 0];
      GI.toast(p.n + ' reset', 'ok');
      done();
    }, 'RESET');
  });

  /* ---------- ACHIEVEMENTS ---------- */
  function achHTML() {
    const S = GI.S;
    const stakeInc = GI.stakeBonus();
    const staker = `<div class="card ach-card"><div class="ach-top"><div class="ach-ico ${GI.IMG.ac_staker ? 'emb' : ''}">${GI.IMG.ac_staker ? `<img src="${GI.IMG.ac_staker}" alt="" draggable="false">` : GI.icon('crown')}</div>
        <div class="ach-title"><h3>STAKER</h3><div class="sub">Your best active staking boosts mining speed</div></div></div>
        <div class="kv"><span>Current bonus</span><b class="up">+${stakeInc}% yield</b></div>
        <div class="sub">${stakeInc ? 'Active stake' : 'No active stake'}</div>
        ${GI.btn('OPEN STAKING', 'ach.stake', { cls: 'sm block' })}</div>`;
    const rdy = (a) => { const g = S.ach[a.id] || 0; return g < a.tiers.length && (S.stats[a.stat] || 0) >= a.tiers[g] ? 0 : 1; };
    return staker + D.ACH.map((a, i) => ({ a, i })).sort((x, y) => rdy(x.a) - rdy(y.a) || x.i - y.i).map((o) => o.a).map((a) => {
      const val = S.stats[a.stat] || 0, got = S.ach[a.id] || 0, n = a.tiers.length;
      const next = a.tiers[Math.min(got, n - 1)], all = got >= n, can = !all && val >= next;
      const pips = a.tiers.map((t, i) => `<span class="pip"><i class="${i < got ? 'on' : val >= t ? 'rdy' : ''}"></i><small class="${i === got ? 'nx' : ''}">${GI.fmt(t)}</small></span>`).join('');
      return `<div class="card ach-card">
        <div class="ach-top"><div class="ach-ico ${GI.IMG['ac_' + a.id] ? 'emb' : ''}">${GI.IMG['ac_' + a.id] ? `<img src="${GI.IMG['ac_' + a.id]}" alt="" draggable="false">` : GI.icon(a.icon)}</div>
          <div class="ach-title"><h3>${a.n}</h3><div class="sub">${a.desc} · level ${got} / ${n}</div></div></div>
        <div class="ach-pips">${pips}</div>
        ${GI.bar(all ? 100 : Math.min(100, (val / next) * 100), can ? 'good' : 'cyan', all ? 'COMPLETED' : GI.fmt(val) + ' / ' + GI.fmt(next))}
        <div class="kv"><span>Bonus now</span><b class="up">+${+(got * a.v).toFixed(2)}${a.label}</b></div>
        ${GI.btn(all ? 'ALL CLAIMED' : 'CLAIM +' + a.v + '%', 'ach.claim', { cls: 'sm primary block', data: { id: a.id }, off: !can })}</div>`;
    }).join('');
  }
  GI.on('ach.stake', () => {
    GI.S.ui.walletTab = 'stake';
    const nb = document.querySelector('[data-tab="wallet"]'); if (nb) nb.click();
    if (GI.wallet && GI.wallet.render) GI.wallet.render();
  });
  GI.on('ach.claim', (el) => {
    const S = GI.S, a = D.ACH.find((x) => x.id === el.dataset.id);
    if (!a) return;
    let got = S.ach[a.id] || 0, claimed = 0;
    const val = S.stats[a.stat] || 0;
    while (got < a.tiers.length && val >= a.tiers[got]) { got++; claimed++; }
    if (!claimed) return;
    S.ach[a.id] = got;
    GI.toast(`${a.n}: +${+(a.v * claimed).toFixed(2)}${a.label}`, 'ok');
    GI.tg.haptic('success');
    done();
  });

  /* ---------- Render ---------- */
  GI.on('hero.tab', (el) => { GI.S.ui.heroTab = el.dataset.id; H.render(); });
  H.render = function () {
    const t = tab(), root = document.getElementById('view-hero');
    const scroll = root.scrollTop;
    const body = t === 'prof' ? profHTML() : t === 'ach' ? achHTML() : trainHTML();
    root.innerHTML = `<div class="tab-wrap">
      ${GI.subtabs(TABS.map((x) => Object.assign({}, x, { hot: x.id === 'train' ? trainReady() : x.id === 'ach' ? achReady() : x.id === 'prof' ? profReady() : false })), t, 'hero.tab')}
      <div class="tab-body">${body}</div></div>`;
    root.scrollTop = scroll;
  };
})();
