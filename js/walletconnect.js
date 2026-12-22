/* =========================================================
   walletconnect.js – łączenie portfela przez TON Connect (tylko TESTNET, testy rodzinne).
   Gra dostaje od portfela wyłącznie ADRES publiczny; żadnych kluczy ani seedów nie dotyka.
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const T = (GI.tc = { ui: null, err: '' });
  const MANIFEST = 'https://headhunter1976.github.io/coriumrush/tonconnect-manifest.json';
  const RETURN = 'https://t.me/CoriumRushBot/play';

  const crc16 = (b) => { let c = 0; for (const x of b) { c ^= x << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; } return c; };
  /* adres raw "0:abc…" -> adres przyjazny; testnet, bez bounce (zaczyna się od 0Q) */
  T.friendly = function (raw, testOnly) {
    const m = /^(-?\d+):([0-9a-fA-F]{64})$/.exec(String(raw || ''));
    if (!m) return '';
    const b = new Uint8Array(36);
    b[0] = 0x51 | (testOnly ? 0x80 : 0);           // non-bounceable
    b[1] = (+m[1]) & 0xff;
    for (let i = 0; i < 32; i++) b[2 + i] = parseInt(m[2].substr(i * 2, 2), 16);
    const c = crc16(b.subarray(0, 34)); b[34] = c >> 8; b[35] = c & 255;
    let s = ''; for (const x of b) s += String.fromCharCode(x);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_');
  };
  T.available = () => !!window.GI_TonConnectUI;
  T.connected = () => !!(T.ui && T.ui.connected);

  const apply = (wallet) => {
    const w = GI.S.wallet;
    if (wallet && wallet.account) {
      if (String(wallet.account.chain) !== '-3') {          // tylko testnet
        GI.toast('Switch Tonkeeper to TESTNET first', 'err');
        T.ui.disconnect();
        return;
      }
      w.connected = true; w.addr = T.friendly(wallet.account.address, true); w.tc = true;
      GI.S.ui.chainAddr = w.addr;
    } else if (w.tc) { w.connected = false; w.addr = ''; w.tc = false; }
    GI.save();
    if (GI.wallet && GI.wallet.render && GI.tab === 'wallet') GI.wallet.render();
  };

  T.init = function () {
    if (T.ui || !T.available()) return;
    try {
      T.ui = new window.GI_TonConnectUI({
        manifestUrl: MANIFEST,
        uiPreferences: { theme: 'DARK' },
        actionsConfiguration: { twaReturnUrl: RETURN }
      });
      T.ui.onStatusChange((wlt) => apply(wlt));
      if (T.ui.connectionRestored) T.ui.connectionRestored.then((ok) => { if (!ok) apply(null); });
    } catch (e) { T.err = String(e && e.message || e).slice(0, 120); T.ui = null; }
  };
  T.toggle = function () {
    T.init();
    if (!T.ui) return false;
    if (T.ui.connected) T.ui.disconnect(); else T.ui.openModal();
    return true;
  };
  /* komentarz tekstowy do przelewu: komórka (op 0 + tekst) w formacie BOC, base64 */
  T.commentPayload = function (text) {
    const u = new TextEncoder().encode(String(text)), n = 4 + u.length;
    if (n > 123) throw new Error('comment too long');
    const cell = [0, 2 * n, 0, 0, 0, 0].concat(Array.from(u));
    const boc = [0xb5, 0xee, 0x9c, 0x72, 0x01, 0x01, 0x01, 0x01, 0x00, cell.length, 0x00].concat(cell);
    let s = ''; for (const x of boc) s += String.fromCharCode(x);
    return btoa(s);
  };
  /* wysyła testowy TON z połączonego portfela; zwraca { ok } albo { ok:false, error } */
  T.send = async function (addr, nano, comment) {
    if (!T.ui || !T.ui.connected) return { ok: false, error: 'Connect a wallet first.' };
    try {
      await T.ui.sendTransaction({
        validUntil: Math.floor(Date.now() / 1000) + 600, network: '-3',
        messages: [{ address: addr, amount: String(nano), payload: T.commentPayload(comment) }]
      });
      return { ok: true };
    } catch (e) {
      const m = String((e && e.message) || e);
      return { ok: false, error: /reject|cancel|declin|user/i.test(m) ? 'Payment cancelled' : 'Payment failed: ' + m.slice(0, 80) };
    }
  };
  GI.startupHooks = (GI.startupHooks || []).concat(() => { setTimeout(T.init, 600); });
})();
