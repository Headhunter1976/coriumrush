/* Grafiki z base64 -> adresy blob: (jednorazowe dekodowanie; przełączanie zakładek nie miga i nie parsuje wielkich ciągów za każdym razem) */
(function () {
  'use strict';
  const IMG = window.GI && window.GI.IMG;
  if (!IMG || !window.URL || !URL.createObjectURL) return;
  try {
    Object.keys(IMG).forEach((k) => {
      const v = IMG[k];
      const m = typeof v === 'string' && /^data:([^;,]+);base64,/.exec(v);
      if (!m) return;
      const bin = atob(v.slice(m[0].length)), n = bin.length, u = new Uint8Array(n);
      for (let i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
      IMG[k] = URL.createObjectURL(new Blob([u], { type: m[1] }));
    });
  } catch (e) { /* w razie problemu zostają adresy data: */ }
})();
