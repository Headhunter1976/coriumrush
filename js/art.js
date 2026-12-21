/* =========================================================
   art.js – grafiki SVG: statek, przedmioty, schematy, anomalia, kapsuły
   Kolor przedmiotu bierze się ze zmiennej CSS --tc (kolor rzadkości).
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  let uid = 0;

  /* ---- Statek (widok z góry, dziób do góry). tier 1..6 dodaje elementy ---- */
  GI.shipSVG = function (o) {
    o = o || {};
    const imgShip = GI.IMG && GI.IMG['ship_' + ((o.skin && o.skin.id) || 'std')];
    if (imgShip) return `<img class="ship-svg ship-img ${o.cls || ''}" src="${imgShip}" alt="" draggable="false">`;   // grafika AI (img/ship_*.png)
    const tier = o.tier || 1;
    const sk = o.skin || { hull: '#3a4a63', acc: '#ff8c1a', glow: '#38bdf8' };
    const flame = o.flame !== false;
    const u = 'sg' + (uid++);
    let extra = '';
    if (tier >= 2) extra += `<rect x="15" y="172" width="4" height="30" rx="2" fill="#0b1220" stroke="${sk.acc}"/><rect x="181" y="172" width="4" height="30" rx="2" fill="#0b1220" stroke="${sk.acc}"/>`;
    if (tier >= 3) extra += `<ellipse cx="46" cy="176" rx="7" ry="16" fill="${sk.hull}" stroke="${sk.acc}"/><ellipse cx="154" cy="176" rx="7" ry="16" fill="${sk.hull}" stroke="${sk.acc}"/>`;
    if (tier >= 4) extra += `<path d="M70 146L50 168l22-2zM130 146l20 22-22-2z" fill="${sk.hull}" stroke="${sk.acc}"/>`;
    if (tier >= 5) extra += `<circle cx="100" cy="120" r="70" fill="none" stroke="${sk.glow}" stroke-width="1" stroke-dasharray="3 7" opacity=".55"/>`;
    if (tier >= 6) extra += `<path d="M100 2v14M92 8h16" stroke="${sk.acc}" stroke-width="2"/>`;
    return `<svg class="ship-svg ${o.cls || ''}" viewBox="0 0 200 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="${u}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".25" stop-color="${sk.glow}" stop-opacity=".9"/><stop offset="1" stop-color="${sk.glow}" stop-opacity="0"/></linearGradient>
        <radialGradient id="${u}g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${sk.glow}" stop-opacity=".35"/><stop offset="1" stop-color="${sk.glow}" stop-opacity="0"/></radialGradient>
      </defs>
      <ellipse cx="100" cy="150" rx="95" ry="110" fill="url(#${u}g)"/>
      ${flame ? `<g class="flames"><path class="flame f1" d="M79 216h14l-7 40z" fill="url(#${u}f)"/><path class="flame f2" d="M107 216h14l-7 40z" fill="url(#${u}f)"/></g>` : ''}
      <path d="M74 118L12 188l6 26 60-18z" fill="${sk.hull}" stroke="${sk.acc}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M126 118l62 70-6 26-60-18z" fill="${sk.hull}" stroke="${sk.acc}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M74 118L12 188l6 26 60-18zM126 118l62 70-6 26-60-18z" fill="#000" opacity=".25"/>
      ${extra}
      <rect x="78" y="200" width="16" height="17" rx="3" fill="#0b1220" stroke="${sk.acc}"/>
      <rect x="106" y="200" width="16" height="17" rx="3" fill="#0b1220" stroke="${sk.acc}"/>
      <path d="M100 8l21 70 9 90-17 46H87l-17-46 9-90z" fill="${sk.hull}" stroke="${sk.acc}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M100 8L79 78l-9 90 17 46h13z" fill="#000" opacity=".25"/>
      <path d="M100 22v184" stroke="${sk.acc}" stroke-width="1" opacity=".5"/>
      <path d="M86 130h28l-2 40H88z" fill="${sk.acc}" opacity=".22" stroke="${sk.acc}" stroke-width=".8"/>
      <path d="M100 44l11 44-11 9-11-9z" fill="${sk.glow}" opacity=".92" stroke="#fff" stroke-opacity=".5" stroke-width="1"/>
      <path d="M100 48l4 30-4 4z" fill="#fff" opacity=".45"/>
      <circle cx="14" cy="196" r="3" fill="#ff4d4d" class="navlight"/><circle cx="186" cy="196" r="3" fill="#4ade80" class="navlight"/>
    </svg>`;
  };

  /* ---- Grafika przedmiotu ---- */
  GI.itemArt = function (item) {
    const c = 'var(--tc,#38bdf8)';
    const wrap = (inner) => `<svg viewBox="0 0 64 64" class="art" aria-hidden="true">${inner}</svg>`;
    switch (item.cat) {
      case 'shovel': {
        const tier = item.tier || 1;
        const li = GI.IMG && GI.IMG[item.basic ? 'laser_basic' : ['laser_scavenger', 'laser_industrial', 'laser_military', 'laser_guardian'][GI.clamp(tier - 1, 0, 3)]];
        if (li) return `<img class="art art-img" src="${li}" alt="" draggable="false">`;
        return wrap(`<circle cx="32" cy="32" r="26" fill="${c}" opacity=".08"/><path d="M14 50L40 24" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/><path d="M38 12l14 14-8 4-10-10z" fill="${c}" fill-opacity="${.15 + tier * .1}" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>${tier >= 2 ? `<path d="M18 46l5 5" stroke="${c}" stroke-width="2"/>` : ''}${tier >= 3 ? `<circle cx="44" cy="20" r="2" fill="${c}"/>` : ''}${tier >= 4 ? `<path d="M10 54l-3 3M54 10l3-3" stroke="${c}" stroke-width="2"/>` : ''}`);
      }
      case 'rune': {
        const ri = GI.IMG && GI.IMG['rune_' + item.rk + (item.rl || 1)];
        if (ri) return `<img class="art art-img" src="${ri}" alt="" draggable="false">`;
        const g = { cr: '<path d="M26 20l14 12-14 12"/>', pls: '<path d="M32 18l4 10 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z"/>', spd: '<path d="M22 34v-6a10 10 0 0 1 20 0v6M20 34h24v10H20z"/>' }[item.rk] || '';
        return wrap(`<circle cx="32" cy="32" r="26" fill="${c}" fill-opacity="${.08 + (item.rl || 1) * .05}" stroke="${c}" stroke-width="${1 + (item.rl || 1) * .5}"/>${(item.rl || 1) >= 4 ? `<circle cx="32" cy="32" r="30" fill="none" stroke="${c}" stroke-opacity=".5"/>` : ''}<g fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${g}</g>`);
      }
      case 'skin':
        return GI.shipSVG({ tier: 2, flame: false, cls: 'mini', skin: item.skinDef });
      case 'material':
        return wrap(`<path d="M32 4l20 20-20 36L12 24z" fill="${c}" fill-opacity=".22" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 24h40M32 4L23 24l9 36 9-36z" fill="none" stroke="${c}" stroke-width="1.3"/>`);
      case 'scroll': {
        const si = GI.IMG && GI.IMG.item_kit;
        if (si) return `<img class="art art-img" style="${item.bless ? 'filter:hue-rotate(-60deg) brightness(1.25) saturate(1.4)' : ''}" src="${si}" alt="" draggable="false">`;
      }
      // fallthrough SVG
      case 'scroll_svg':
        return wrap(`<rect x="14" y="8" width="36" height="48" rx="4" fill="${item.bless ? '#fde68a' : c}" fill-opacity=".2" stroke="${item.bless ? '#fbbf24' : c}" stroke-width="2.2"/><rect x="10" y="6" width="44" height="7" rx="3.5" fill="${c}" fill-opacity=".5"/><rect x="10" y="51" width="44" height="7" rx="3.5" fill="${c}" fill-opacity=".5"/><path d="M22 24h20M22 32h20M22 40h14" stroke="${c}" stroke-width="2" stroke-linecap="round"/>${item.bless ? '<circle cx="32" cy="32" r="22" fill="none" stroke="#fbbf24" stroke-opacity=".5"/>' : ''}`);
      case 'shard':
        if (GI.IMG && GI.IMG.item_shard) return `<img class="art art-img" src="${GI.IMG.item_shard}" alt="" draggable="false">`;
        return wrap(`<path d="M32 6l12 16-6 30-12-4-4-26z" fill="#a78bfa" fill-opacity=".3" stroke="#a78bfa" stroke-width="2.2" stroke-linejoin="round"/><path d="M20 22l12-4 12 4M26 48l6-30" stroke="#a78bfa" stroke-opacity=".5"/>`);
      case 'crystal':
        if (GI.IMG && GI.IMG.item_guardian) return `<img class="art art-img" src="${GI.IMG.item_guardian}" alt="" draggable="false">`;
        return wrap(`<path d="M32 4l14 18-14 38L18 22z" fill="#4ade80" fill-opacity=".3" stroke="#4ade80" stroke-width="2.2" stroke-linejoin="round"/><path d="M18 22h28M32 4v54" stroke="#4ade80" stroke-opacity=".5"/>`);
      default:
        return '';
    }
  };

  /* ---- Anomalia / asteroida kopalni; pęknięcia rosną wraz ze zużyciem ---- */
  GI.anomalySVG = function (dur, state, variant) {
    const key = state === 'dead' ? 'an_dead' : dur > 60 ? 'an_ok' : dur > 25 ? 'an_dmg' : 'an_crit';
    const src = GI.IMG && GI.IMG[key];
    if (!src) return '';
    return `<div class="anomaly-art ${state || ''} v-${variant || 'yellow'}"><img class="anomaly-img" src="${src}" alt="" draggable="false">${state === 'invul' ? '<i class="an-ring"></i>' : ''}</div>`;
  };

  /* ---- Kapsuła (loot box) ---- */
  GI.capsImg = (c) => (GI.IMG && GI.IMG['can_' + c.id] ? `<img class="cap-img" src="${GI.IMG['can_' + c.id]}" alt="" draggable="false">` : '');
  GI.capsuleSVG = function (color) {
    const c = color || '#ff8c1a';
    return `<svg viewBox="0 0 64 64" class="art capsule-art" aria-hidden="true">
      <circle cx="32" cy="32" r="28" fill="${c}" opacity=".08"/>
      <g transform="rotate(-35 32 32)">
        <rect x="8" y="20" width="48" height="24" rx="12" fill="#0b1626" stroke="${c}" stroke-width="2.2"/>
        <path d="M32 20v24" stroke="${c}" stroke-width="1.6"/>
        <path d="M12 32a12 12 0 0 1 12-12h8v24h-8a12 12 0 0 1-12-12z" fill="${c}" fill-opacity=".28"/>
        <circle cx="42" cy="32" r="4" fill="${c}"/>
      </g></svg>`;
  };

  /* ---- Podglądy do sklepu: tło, ramka, malowanie ---- */
  GI.bgPreview = (bg) => `<div class="bg-prev" style="background:${bg.prev}"><i></i><i></i><i></i></div>`;
  GI.frameAttr = (id) => (GI.IMG['frame_' + id] ? ` data-fr="1" style="--fr:url(${GI.IMG['frame_' + id]})"` : '');
  GI.framePreview = (id) => `<div class="avatar big frame-${id}"${GI.frameAttr(id)}>${GI.icon('user')}</div>`;
  GI.skinPreview = (sk) => GI.shipSVG({ tier: 2, flame: false, cls: 'mini', skin: sk });
})();
