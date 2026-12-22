/* =========================================================
   data.js – statyczne definicje gry (balans, nazwy, sklep, staking...)
   Edytuj tutaj liczby i listy, bez ruszania logiki UI.
   ========================================================= */
(function () {
  'use strict';
  const GI = (window.GI = window.GI || {});
  const D = (GI.D = {});

  D.RAR = [
    { id: 'common', n: 'COMMON', c: '#9aa7b8', m: 1, w: 55 },
    { id: 'uncommon', n: 'UNCOMMON', c: '#4ade80', m: 1.6, w: 25 },
    { id: 'rare', n: 'RARE', c: '#38bdf8', m: 2.6, w: 12 },
    { id: 'epic', n: 'EPIC', c: '#a78bfa', m: 4.2, w: 6 }
  ];

  D.RANKS = [
    { ly: 0, n: 'SCOUT' }, { ly: 20, n: 'PATHFINDER' }, { ly: 500, n: 'RANGER' },
    { ly: 10000, n: 'NAVIGATOR' }, { ly: 50000, n: 'PIONEER' }, { ly: 250000, n: 'ELITE' }
  ];

  D.SECTORS = ['SOL GATE', 'ALPHA CENTAURI', 'BARNARD REACH', 'WOLF 359', 'LALANDE BELT', 'SIRIUS DRIFT',
    'PROCYON VEIL', 'EPSILON ERIDANI', 'TAU CETI', 'COLONIA RIM', 'ORION SPUR', 'PERSEUS ARM',
    'CYGNUS WALL', 'SAGITTARIUS', 'GALACTIC CORE'];
  D.sectorName = (i) => D.SECTORS[i] || 'DEEP SECTOR ' + (i + 1);
  /* Głębokość (wiki „Копание ямы”): 10 pięter, LEVEL n zaczyna się na D.depthAt(n-1) m; piętro 10 kończy się na 5 000 000 m.
     Nagroda za metr: 100 SCRAP na każdym piętrze, złoto (u nas EMBERS 1:1) 0.10 na piętrach 1-4, potem rośnie do 0.16 na piętrze 10.
     Skrzynia piętra jest wydawana na jego końcu (przy wejściu na kolejny poziom): kości + złoto. */
  D.DEPTHS = [0, 1, 5, 20, 100, 500, 2500, 12500, 50000, 250000, 5000000];
  D.depthAt = (i) => (i < D.DEPTHS.length ? D.DEPTHS[i] : D.DEPTHS[D.DEPTHS.length - 1] * Math.pow(5, i - D.DEPTHS.length + 1));
  D.sectorLen = (i) => D.depthAt(i + 1) - D.depthAt(i);
  D.GOLD_PER_M = [0.10, 0.10, 0.10, 0.10, 0.11, 0.12, 0.13, 0.14, 0.15, 0.16];
  D.CHEST_SCRAP = [100, 1000, 2000, 5000, 20000, 50000, 150000, 500000, 1500000, 3000000];
  D.CHEST_CR = [5, 10, 25, 50, 100, 200, 500, 1000, 2500, 5000];
  /* Wejście na LEVEL L wypłaca skrzynię ukończonego piętra L-1 (np. L3 = skrzynia piętra 2: 1000 SCRAP + 10 EMBERS, potwierdzone zrzutem) */
  D.levelReward = (L) => { const f = Math.min(Math.max(L - 1, 1), 10) - 1; return { scrap: D.CHEST_SCRAP[f], cr: D.CHEST_CR[f] }; };

  /* Kategorie sklepu Outfitting / filtry */
  D.CATS = [
    { id: 'shovel', n: 'LASERS', s: 'LASERS', icon: 'pick' },
    { id: 'rune', n: 'MODS', s: 'MODS', icon: 'sensor' },
    { id: 'scroll', n: 'KITS', s: 'KITS', icon: 'scroll' }
  ];
  D.NAMES = { scroll: ['Upgrade Kit'], crystal: ['Guardian Shard'], shovel: ['Laser'] };
  /* Łopata: rzadkość -> tier (nazwa, liczba slotów na runy). Staty losowe 1-7 x mnożnik rzadkości, cena nie zależy od statów */
  D.SHOVEL = [{ n: 'Scavenger', slots: 3 }, { n: 'Industrial', slots: 4 }, { n: 'Military', slots: 5 }, { n: 'Guardian', slots: 6 }];
  D.SHOVEL_TIER = [0, 1, 2, 3];                 // indeks rzadkości -> indeks D.SHOVEL
  D.SHOVEL_RANGE = [[1, 7], [7, 15], [15, 25], [25, 40]];   // oficjalne zakresy: Wooden 1-7, Steel 7-15, Titanium 15-25, Diamond 25-40 (4 tiery, bez Legendary)
  D.SHOVEL_PRICE = [60, 300, 6000, 40000];  // EMBERS; skala Labradora /95 (Steel 28k, Titanium 980k Gold) - łopaty droższe niż runy (Speed IV = 1800)
D.FUSE_FEE = [75, 300, 2100, 14700];                // EMBERS bazowo wg rzadkości rodziców (Titanium: 201-268k Gold w Labradorze /95); +11% za każdy użyty ładunek craftu
  /* Runy: stat (klucz statystyki: cr=Speed, pls=Luck, spd=Stamina), poziomy 1-4 (+płasko & +%), ceny w EMBERS (skala Labradora / ~95) */
  D.RUNES = { cr: { n: 'Scanner Array', mod: 'Overcharge' }, pls: { n: 'Sensor Sensitivity', mod: 'Prospector' }, spd: { n: 'Reactor Capacity', mod: 'Thermal Sink' } };
  D.RUNE_LV = [{ flat: 1, pct: 5 }, { flat: 2, pct: 10 }, { flat: 3, pct: 20 }, { flat: 5, pct: 50 }];
  D.RUNE_PRICE = { cr: [1, 15, 180, 1800], pls: [1, 4, 77, 1160], spd: [1, 3, 53, 875] };
  D.RUNE_FEE = [1, 2, 3, 4];   // EMBERS za założenie 1 runy: Labrador 20/40/60/80 Gold dla poziomów 1-4 (wiki), przeliczone 20 Gold = 1 EMBERS
  // FUSE: szanse wyniku wg rzadkości rodziców [spadek o tier %, awans o tier %]; reszta = ten sam tier. Titanium (2% / 28%) z czatu gry, pozostałe założone
D.FUSE_OUT = [[0, 3], [18, 2], [28, 2], [35, 0]];   // [spadek %, awans %] wg tieru rodziców (oficjalna tabela Labradora: Wood 97/3, Steel 18/80/2, Titanium 28/70/2, Diamond 35/65)
  D.FUSE_CHG_MULT = [1, 1.1, 1.2, 1.4, 1.6];             // mnożnik opłaty wg sumy zużytych ładunków obu rodziców (oficjalna tabela kosztów)
D.RUNE_COMBINE = { need: 4, chance: 50, chanceByLvl: [50, 40, 30], lose: 4, maxShards: 2, shardPct: 2 };
  D.SHARD_DROP = [[0.25, 1], [0.5, 1], [1, 1], [1, 2]];   // nieudane łączenie run poz. 1->2, 2->3, 3->4, 4->5: [szansa, ile odłamków] (oficjalne)   // 4 takie same -> 1 wyższego poziomu (50%); porażka: tracisz 2 runy
  D.BASE_PRICE = { scroll: 8 };
  D.MAX_LVL = 20;
  /* Szansa enchantu (oficjalna tabela): indeks = obecny poziom, wartość = % szansy na następny (+1..+20) */
  /* opłata za próbę zachartowania wg wiki: 250/1000/4000 (diament: x4 = 16000) złota, niezależnie od poziomu; przeliczone /80 jak opłaty fuzji */
  D.ENCH_FEE = [3, 12, 50, 200];
  D.ENCH_P = [100, 100, 100, 90, 85, 81, 77, 73, 70, 67, 64, 61, 58, 56, 54, 52, 50, 48, 46, 44];
  /* Power lasera (wiki "Сила лопаты"): maksimum zależy od poziomu enchantu i materiału. Tabele z wiki; pola "уточняется" = szacunek z mnożnika.
     Enchant ustawia pw na min. 10% nowego maks.; +3% maks. za sesję bez kontuzji; kontuzja -10% maks.; porażka zwoju zeruje lvl, ale zapamiętane pw wraca przy kolejnych enchantach. */
  D.PW_WOOD = [600, 1200, 1800, 2550, 3600, 5100, 7300, 10500, 15200, 22200, 32700, 48400, 72000, 108000, 163000, 248000, 385000, 600000, 940000, 1500000];   // +1..+20 (od +18 szacunek)
  D.PW_STEEL = [2800, 5600, 8400, 12200, 17200, 24500, 35000, 50500, 73000, 107000];   // +1..+10 (dalej drewno x4.8)
  D.PW_TITAN = [23600, 47200, 70800, 102000, 143000, 204000, 292000, 420000, 610000];   // +1..+9 (dalej drewno x40)
  D.POWER_TIER = [1, 4.8, 40, 180];   // wiki: diament +1 = 108000 = 180 x 600
  D.shovelPower = (lvl, tier) => {
    if (lvl <= 0) return 0;
    const t = Math.min(3, (tier || 1) - 1), i = Math.min(lvl, 20) - 1;
    const tab = t === 1 ? D.PW_STEEL : t === 2 ? D.PW_TITAN : null;
    if (tab && i < tab.length) return tab[i];
    return Math.round(D.PW_WOOD[i] * D.POWER_TIER[t]);
  };
  D.START = { test: { cr: 250, scrap: 1000 }, normal: { cr: 5, scrap: 100 } };   // saldo startowe: tryb testowy (dla testów) i normalny (docelowy; do dostrojenia)
  D.POWER_CORIUM = 0.0013;     // ile CORIUM za 1 pkt power (Labrador: LABR 1:1) - skala do dostrojenia

  /* Skórki statku */
  D.SKINS = [
    { id: 'std', n: 'STOCK GREY', hull: '#3a4a63', acc: '#ff8c1a', glow: '#38bdf8', cur: 'cr', price: 0 },
    { id: 'crimson', n: 'CRIMSON RAIDER', hull: '#4a1d28', acc: '#ff4d6d', glow: '#ff8c1a', cur: 'cr', price: 400 },
    { id: 'void', n: 'VOID PHANTOM', hull: '#1b1636', acc: '#a78bfa', glow: '#a78bfa', cur: 'corium', price: 4 },
    { id: 'emerald', n: 'EMERALD SCOUT', hull: '#123a2c', acc: '#4ade80', glow: '#4ade80', cur: 'corium', price: 5 },
    { id: 'gold', n: 'GOLDEN ELITE', hull: '#5a4310', acc: '#fbbf24', glow: '#fde68a', cur: 'corium', price: 10 }
  ];
  /* Motywy tła (klasa body[data-theme] w base.css) */
  D.BGS = [
    { id: 'deep', n: 'DEEP SPACE', prev: 'linear-gradient(#02040a,#0a1424)', cur: 'cr', price: 0 },
    { id: 'nebula', n: 'NEBULA DRIFT', prev: 'radial-gradient(circle at 30% 30%,#3b1a5c,#02040a 70%)', cur: 'cr', price: 250 },
    { id: 'ember', n: 'EMBER STORM', prev: 'radial-gradient(circle at 70% 20%,#6b2a05,#02040a 70%)', cur: 'corium', price: 3 },
    { id: 'aurora', n: 'CYAN AURORA', prev: 'radial-gradient(circle at 50% 10%,#06506b,#02040a 70%)', cur: 'corium', price: 4 }
  ];
  D.FRAMES = [
    { id: 'none', n: 'NO FRAME', cur: 'cr', price: 0 },
    { id: 'cyan', n: 'CYAN RING', cur: 'cr', price: 150 },
    { id: 'amber', n: 'AMBER RING', cur: 'corium', price: 2 },
    { id: 'double', n: 'DUAL HALO', cur: 'corium', price: 4 },
    { id: 'legend', n: 'LEGEND', cur: 'corium', price: 8 }
  ];
  /* Eliksiry z wiki "Эликсиры": prędkość 24 h (tylko jama, nie kopalnia) i autocykl (+N cykli, bez czasu). Cena: złoto z wiki -> EMBERS 1:1 */
  D.ELIXIRS = [
    { id: 'spd10', n: 'SCANNER +10%', d: '+10% scan speed · 24 h', m: { cr: 0.1 }, secs: 86400, cur: 'cr', price: 40 },
    { id: 'spd20', n: 'SCANNER +20%', d: '+20% scan speed · 24 h', m: { cr: 0.2 }, secs: 86400, cur: 'cr', price: 120 },
    { id: 'spd30', n: 'SCANNER +30%', d: '+30% scan speed · 24 h', m: { cr: 0.3 }, secs: 86400, cur: 'cr', price: 240 },
    { id: 'auto1', n: 'AUTOSCAN +1', d: '1 extra scan starts by itself', auto: 1, cur: 'cr', price: 20 },
    { id: 'auto2', n: 'AUTOSCAN +2', d: '2 extra scans start by themselves', auto: 2, cur: 'cr', price: 30 },
    { id: 'auto4', n: 'AUTOSCAN +4', d: '4 extra scans start by themselves', auto: 4, cur: 'cr', price: 45 }
  ];
  D.VIP = { n: 'FLEET PASS', days: 30, price: 20, cr: 25, spd: 10, daily: 100 };
  D.PROMO_PCT = 0;   // w Labradorze zniżka dotyczy tylko zakupu golda za TON (losowana z koła), nie cen w grze

  /* Staking */
  D.STAKES = [
    { id: 'test', n: 'TEST SCAN', secs: 60, pct: 3, inc: 1, test: true },
    { id: 'd1', n: '1 DAY', secs: 86400, pct: 5, inc: 2 },
    { id: 'd7', n: '7 DAYS', secs: 604800, pct: 14, inc: 5 },
    { id: 'd30', n: '30 DAYS', secs: 2592000, pct: 40, inc: 12 }
  ];
  D.REF_LEVELS = [
    { lv: 1, pct: 10, need: 0 }, { lv: 2, pct: 5, need: 3 }, { lv: 3, pct: 3, need: 10 },
    { lv: 4, pct: 2, need: 25 }, { lv: 5, pct: 1, need: 50 }
  ];
  D.BOT = 'CoriumRushBot';
  D.NOTIFY_URL = 'https://coriumrush-notify.abienio5.workers.dev';   // adres serwera powiadomień (Cloudflare Worker); pusty = powiadomienia wyłączone

  /* Misje dobowe (wiki Labradora, moduł z 22.09.2026): za zadania dostaje się WYŁĄCZNIE punkty misji (u nas MERITS), bez Gold/Kości.
     Wartości punktów z wiki. Pominięte (brak odpowiednika): zakup Gold, aukcje, staking LABR, Clash of Diggers, zaproszenie znajomego, sprzedaż eliksiru.
     Dzienne 'ench' i 'split' = 500 (zrzut z gry). Misje liczą się raz na dobę i resetują się o północy. */
  D.MISSIONS = [
    { id: 'login', n: 'Log in to the game', goal: 1, rew: { mp: 10 } },
    { id: 'cycle', n: 'Complete a deep space scan', goal: 1, rew: { mp: 30 } },
    { id: 'exped', n: 'Launch an expedition', goal: 1, rew: { mp: 30 } },
    { id: 'fu0', n: 'Synthesize a Scavenger laser', goal: 1, rew: { mp: 1500 } },
    { id: 'fu1', n: 'Synthesize an Industrial laser', goal: 1, rew: { mp: 6000 } },
    { id: 'fu2', n: 'Synthesize a Military laser', goal: 1, rew: { mp: 40000 } },
    { id: 'ru1', n: 'Find a level I mod on an expedition', goal: 1, rew: { mp: 300 } },
    { id: 'ru2', n: 'Combine a level II mod', goal: 1, rew: { mp: 1000 } },
    { id: 'ru3', n: 'Combine a level III mod', goal: 1, rew: { mp: 10000 } },
    { id: 'ru4', n: 'Combine a level IV mod', goal: 1, rew: { mp: 75000 } },
    { id: 'buyL', n: 'Buy a laser in the store', goal: 1, rew: { mp: 250 } },
    { id: 'sellL', n: 'Sell a laser in the store', goal: 1, rew: { mp: 250 } },
    { id: 'buyE', n: 'Buy an elixir in the store', goal: 1, rew: { mp: 250 } },
    { id: 'jackpot', n: 'Open a jackpot in a minigame', goal: 1, rew: { mp: 300 } },
    { id: 'ench', n: 'Overclock a laser successfully', goal: 1, rew: { mp: 500 } },
    { id: 'split', n: 'Split a laser', goal: 1, rew: { mp: 500 } }
  ];
  /* Misje stałe (wiki: „Заточки”): każdy poziom odbierasz raz. Mistrz ulepszeń: laser +1..+20 (razem 1 902 850), Rozszczepiacz: łącznie rozszczepionych laserów (razem 126 500) */
  D.QUESTS = [
    { id: 'ench', n: 'OVERCLOCK MASTER', stat: 'maxEnch', d: (g) => 'Overclock a laser to +' + g,
      goals: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
      pts: [50, 100, 200, 1000, 2000, 3500, 7000, 12000, 17000, 25000, 40000, 50000, 65000, 80000, 100000, 150000, 200000, 300000, 350000, 500000] },
    { id: 'split', n: 'DECONSTRUCTOR', stat: 'splits', d: (g) => 'Deconstruct ' + g + (g === 1 ? ' laser' : ' lasers') + ' in total',
      goals: [1, 5, 10, 50, 100, 250], pts: [1000, 3000, 7500, 15000, 30000, 70000] }
  ];
  /* Kapsuły (jak w Labradorze): tylko gwarantowane nagrody w zakresach; MP = punkty misji do minigier.
     Wooden jest darmowa co cd sekund, pozostałe kupujesz za CORIUM. (Labradorowe GRAM i BIG WIN pominięte: CORIUM tylko z kopalni.) */
  D.CAPS = [
    { id: 'wooden', n: 'SALVAGE POD', color: '#c2813a', cur: null, price: 0, cd: 5 * 3600, scrap: [5, 30], cr: [1, 3], mp: [10, 30] },
    { id: 'iron', n: 'ISOTOPE CASE', color: '#9aa7b8', cur: 'corium', price: 1, scrap: [10, 100], cr: [1, 5], mp: [250, 350] },
    { id: 'gold', n: 'REACTOR VAULT', color: '#fbbf24', cur: 'corium', price: 3, scrap: [30, 300], cr: [5, 10], mp: [700, 1100] },
    { id: 'diamond', n: 'CORIUM CRYO-TANK', color: '#38bdf8', cur: 'corium', price: 10, scrap: [100, 1000], cr: [10, 20], mp: [2500, 3500] }
  ];

  /* HERO / TRAINING: zwykły trening za SCRAP + INTENSIVE za EMBERS (osobny licznik poziomów) */
  D.TRAIN = [
    { id: 'scan', tbl: 'speed', n: 'SCANNER ARRAY', icon: 'scan', per: 1, unit: ' LY/h', base: 20, grow: 2, d: 'More SCRAP and EMBERS per scan, and a better Anomaly Mine extraction output.' },
    { id: 'luck', tbl: 'ls', n: 'SENSOR SENSITIVITY', icon: 'sensor', per: 1, unit: ' sens.', base: 2560, grow: 2, d: 'Better odds of rare finds in shop refreshes, cargo pods, salvage and the mine.' },
    { id: 'hull', tbl: 'ls', n: 'REACTOR CAPACITY', icon: 'shield', per: 1, unit: ' cap.', base: 2560, grow: 2, d: 'Longer scans (more reward per scan) and less wear on the mine.' }
  ];
  /* Tabele z wiki Labradora (Treningi). Dwie niezależne ścieżki, max poziom 25:
     SCRAP = Kości (koszt 1:1), CR = Złoto (koszt / 20, bo 1 CR = 20 Gold). Bonus = suma bonusu obu ścieżek. */
  D.TRAIN_MAX = 25;
  D.TRAIN_TBL = {
    speed: {
      bones: [20,40,80,160,320,640,1280,2560,5120,10240,20480,40960,81920,163840,327680,655360,1310720,2621440,5242880,10485760,20971520,41943040,83886080,167772160,335544320],
      bBonus: [0.11,0.13,0.16,0.21,0.28,0.38,0.53,0.73,0.98,1.28,1.63,2.03,2.48,2.98,3.58,4.28,5.08,6.08,7.58,9.58,11.68,13.88,16.18,18.58,21.08],
      gold: [10,20,50,300,500,1000,2500,5000,10000,15000,20000,25000,37500,50000,75000,100000,125000,150000,200000,250000,350000,500000,1000000,2500000,5000000],
      gBonus: [0.16,0.23,0.36,0.58,0.95,1.55,2.4,3.6,5.15,6.95,8.65,10.65,12.75,14.95,17.25,19.65,22.15,24.75,27.45,30.25,33.15,36.15,40.15,45.15,53.15]
    },
    ls: {   // Luck i Stamina mają te same koszty i bonusy
      bones: [2560,5120,10240,20480,40960,81920,163840,327680,655360,1310720,2621440,5242880,10485760,20971520,41943040,83886080,167772160,335544320,671088640,1342177280,2684354560,5368709120,10737418240,21474836480,42949672960],
      bBonus: [0.01,0.03,0.06,0.11,0.21,0.36,0.56,0.81,1.11,1.46,1.86,2.31,2.81,3.36,3.96,4.61,5.31,6.06,6.86,7.71,8.61,9.56,10.56,11.61,12.71],
      gold: [10,20,50,300,500,1000,2500,5000,10000,15000,20000,25000,37500,50000,75000,100000,125000,150000,200000,250000,350000,500000,1000000,2500000,5000000],
      gBonus: [0.01,0.03,0.06,0.16,0.36,0.66,1.06,1.56,2.16,2.86,3.66,4.56,5.56,6.66,7.86,9.16,10.56,12.06,13.66,15.36,17.16,19.06,21.06,24.06,28.06]
    }
  };
  /* n = poziom ścieżki SCRAP, m = poziom ścieżki EMBERS (0..25); zwraca koszt kolejnego poziomu lub null przy maksimum */
  D.trainCost = (t, n) => n >= D.TRAIN_MAX ? null : D.TRAIN_TBL[t.tbl].bones[n];
  D.trainIntCost = (t, m) => m >= D.TRAIN_MAX ? null : Math.max(1, Math.ceil(D.TRAIN_TBL[t.tbl].gold[m] / 20));
  D.trainStat = (t, n, m) => {
    const T = D.TRAIN_TBL[t.tbl];
    return (n > 0 ? T.bBonus[Math.min(n, 25) - 1] : 0) + (m > 0 ? T.gBonus[Math.min(m, 25) - 1] : 0);
  };
  D.BASE_SPEED = 0.1;       // bazowa prędkość kopania (m/h) i punkty statystyki 'Speed'
  D.MIN_PER_STAMINA = 5;    // minut cyklu za 1 pkt wytrzymałości (wiki: 180 + 5 x Scout + 5 x wytrzymałość)

  /* PROFESSIONS: Scout / Enchanter / Blacksmith, 3 węzły do poziomu 30 (EXP wydajesz po 1 poziomie) */
  D.PROFS = [
    { id: 'scout', n: 'SCOUT', icon: 'compass', color: '#38bdf8', src: 'EXP: 1 per finished scan, Hyper-Pulse and expedition (any result)',
      nodes: [
        { n: 'Scanner Array', d: '+1% scanner speed per level', k: 'cr', v: 1, u: '%' },
        { n: 'Endurance', d: '+5 min scan length and +1% total reactor capacity per level', k: 'endMin', v: 5, u: ' min', k2: 'stamPct', v2: 1, u2: '% capacity' },
        { n: 'Intuition', d: '+1% expedition success per level', k: 'intu', v: 1, u: '%' }
      ] },
    { id: 'enchanter', n: 'TECHNICIAN', icon: 'flask', color: '#a78bfa', src: 'EXP: each overclock attempt and each deconstruction (more for better lasers)',
      tbl: 'B',
      nodes: [
        { n: 'Generous Deconstruction', d: '+0.02% chance of a higher-quality Power Conduit per level', k: 'splitQ', v: 0.02, u: '%' },
        { n: 'Calibration Success', d: '+0.15% overclock success per level', k: 'ench', v: 0.15, u: '%' },
        { n: 'Thrifty Calibration', d: '−0.3% overclock fee per level', k: 'enchCost', v: 0.3, u: '%' }
      ] },
    { id: 'blacksmith', n: 'ENGINEER', icon: 'wrench', color: '#ff8c1a', src: 'EXP: only from synthesizing lasers and combining mods',
      nodes: [
        { n: 'Laser Forging', d: '−0.3% laser synthesis fee per level', k: 'fuseCost', v: 0.3, u: '%' },
        { n: 'Mod Smith', d: '−0.3% mod combine fee per level', k: 'modCost', v: 0.3, u: '%' },
        { n: 'Mod Mastery', d: '+0.3% mod combine success per level', k: 'modChance', v: 0.3, u: '%' }
      ] }
  ];
  /* POMOCNICY W KOPALNI (wiki): każdy laser na koncie daje punkty wg rzadkości, progi dają pomocników (mnożnik dochodu x2..x5) */
  D.HELPER_PTS = [1, 2, 3, 4];          // Scavenger / Industrial / Military / Guardian
  D.HELPER_AT = [3, 10, 30, 80];        // progi punktów dla 1..4 pomocników
  D.PROF_MAX = 30;
  /* Koszt EXP kolejnego poziomu węzła (tabele z wiki). A = Scout i Engineer, B = Technician. Indeks = obecny poziom. */
  D.PROF_TBL = {
    A: [1,2,4,7,10,13,16,20,24,28,32,36,40,45,50,55,60,65,70,80,90,100,120,140,160,180,200,250,300,500],
    B: [1,3,6,10,15,20,25,30,36,42,48,54,61,68,75,82,90,98,106,114,123,132,145,160,180,200,250,300,400,500]
  };
  D.profNodeCost = (lvl, pid) => (D.PROF_TBL[pid === 'enchanter' ? 'B' : 'A'][lvl]) || 0;
  /* EXP za akcje (wiki): kraft łopat wg tieru rodziców 4/16/64 (diament x4 = założenie), runy wg poziomu 1/2/8, ulepszenie wg tieru 1/4/16/64, split 1/2/6/18 */
  /* Odblokowanie wypraw: minimalny indeks sektora gracza (S.sector jest liczony od 0, na ekranie SECTOR = S.sector + 1) */
  D.EXP_UNLOCK = { neb: 0, ast: 2, der: 5 };   // DEBRIS FIELD od razu · ISOTOPE DRIFT od SECTOR 3 · MELTDOWN HULK od SECTOR 6
  D.EXP_FUSE = [4, 16, 64, 256]; D.EXP_RUNE = [1, 2, 8]; D.EXP_ENCH = [1, 4, 16, 64]; D.EXP_SPLIT = [1, 2, 6, 18];
  D.SPLIT_FEE = [6, 25, 100, 400];   // EMBERS za rozbicie lasera wg tieru (wiki: 500/2000/8000/32000 Gold, /80 jak opłaty ulepszeń)
  D.RUNE_CRAFT_FEE = [50, 150, 600];   // EMBERS (wiki: 1000 / 3000 / 12000 Gold, /20) za połączenie modów I→II, II→III, III→IV
  D.PROF_RESET_FEE = 50;      // EMBERS (1000 Gold w Labradorze / 20), pierwszy reset każdej profesji jest darmowy

  /* ACHIEVEMENTS (jak w grze referencyjnej): postęp = licznik, 5 progów, każdy odebrany próg daje stały bonus */
  D.ACH = [
    { id: 'miner', n: 'MINER', icon: 'pick', stat: 'cycles', desc: 'Complete deep space scans', tiers: [5, 25, 100, 250, 500, 750, 1000, 2000, 3000, 5000], k: 'cr', v: 0.5, label: '% scanner speed' },
    { id: 'explorer', n: 'EXPLORER', icon: 'compass', stat: 'expeds', desc: 'Go on expeditions', tiers: [5, 10, 25, 50, 100, 250, 500, 750, 1000, 2000], k: 'intu', v: 0.5, label: '% expedition success' },
    { id: 'keeper', n: 'MINE KEEPER', icon: 'wrench', stat: 'repairs', desc: 'Repair the mine', tiers: [10, 25, 50, 100, 200, 400, 600, 1200, 2400, 5000], k: 'mineLoot', v: 1, label: '% mine reward' }
  ];
})();
