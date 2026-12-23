/* =========================================================
   chain.js – wypłaty CORIUM na TON TESTNET (tylko testy rodzinne).
   Salda i wypłaty prowadzi serwer (ten sam Worker co powiadomienia). Gra tylko zgłasza ile
   wykopała / wydała, prosi o wypłatę i pokazuje status. Wypłacone CORIUM znika z konta w grze;
   jeśli wypłata się nie uda, serwer ją anuluje i saldo wraca (patrz C.apply).
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const C = (GI.chain = {});
  const NANO = 1e9;

  C.url = () => ((GI.D && GI.D.NOTIFY_URL) || '').replace(/\/$/, '');
  C.initData = () => { try { return (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || ''; } catch (e) { return ''; } };
  C.available = () => !!(C.url() && C.initData());
  C.mined = () => { const m = GI.S.mine; return (m && m.stats && m.stats.total && m.stats.total.corium) || 0; };
  C.spent = () => Math.max(0, (GI.S.cSpent || 0) - GI.cFreeInit());      // wydatki ponad CORIUM spoza kopalni (te serwer odejmuje od wykopanych)
  C.state = null;       // ostatni stan z serwera (kwoty w nano)
  C.configured = false;
  C.err = '';
  C.last = 0;
  C.busy = false;
  C.onUpdate = null;

  C.call = async (action, extra) => {
    const r = await fetch(C.url() + '/wallet', {
      method: 'POST', headers: { 'content-type': 'text/plain' },
      body: JSON.stringify(Object.assign({ initData: C.initData(), action, mined: C.mined(), spent: C.spent() }, extra || {}))
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  };

  /* Zgodność salda: gra odejmuje tyle CORIUM, ile serwer ma w aktywnych wypłatach (oczekujące, wysyłane, wysłane). */
  C.apply = (st) => {
    if (!st) return;
    C.state = st;
    const S = GI.S, srv = (st.withdrawn || 0) / NANO, done = S.cWd || 0, diff = srv - done;
    if (Math.abs(diff) > 1e-9) {
      if (diff > 0) {
        const take = Math.min(diff, S.corium);
        if (take > 0) { S.corium -= take; GI.log('corium', -take, 'Withdraw to TON testnet'); }
      } else {
        S.corium += -diff; GI.log('corium', -diff, 'Withdrawal cancelled: refund');
      }
      S.cWd = srv;
      GI.save(); GI.refreshTop && GI.refreshTop();
    }
  };

  C.refresh = async (force) => {
    if (!C.available() || C.busy) return;
    const pend = C.state && C.state.list && C.state.list.some((x) => x.status === 'queued' || x.status === 'sending');
    if (!force && Date.now() - C.last < (pend ? 8000 : 20000)) return;
    C.busy = true; C.last = Date.now();
    try {
      const j = await C.call('state');
      if (j && j.ok) { C.configured = !!j.configured; C.err = ''; C.apply(j.state); } else C.err = (j && j.error) || 'Server error';
    } catch (e) { C.err = /HTTP 401/.test(String(e && e.message)) ? 'Server rejected the login: open the game from Telegram' : 'No connection to the server'; }
    C.busy = false;
    if (C.onUpdate) C.onUpdate();
  };

  C.withdraw = async (addr, amount) => {
    if (!C.available()) return { ok: false, error: 'Open the game inside Telegram' };
    const a = Math.round(amount * NANO) / NANO;
    if (!(a > 0)) return { ok: false, error: 'Enter an amount' };
    if (a > GI.S.corium + 1e-9) return { ok: false, error: 'Not enough CORIUM in the game' };
    if (C.busy) return { ok: false, error: 'Please wait a moment' };
    C.busy = true;
    try {
      const j = await C.call('withdraw', { addr, amount: a });
      if (j && j.state) C.apply(j.state);
      C.busy = false;
      if (C.onUpdate) C.onUpdate();
      return j || { ok: false, error: 'Server error' };
    } catch (e) {
      C.busy = false;
      return { ok: false, error: /HTTP 401/.test(String(e && e.message)) ? 'Server rejected the login: open the game from Telegram' : 'No connection to the server' };
    }
  };


  /* ---------- Wpłaty TON (testnet) -> EMBERS ---------- */
  C.dep = null; C.depInfo = null; C.depErr = ''; C.onDeposit = null;
  /* serwer zwraca łączną sumę EMBERS z wpłat; gra dolicza tylko różnicę względem tego, co już dostała (S.dEmb) */
  C.depApply = (d) => {
    if (!d) return;
    C.dep = d;
    const S = GI.S, diff = (d.embers || 0) - (S.dEmb || 0);
    if (diff > 0) {
      S.dEmb = d.embers;
      GI.add('cr', diff, 'Deposit TON');
      GI.save(); GI.refreshTop && GI.refreshTop();
      if (C.onDeposit) C.onDeposit(diff);
    }
  };
  C.depGetInfo = async () => {
    if (C.depInfo) return C.depInfo;
    const j = await C.call('dep_info');
    if (j && j.ok) C.depInfo = j;
    return j;
  };
  /* scan=true: serwer przeczytał blockchain i zaksięgował nowe wpłaty; false: tylko to, co już ma w bazie */
  C.depCheck = async (scan) => {
    if (!C.available()) return null;
    try {
      const j = await C.call('dep_check', { scan: !!scan });
      if (j && j.ok) { C.depErr = j.err || ''; C.depApply(j.dep); } else C.depErr = (j && j.error) || 'Server error';
      return j;
    } catch (e) { C.depErr = 'No connection to the server'; return null; }
  };

  C.pending = () => !!(C.state && C.state.list && C.state.list.some((x) => x.status === 'queued' || x.status === 'sending'));

  /* Tło: co 10 minut zgłoś postęp, a gdy trwa wypłata, sprawdzaj co 15 s (tylko gdy gra jest widoczna). */
  C.start = () => {
    if (!C.url()) return;
    setTimeout(() => C.refresh(true), 4000);
    setTimeout(() => C.depCheck(false), 6000);
    setInterval(() => {
      if (document.hidden) return;
      if (C.pending() || Date.now() - C.last > 10 * 60000) C.refresh(true);
    }, 15000);
  };
  (GI.startupHooks = GI.startupHooks || []).push(C.start);
})();
