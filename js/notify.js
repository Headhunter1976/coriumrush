/* Powiadomienia Telegram.
 * Gra nie wysyła niczego sama: zgłasza serwerowi (D.NOTIFY_URL), kiedy cykl, wyprawa, kopalnia
 * i nagroda dzienna będą gotowe. Serwer wysyła wtedy wiadomość od bota z przyciskiem "Open App".
 * Bez adresu serwera, bez Telegrama albo po wyłączeniu w Settings nic się nie dzieje. */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const N = (GI.notify = {});
  const QUIET_FROM = 0, QUIET_TO = 0;      // cisza nocna WYŁĄCZONA (FROM = TO = 0); żeby ją włączyć: QUIET_TO = 7 (przypomnienia z 0:00-7:00 wychodzą o 7:00)

  const quiet = (t) => { const d = new Date(t), h = d.getHours(); if (h >= QUIET_FROM && h < QUIET_TO) { d.setHours(QUIET_TO, 0, 0, 0); return d.getTime(); } return t; };
  N.on = () => !(GI.S && GI.S.set && GI.S.set.notify === false);
  N.url = () => (GI.D && GI.D.NOTIFY_URL) || '';

  /* Co ma być zgłoszone: { rodzaj: godzina (ms) }. Tylko rzeczy, które jeszcze się nie skończyły. */
  N.items = function () {
    const S = GI.S, now = Date.now(), out = {};
    if (!S) return out;
    if (S.cycle && S.cycle.state === 'run' && S.cycle.end > now) out.cycle = quiet(S.cycle.end);
    const ex = S.exped && S.exped.active;
    if (ex && ex.endsAt > now) out.exped = quiet(ex.endsAt);
    const m = S.mine;
    if (m && !m.active) {
      const t = Math.max(m.lockUntil || 0, m.rebuildUntil || 0, m.cooldownUntil || 0);
      if (t > now) out.mine = quiet(t);
    }
    const b = S.beacon;
    if (b && b.last && GI.dayKey(b.last) === GI.dayKey()) {      // dzisiejsza nagroda odebrana: przypomnienie na jutro rano
      // pora resetu: pierwsza północ UTC po najbliższej północy lokalnej (w Polsce zima 1:00, lato 2:00) - wtedy gotowa i nagroda dzienna, i koło
      const L = new Date(); L.setDate(L.getDate() + 1); L.setHours(0, 0, 0, 0);
      let u = Date.UTC(L.getUTCFullYear(), L.getUTCMonth(), L.getUTCDate());
      if (u < L.getTime()) u += 86400000;
      out.daily = u;
    }
    return out;
  };

  let last = null, busy = false, again = false;
  N.push = function () {
    const url = N.url(), tg = window.Telegram && window.Telegram.WebApp, init = tg && tg.initData;
    if (!url || !init || !GI.S) return;
    const items = N.on() ? N.items() : {}, key = JSON.stringify(items);
    if (key === last) return;
    if (busy) { again = true; return; }
    busy = true;
    fetch(url + '/sync', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ initData: init, items }), keepalive: true })
      .then((r) => { if (r.ok) last = key; })
      .catch(() => { /* brak sieci: spróbujemy przy następnym ticku */ })
      .then(() => { busy = false; if (again) { again = false; N.push(); } });
  };

  N.start = function () {
    setInterval(N.push, 15000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) N.push(); });
    window.addEventListener('pagehide', N.push);
    setTimeout(N.push, 3000);
  };
  (GI.startupHooks = GI.startupHooks || []).push(N.start);
})();
