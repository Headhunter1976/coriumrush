/* =========================================================
   icons.js – biblioteka ikon SVG (ścieżki) + ikony walut
   Zero zewnętrznych obrazków. Grafiki statków/przedmiotów: art.js
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});

  const P = {
    home: '<circle cx="12" cy="12" r="8.5"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"/><circle cx="12" cy="12" r="2.2"/>',
    hero: '<path d="M5 13a7 7 0 0 1 14 0v4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/><path d="M5 13h14M9 13v3.5M15 13v3.5"/>',
    cargo: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 14.5h2"/><path d="M6 6l9-3 2 3"/>',
    outfit: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    mine: '<path d="M4 15l2.5-7 6-3.5 5.5 3.5 2 6.5-5 5H8z"/><path d="M9 10l2.5 3 4-1.5M11.5 13L10 18"/>',
    capsule: '<rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M9 9l6 6"/>',
    beacon: '<path d="M12 21v-9"/><circle cx="12" cy="10" r="1.8"/><path d="M8 6.5a5.5 5.5 0 0 0 0 7M16 6.5a5.5 5.5 0 0 1 0 7M5 3.5a9.5 9.5 0 0 0 0 13M19 3.5a9.5 9.5 0 0 1 0 13"/>',
    missions: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    exped: '<circle cx="12" cy="12" r="9"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.2v.4"/>',
    settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    bolt: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
    scan: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12l6-6"/>',
    sensor: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    wrench: '<path d="M14.5 6.5a4 4 0 0 0 5 5L21 13l-2 2-1.5-1.5-8 8a2 2 0 0 1-3-3l8-8L13 9z"/>',
    pick: '<path d="M4 8c4-4 12-4 16 0M12 6v15"/><path d="M12 9l-2 1"/>',
    star: '<path d="M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.8 6.4 20l1.3-6.2L3 9.5l6.3-.7z"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 21h8M9 18h6"/>',
    ship: '<path d="M12 2l3 8 1 8-4 3-4-3 1-8z"/><path d="M9 12L3 18v2l6-2M15 12l6 6v2l-6-2"/>',
    booster: '<path d="M12 2c3 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 2 1.5 2.5 2 2.5C11 8 11 5 12 2z"/>',
    core: '<path d="M12 2.5l8 4.7v9.6l-8 4.7-8-4.7V7.2z"/><circle cx="12" cy="12" r="3"/>',
    material: '<path d="M12 2.5l7 7-7 12-7-12z"/><path d="M5 9.5h14M12 2.5L9.5 9.5 12 21.5l2.5-12z"/>',
    skin: '<path d="M4 20l3-1 11-11-2-2L5 17z"/><path d="M14.5 5.5l2 2M4 20l.5-3"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14-4M4 4v4h4M4 13a8 8 0 0 0 14 4M20 20v-4h-4"/>',
    scroll: '<path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8"/><path d="M6 4a2 2 0 0 0-2 2v1h4V6a2 2 0 0 0-2-2zM8 7v11a2 2 0 0 1-4 0v-1h4M11 9h5M11 13h5"/>',
    repair: '<path d="M14.5 6.5a4 4 0 0 0 5 5L21 13l-2 2-1.5-1.5-8 8a2 2 0 0 1-3-3l8-8L13 9z"/>',
    evac: '<path d="M12 3v13M6 10l6-6 6 6"/><path d="M5 21h14"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-6 8-6s7 1.5 8 6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-4 3-5.5 6.5-5.5s5.7 1.5 6.5 5.5M16 5a3.2 3.2 0 0 1 0 6M18 15c2 .6 3.2 2.2 3.5 5"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    bg: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M3 17l5-4 4 3 3-2 6 4"/>',
    frame: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><rect x="7.5" y="7.5" width="9" height="9" rx="1.5"/>',
    flask: '<path d="M9 3h6M10 3v6l-5.5 9a2 2 0 0 0 1.7 3h11.6a2 2 0 0 0 1.7-3L14 9V3"/><path d="M7.5 15h9"/>',
    crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
    gift: '<rect x="3" y="9" width="18" height="12" rx="1"/><path d="M12 9v12M3 13h18M12 9C9 9 7 7 8 5.5S12 5 12 9zm0 0c3 0 5-2 4-3.5S12 5 12 9z"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/>',
    deposit: '<path d="M12 3v13M6 11l6 6 6-6M5 21h14"/>',
    withdraw: '<path d="M12 17V4M6 9l6-6 6 6M5 21h14"/>',
    chart: '<path d="M4 20V4M4 20h16M8 16l4-5 3 3 5-7"/>',
    chevL: '<path d="M15 5l-7 7 7 7"/>',
    chevR: '<path d="M9 5l7 7-7 7"/>',
    chevD: '<path d="M5 9l7 7 7-7"/>',
    skull: '<path d="M12 3a8 8 0 0 0-8 8c0 3 1.5 4.5 3 5.5V20h10v-3.5c1.5-1 3-2.5 3-5.5a8 8 0 0 0-8-8z"/><circle cx="9" cy="11" r="1.5"/><circle cx="15" cy="11" r="1.5"/><path d="M10.5 20v-2.5M13.5 20v-2.5"/>',
    sword: '<path d="M5 19l9-9M14 10l5-6-1 7-4-1zM5 19l-1.5 1.5"/>',
    percent: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
    anvil: '<path d="M3 8h13a3 3 0 0 1-3 4H9l1 3h5v3H8v-3l1-3C6 12 4 10 3 8z"/>'
  };

  GI.icon = (name, cls = '') =>
    `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || P.info}</svg>`;

  /* ikony menu głównego (grafiki z Gemini, seria 8); brak obrazka = ikona liniowa */
  const UI_IMG = { home: 'ui_home', hero: 'ui_hero', cargo: 'ui_inventory', wallet: 'ui_wallet', outfit: 'ui_outfit', mine: 'ui_mine', capsule: 'ui_caps', exped: 'ui_exped', beacon: 'ui_daily', missions: 'ui_missions' };
  GI.uiIcon = (name, cls = '') => {
    const k = UI_IMG[name];
    return k && GI.IMG && GI.IMG[k] ? `<img class="ico ui-img ${cls}" src="${GI.IMG[k]}" alt="" draggable="false">` : GI.icon(name, cls);
  };

  /* ---- Waluty ---- */
  GI.curIcon = (t) =>
    GI.IMG && GI.IMG['cur_' + t] ? `<img class="ico cur-ico cur-img" src="${GI.IMG['cur_' + t]}" alt="" draggable="false">` :
    t === 'scrap'
      ? '<svg class="ico cur-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l8 4.5v10l-8 4.5-8-4.5V7z" fill="#1c2a08" stroke="#a3e635" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="none" stroke="#a3e635" stroke-width="1.6"/></svg>'
    : t === 'corium'
      ? '<svg class="ico cur-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 6-3 12H7L4 8z" fill="#0a2a3d" stroke="#38bdf8" stroke-width="1.6" stroke-linejoin="round"/><path d="M4 8h16M12 2l-3 6 3 12 3-12z" fill="none" stroke="#38bdf8" stroke-width="1" opacity=".7"/></svg>'
      : '<svg class="ico cur-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#2b1704" stroke="#ff8c1a" stroke-width="1.6"/><path d="M15.2 9.2a4 4 0 1 0 0 5.6" fill="none" stroke="#ff8c1a" stroke-width="1.8" stroke-linecap="round"/></svg>';
})();
