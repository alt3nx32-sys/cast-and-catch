      const LAKE_CENTER = { col: 25, row: 17, waterRadius: 4.8, sandRadius: 5.5 };
      const SEA_START_COL = 38;
      const SEA_PIER = { colStart: 35, colEnd: 41, row: 15 };
      const HUB_POND = { x: 10.6 * TILE, y: 16.5 * TILE, rx: 24, ry: 15 };

      const SWAMP_ZONE = { x: 14 * TILE, y: 0.8 * TILE, w: 20.5 * TILE, h: 9.8 * TILE };
      const SWAMP_POOL = { col: 26.5, row: 5.8, rx: 4.4, ry: 2.7 };
      const SWAMP_PIER = { colStart: 20, colEnd: 23, row: 5 };

      const CANYON_ZONE = { x: 14 * TILE, y: 23.4 * TILE, w: 20.5 * TILE, h: 9.8 * TILE };
      const CANYON_POOL = { col: 26.5, row: 28.4, rx: 4.6, ry: 2.6 };
      const CANYON_PIER = { colStart: 20, colEnd: 23, row: 28 };

      // Wyspa Run: osobna wyspa na morzu (dostęp tylko promem od Kapitana). Dok po zachodniej stronie.
      const ENCHANT_ISLE = {
        col: 62.0, row: 18.0, rx: 3.9, ry: 3.0,
        dock: { colStart: 57.3, colEnd: 58.5, row: 18.9, half: 0.36 }
      };
      // Wyspa Zgasłej Latarni: mała wysepka daleko na wschodzie za Wyspą Run. Dostęp: LV.1 + zlecenie Kapitana (isleQuest).
      const ISLET = { col: 86.0, row: 18.0, rx: 10.0, ry: 8.0 };
      const ISLET_ARRIVE = { x: 78.5 * TILE, y: 18.5 * TILE };  // dokąd prom zabiera gracza
      function isOnIslet(wx, wy, scale = 1) {
        const col = wx / TILE;
        const row = wy / TILE;
        return inBlob(col - ISLET.col, row - ISLET.row, ISLET.rx * scale, ISLET.ry * scale, 5.1);
      }

      const ISLE_ARRIVE = { x: 59.0 * TILE, y: 17.5 * TILE };   // dokąd prom zabiera gracza
      const PIER_ARRIVE = { x: 40.6 * TILE, y: 15.0 * TILE };   // powrót na pomost

      // Miejsce cumowania łodzi gracza (południowa strona pomostu).
      const BOAT_BERTH = { x: 39.4 * TILE, y: 16.9 * TILE, heading: 0 };

      function isOnIsle(wx, wy, scale = 1) {
        const I = ENCHANT_ISLE;
        const col = wx / TILE;
        const row = wy / TILE;
        if (inBlob(col - I.col, row - I.row, I.rx * scale, I.ry * scale, 2.6)) return true;
        const d = I.dock;
        return scale === 1 && col >= d.colStart && col <= d.colEnd && Math.abs(row - d.row) <= d.half;
      }

      const NPCS = [
        { id: 'merchant', kind: 'merchant', shop: 'village', name: 'Merchant', roleKey: 'roleMerchant', x: 7.4 * TILE, y: 12.6 * TILE, color: '#f59e0b' },
        { id: 'angler', kind: 'angler', shop: 'village', name: 'Wędkarz', nameEn: 'Angler', roleKey: 'roleAngler', x: 11.4 * TILE, y: 12.6 * TILE, color: '#38bdf8' },
        { id: 'totem_vendor', kind: 'totem', name: 'Totemiarz', nameEn: 'Totem Seller', roleKey: 'roleTools', x: 5.4 * TILE, y: 12.6 * TILE, color: '#16a34a' },
        { id: 'questhub', kind: 'quest', name: 'Zleceniodawca', nameEn: 'Quest Giver', roleKey: 'roleQuest', x: 8.2 * TILE, y: 21.4 * TILE, color: '#34d399' },
        { id: 'mechanic', kind: 'mechanic', name: 'Mechanik', nameEn: 'Mechanic', roleKey: 'roleMechanic', x: 13.8 * TILE, y: 20.6 * TILE, color: '#c084fc' },
        { id: 'bait_vendor', kind: 'bait', shop: 'village', name: 'Przynęciarz', nameEn: 'Bait Vendor', roleKey: 'roleTools', x: 9.4 * TILE, y: 12.6 * TILE, color: '#fb923c' },
        { id: 'swamp_merchant', kind: 'merchant', shop: 'swamp', name: 'Błotny Kupiec', nameEn: 'Bog Merchant', roleKey: 'roleMerchant', x: 16.0 * TILE, y: 3.1 * TILE, color: '#f59e0b' },
        { id: 'swamp_angler', kind: 'angler', shop: 'swamp', name: 'Stary Torfiarz', nameEn: 'Old Peat Angler', roleKey: 'roleAngler', x: 19.3 * TILE, y: 3.1 * TILE, color: '#34d399' },
        { id: 'swamp_tools', kind: 'tools', shop: 'swamp', name: 'Zielarka Miri', nameEn: 'Herbalist Miri', roleKey: 'roleTools', x: 16.0 * TILE, y: 8.5 * TILE, color: '#a3e635' },
        { id: 'swamp_lore', kind: 'lore_swamp', name: 'Strażnik Mgły', nameEn: 'Mist Warden', roleKey: 'roleLore', x: 19.3 * TILE, y: 8.5 * TILE, color: '#6ee7b7' },
        { id: 'canyon_merchant', kind: 'merchant', shop: 'canyon', name: 'Skupnik Kwarcu', nameEn: 'Quartz Buyer', roleKey: 'roleMerchant', x: 16.0 * TILE, y: 25.4 * TILE, color: '#f59e0b' },
        { id: 'canyon_angler', kind: 'angler', shop: 'canyon', name: 'Mistrz Głębin', nameEn: 'Deeps Master', roleKey: 'roleAngler', x: 19.3 * TILE, y: 25.4 * TILE, color: '#22d3ee' },
        { id: 'canyon_tools', kind: 'tools', shop: 'canyon', name: 'Kowal Szkła', nameEn: 'Glass Smith', roleKey: 'roleTools', x: 16.0 * TILE, y: 31.0 * TILE, color: '#e879f9' },
        { id: 'canyon_lore', kind: 'lore_canyon', name: 'Kronikarz Dna', nameEn: 'Depths Chronicler', roleKey: 'roleLore', x: 19.3 * TILE, y: 31.0 * TILE, color: '#67e8f9' },
        // --- Pomost i plaże (strefa morska) ---
        { id: 'sea_captain', kind: 'lore', loreKeys: ['capLore1', 'capLore2', 'capLore3', 'capLore4', 'capLore5', 'capLore6'], sideQuest: 'isle', ferries: [{ toX: ISLE_ARRIVE.x, toY: ISLE_ARRIVE.y, labelKey: 'ferryToIsle', msgKey: 'ferryArrive' }, { toX: ISLET_ARRIVE.x, toY: ISLET_ARRIVE.y, labelKey: 'ferryToIslet', msgKey: 'ferryIsletArrive', needsIsleQuest: true }], name: 'Kapitan Salwa', nameEn: 'Captain Salt', roleKey: 'roleCaptain', x: 41.2 * TILE, y: 15.0 * TILE, color: '#eab308' },
        { id: 'lighthouse_keeper', kind: 'lore', loreKeys: ['keepLore1', 'keepLore2', 'keepLore3'], name: 'Latarnik Orzech', nameEn: 'Keeper Orzech', roleKey: 'roleKeeper', x: 36.7 * TILE, y: 7.9 * TILE, color: '#f97316' },
        { id: 'net_mender', kind: 'lore', loreKeys: ['netLore1', 'netLore2', 'netLore3'], name: 'Siatkarka Mewa', nameEn: 'Net-Mender Mewa', roleKey: 'roleNets', x: 37.2 * TILE, y: 12.0 * TILE, color: '#ec4899' },
        { id: 'old_sailor', kind: 'lore', loreKeys: ['sailLore1', 'sailLore2', 'sailLore3', 'sailLore4'], name: 'Stary Bosman', nameEn: 'Old Bosun', roleKey: 'roleSailor', x: 35.9 * TILE, y: 22.5 * TILE, color: '#64748b' },
        { id: 'beach_kid', kind: 'lore', loreKeys: ['kidLore1', 'kidLore2', 'kidLore3'], name: 'Pip Zbieracz Muszli', nameEn: 'Pip the Shell Collector', roleKey: 'roleKid', x: 36.2 * TILE, y: 25.6 * TILE, color: '#ef4444' },
        // --- Wyspa Run (enchanty) ---
        { id: 'enchantress', kind: 'enchanter', name: 'Zaklinaczka Iva', nameEn: 'Enchantress Iva', roleKey: 'roleEnchanter', x: 62.0 * TILE, y: 19.5 * TILE, color: '#c084fc', ferry: { toX: PIER_ARRIVE.x, toY: PIER_ARRIVE.y, labelKey: 'ferryBack', msgKey: 'ferryReturn' } },
        { id: 'isle_warden', kind: 'lore', loreKeys: ['isleLore1', 'isleLore2', 'isleLore3'], name: 'Strażnik Kamieni', nameEn: 'Stone Warden', roleKey: 'roleWarden', x: 85.0 * TILE, y: 11.8 * TILE, color: '#94a3b8' },
        // --- Wyspa Run: sklepy ---
        { id: 'rune_smith', kind: 'angler', shop: 'isle', name: 'Kowalka Run Astrid', nameEn: 'Runesmith Astrid', roleKey: 'roleAngler', x: 83.5 * TILE, y: 18.0 * TILE, color: '#a78bfa' },
        { id: 'bait_alchemist', kind: 'bait', shop: 'isle', name: 'Alchemik Przynęt Fiolek', nameEn: 'Bait Alchemist Fiolek', roleKey: 'roleTools', x: 86.5 * TILE, y: 21.5 * TILE, color: '#22d3ee' },
        { id: 'castaway_jonas', kind: 'npcquest', questNpc: 'castaway_jonas', name: 'Rozbitek Jonas', nameEn: 'Castaway Jonas', roleKey: 'roleQuest', x: 83.0 * TILE, y: 14.5 * TILE, color: '#f97316',
          intro: 'Rozbił mnie sztorm trzy lata temu i jakoś zostałem. Dużo jem, dużo gadam. Pomożesz mi z łowieniem?', introEn: 'A storm wrecked me here three years ago and somehow I stayed. I eat a lot and talk even more. Will you help me fish?' },
        { id: 'cartographer_selene', kind: 'npcquest', questNpc: 'cartographer_selene', name: 'Kartografka Selene', nameEn: 'Cartographer Selene', roleKey: 'roleQuest', x: 92.0 * TILE, y: 21.0 * TILE, color: '#38bdf8',
          intro: 'Rysuję mapę prądów i wielkich ryb. Brakuje mi okazów, które widziałam tylko z daleka.', introEn: 'I am drawing a map of currents and great fish. I still need specimens I have only seen from afar.' },
        // --- Wyspa Zgasłej Latarni ---
        { id: 'pearl_diver_kora', kind: 'npcquest', questNpc: 'pearl_diver_kora', name: 'Poławiaczka Kora', nameEn: 'Pearl Diver Kora', roleKey: 'roleQuest', x: 91.5 * TILE, y: 18.0 * TILE, color: '#f472b6',
          intro: 'Nurkowałam po perły, dopóki ryby nie okazały się lepszym interesem. Zrobisz coś dla mnie na wodzie?', introEn: 'I dove for pearls until fish turned out to be better business. Will you do something for me on the water?' },
        { id: 'hermit_tobias', kind: 'lore', loreKeys: ['isletLore1', 'isletLore2', 'isletLore3', 'isletLore4'], ferry: { toX: PIER_ARRIVE.x, toY: PIER_ARRIVE.y, labelKey: 'ferryBack', msgKey: 'ferryReturn' }, name: 'Pustelnik Tobiasz', nameEn: 'Hermit Tobias', roleKey: 'roleHermit', x: 80.5 * TILE, y: 21.0 * TILE, color: '#fbbf24' },
        // --- Szkutnik: sprzedaje łodzie ---
        { id: 'shipwright', kind: 'shipwright', name: 'Szkutnik Dąb', nameEn: 'Shipwright Oakes', roleKey: 'roleShipwright', x: 37.0 * TILE, y: 16.5 * TILE, color: '#a16207' }
      ];

      // Która opowieść będzie następna u danego NPC (tylko na czas sesji).
      const loreStoryIndex = {};

      // Łodzie na morzu. mode 'moor' = zacumowana (kołysze się), 'patrol' = pływa tam i z powrotem A<->B.
      // Trasy omijają pomost (rząd 15, kolumny 35–41.9). Duch widoczny tylko nocą / podczas zaćmienia i krwawego księżyca.
      const BOATS = [
        { id: 'mewa', type: 'fishing', name: 'Mewa', mode: 'moor', x: 43.6 * TILE, y: 12.7 * TILE, heading: 0.35, hull: '#b45309', trim: '#fde68a', len: 46, rope: { x: 41.7 * TILE, y: 14.6 * TILE } },
        { id: 'stokrotka', type: 'rowboat', name: 'Stokrotka II', mode: 'moor', x: 41.5 * TILE, y: 17.6 * TILE, heading: -0.25, hull: '#0f766e', trim: '#ccfbf1', len: 30, rope: { x: 40.4 * TILE, y: 15.5 * TILE } },
        { id: 'czapla', type: 'fishing', name: 'Srebrna Czapla', mode: 'moor', x: 57.1 * TILE, y: 20.2 * TILE, heading: -0.12, hull: '#475569', trim: '#e0e7ff', len: 40, rope: { x: 58.2 * TILE, y: 19.2 * TILE } },
        { id: 'bryza', type: 'sloop', name: 'Bryza', mode: 'patrol', ax: 56.0 * TILE, ay: 6.0 * TILE, bx: 76.0 * TILE, by: 10.5 * TILE, period: 110, phase: 0.3, hull: '#fef3c7', trim: '#dc2626', len: 56 },
        { id: 'rybaczka', type: 'trawler', name: 'Wielka Rybaczka', mode: 'patrol', ax: 62.0 * TILE, ay: 31.0 * TILE, bx: 79.0 * TILE, by: 26.5 * TILE, period: 95, phase: 0.6, hull: '#475569', trim: '#38bdf8', len: 72 },
        { id: 'zefir', type: 'sloop', name: 'Zefir', mode: 'patrol', ax: 44.5 * TILE, ay: 4.6 * TILE, bx: 50.4 * TILE, by: 7.6 * TILE, period: 42, phase: 0.1, hull: '#e2e8f0', trim: '#1d4ed8', len: 56 },
        { id: 'wdowa', type: 'trawler', name: 'Stara Wdowa', mode: 'patrol', ax: 47.6 * TILE, ay: 32.3 * TILE, bx: 47.6 * TILE, by: 26.9 * TILE, period: 46, phase: 0.45, hull: '#334155', trim: '#f97316', len: 72 },
        { id: 'fala', type: 'fishing', name: 'Fala', mode: 'patrol', ax: 46.4 * TILE, ay: 12.4 * TILE, bx: 50.2 * TILE, by: 16.2 * TILE, period: 56, phase: 0.7, hull: '#1d4ed8', trim: '#e0f2fe', len: 42 },
        { id: 'ghost', type: 'ghost', name: '???', mode: 'patrol', ax: 62.5 * TILE, ay: 31.5 * TILE, bx: 53.0 * TILE, by: 26.0 * TILE, period: 100, phase: 0, hull: '#94a3b8', trim: '#cbd5e1', len: 64 }
      ];

      const GULLS = [
        { cx: 40.5 * TILE, cy: 9.5 * TILE, rx: 96, ry: 44, sp: 0.55, ph: 0.0 },
        { cx: 44.0 * TILE, cy: 18.5 * TILE, rx: 80, ry: 52, sp: -0.45, ph: 2.1 },
        { cx: 37.0 * TILE, cy: 24.0 * TILE, rx: 60, ry: 36, sp: 0.62, ph: 4.0 },
        { cx: 47.0 * TILE, cy: 26.0 * TILE, rx: 110, ry: 48, sp: 0.4, ph: 1.3 },
        { cx: 60.0 * TILE, cy: 12.0 * TILE, rx: 120, ry: 50, sp: 0.4, ph: 0.7 },
        { cx: 70.0 * TILE, cy: 24.0 * TILE, rx: 140, ry: 60, sp: -0.35, ph: 2.5 }
      ];

      function npcName(npc) { return state.lang === 'en' && npc.nameEn ? npc.nameEn : npc.name; }
      function npcRole(npc) { return t(npc.roleKey); }

      const DECOR_HOUSES = [
        { x: 4.1 * TILE, y: 8.4 * TILE, w: 82, h: 56, roof: '#b45309', wall: '#e2e8f0', chimney: true },
        { x: 10.4 * TILE, y: 8.0 * TILE, w: 88, h: 58, roof: '#991b1b', wall: '#f1f5f9', chimney: true },
        { x: 4.3 * TILE, y: 24.6 * TILE, w: 84, h: 56, roof: '#047857', wall: '#f1f5f9', chimney: true }
      ];

      const VILLAGE_PROPS = [
        { kind: 'stall', x: 7.4 * TILE, y: 11.3 * TILE, accent: '#f59e0b', solid: true, r: 14 },
        { kind: 'rod_rack', x: 11.4 * TILE, y: 11.3 * TILE, accent: '#38bdf8', solid: true, r: 12 },
        { kind: 'cottage', x: 7.3 * TILE, y: 20.1 * TILE, roof: '#0f766e', wall: '#f1f5f9', solid: true, r: 18 },
        { kind: 'workshop', x: 14.5 * TILE, y: 19.2 * TILE, roof: '#334155', wall: '#cbd5e1', solid: true, r: 18 },
        { kind: 'footbridge', x: HUB_POND.x, y: HUB_POND.y },
        { kind: 'lantern', x: 6.6 * TILE, y: 14.2 * TILE },
        { kind: 'lantern', x: 12.4 * TILE, y: 14.2 * TILE },
        { kind: 'lantern', x: 9.4 * TILE, y: 20.4 * TILE },
        { kind: 'barrel', x: 6.2 * TILE, y: 11.8 * TILE, solid: true, r: 6 },
        { kind: 'wood', x: 13.0 * TILE, y: 17.8 * TILE },
        { kind: 'lantern', x: 15.2 * TILE, y: 4.6 * TILE },
        { kind: 'lantern', x: 20.4 * TILE, y: 7.6 * TILE },
        { kind: 'bush', x: 14.8 * TILE, y: 1.8 * TILE, r: 15, solid: true },
        { kind: 'bush', x: 22.0 * TILE, y: 1.6 * TILE, r: 16, solid: true },
        { kind: 'bush', x: 32.2 * TILE, y: 2.2 * TILE, r: 17, solid: true },
        { kind: 'bush', x: 32.8 * TILE, y: 9.2 * TILE, r: 15, solid: true },
        { kind: 'reed', x: 22.4 * TILE, y: 4.0 * TILE },
        { kind: 'reed', x: 24.1 * TILE, y: 3.1 * TILE },
        { kind: 'reed', x: 29.8 * TILE, y: 3.5 * TILE },
        { kind: 'reed', x: 30.8 * TILE, y: 7.5 * TILE },
        { kind: 'reed', x: 23.4 * TILE, y: 8.2 * TILE },
        { kind: 'lily', x: 25.0 * TILE, y: 4.6 * TILE },
        { kind: 'lily', x: 27.9 * TILE, y: 7.0 * TILE },
        { kind: 'lily', x: 29.1 * TILE, y: 5.2 * TILE },
        { kind: 'mushroom', x: 17.5 * TILE, y: 6.0 * TILE },
        { kind: 'mushroom', x: 14.7 * TILE, y: 9.4 * TILE },
        { kind: 'mushroom', x: 31.6 * TILE, y: 5.0 * TILE },
        { kind: 'log', x: 17.6 * TILE, y: 1.9 * TILE, solid: true, r: 8 },
        { kind: 'lantern', x: 15.2 * TILE, y: 27.0 * TILE },
        { kind: 'lantern', x: 20.4 * TILE, y: 29.6 * TILE },
        { kind: 'wood', x: 15.2 * TILE, y: 28.4 * TILE },
        { kind: 'barrel', x: 16.4 * TILE, y: 28.6 * TILE, solid: true, r: 6 },
        { kind: 'barrel', x: 17.2 * TILE, y: 28.2 * TILE, solid: true, r: 6 },
        { kind: 'cart', x: 17.6 * TILE, y: 26.8 * TILE, solid: true, r: 11 },
        { kind: 'crystal', x: 14.7 * TILE, y: 24.4 * TILE, color: '#22d3ee', s: 1.0, solid: true, r: 7 },
        { kind: 'crystal', x: 21.8 * TILE, y: 24.2 * TILE, color: '#e879f9', s: 1.15, solid: true, r: 8 },
        { kind: 'crystal', x: 31.8 * TILE, y: 24.6 * TILE, color: '#38bdf8', s: 1.2, solid: true, r: 8 },
        { kind: 'crystal', x: 32.8 * TILE, y: 31.0 * TILE, color: '#f472b6', s: 1.1, solid: true, r: 7 },
        { kind: 'crystal', x: 22.4 * TILE, y: 31.8 * TILE, color: '#67e8f9', s: 0.95, solid: true, r: 7 },
        { kind: 'crystal', x: 14.9 * TILE, y: 32.0 * TILE, color: '#a855f7', s: 0.9, solid: true, r: 7 },
        { kind: 'rock', x: 20.8 * TILE, y: 24.8 * TILE, solid: true, r: 9 },
        { kind: 'rock', x: 32.6 * TILE, y: 27.8 * TILE, solid: true, r: 9 },
        { kind: 'rock', x: 18.2 * TILE, y: 31.8 * TILE, solid: true, r: 9 },
        // --- Pomost i plaże ---
        { kind: 'lighthouse', x: 36.6 * TILE, y: 6.3 * TILE, solid: true, r: 13 },
        { kind: 'net_rack', x: 36.3 * TILE, y: 11.1 * TILE, solid: true, r: 14 },
        { kind: 'umbrella', x: 36.9 * TILE, y: 18.2 * TILE, color: '#ef4444' },
        { kind: 'umbrella', x: 36.2 * TILE, y: 19.6 * TILE, color: '#38bdf8' },
        { kind: 'campfire', x: 36.8 * TILE, y: 21.8 * TILE },
        { kind: 'driftwood', x: 35.8 * TILE, y: 21.2 * TILE },
        { kind: 'driftwood', x: 37.3 * TILE, y: 23.0 * TILE },
        { kind: 'beached_boat', x: 37.0 * TILE, y: 27.6 * TILE, solid: true, r: 14 },
        { kind: 'shell', x: 36.0 * TILE, y: 24.4 * TILE, color: '#f9a8d4' },
        { kind: 'shell', x: 37.5 * TILE, y: 25.9 * TILE, color: '#fdba74' },
        { kind: 'shell', x: 36.4 * TILE, y: 29.3 * TILE, color: '#fef3c7' },
        { kind: 'shell', x: 37.2 * TILE, y: 9.3 * TILE, color: '#f9a8d4' },
        { kind: 'shell', x: 36.1 * TILE, y: 14.2 * TILE, color: '#fdba74' },
        { kind: 'lantern', x: 37.8 * TILE, y: 14.3 * TILE },
        { kind: 'lantern', x: 41.4 * TILE, y: 14.3 * TILE },
        { kind: 'buoy', x: 43.0 * TILE, y: 8.8 * TILE },
        { kind: 'buoy', x: 44.2 * TILE, y: 16.6 * TILE },
        { kind: 'buoy', x: 50.6 * TILE, y: 27.4 * TILE },
        { kind: 'buoy', x: 40.4 * TILE, y: 11.4 * TILE },
        // --- Wyspa Run ---
        { kind: 'altar', x: 62.0 * TILE, y: 17.8 * TILE, solid: true, r: 15 },
        { kind: 'standing_stone', x: 64.3 * TILE, y: 17.8 * TILE, solid: true, r: 7 },
        { kind: 'standing_stone', x: 63.15 * TILE, y: 16.15 * TILE, solid: true, r: 7 },
        { kind: 'standing_stone', x: 60.85 * TILE, y: 16.15 * TILE, solid: true, r: 7 },
        { kind: 'standing_stone', x: 59.7 * TILE, y: 17.8 * TILE, solid: true, r: 7 },
        { kind: 'standing_stone', x: 60.85 * TILE, y: 19.45 * TILE, solid: true, r: 7 },
        { kind: 'standing_stone', x: 63.15 * TILE, y: 19.45 * TILE, solid: true, r: 7 },
        { kind: 'palm', x: 59.7 * TILE, y: 16.0 * TILE, solid: true, r: 6 },
        { kind: 'palm', x: 64.6 * TILE, y: 19.8 * TILE, solid: true, r: 6 },
        { kind: 'palm', x: 60.3 * TILE, y: 20.4 * TILE, solid: true, r: 6 },
        { kind: 'shell', x: 65.1 * TILE, y: 18.4 * TILE, color: '#f9a8d4' },
        { kind: 'shell', x: 59.0 * TILE, y: 17.1 * TILE, color: '#fdba74' },
        { kind: 'lantern', x: 58.7 * TILE, y: 18.4 * TILE },
        { kind: 'lantern', x: 64.0 * TILE, y: 20.5 * TILE },
        // --- Wyspa Zgasłej Latarni ---
        { kind: 'lighthouse', x: 89.0 * TILE, y: 13.9 * TILE, solid: true, r: 13 },
        { kind: 'campfire', x: 82.0 * TILE, y: 22.1 * TILE },
        { kind: 'beached_boat', x: 91.7 * TILE, y: 22.3 * TILE, solid: true, r: 14 },
        { kind: 'driftwood', x: 87.1 * TILE, y: 23.4 * TILE },
        { kind: 'palm', x: 80.9 * TILE, y: 15.6 * TILE, solid: true, r: 6 },
        { kind: 'palm', x: 93.6 * TILE, y: 17.5 * TILE, solid: true, r: 6 },
        { kind: 'standing_stone', x: 84.4 * TILE, y: 14.2 * TILE, solid: true, r: 7 },
        { kind: 'shell', x: 81.7 * TILE, y: 23.7 * TILE, color: '#fef3c7' },
        { kind: 'shell', x: 92.8 * TILE, y: 20.4 * TILE, color: '#f9a8d4' },
        { kind: 'lantern', x: 80.1 * TILE, y: 21.0 * TILE },
        { kind: 'palm', x: 87.0 * TILE, y: 24.0 * TILE, solid: true, r: 6 },
        { kind: 'palm', x: 94.5 * TILE, y: 15.5 * TILE, solid: true, r: 6 },
        { kind: 'palm', x: 80.0 * TILE, y: 13.5 * TILE, solid: true, r: 6 },
        { kind: 'standing_stone', x: 93.0 * TILE, y: 13.5 * TILE, solid: true, r: 7 },
        { kind: 'lantern', x: 86.5 * TILE, y: 16.0 * TILE },
        { kind: 'driftwood', x: 89.0 * TILE, y: 24.5 * TILE },
        { kind: 'shell', x: 78.0 * TILE, y: 20.5 * TILE, color: '#fef3c7' },
        { kind: 'buoy', x: 73.5 * TILE, y: 18.0 * TILE },
        { kind: 'buoy', x: 74.0 * TILE, y: 26.0 * TILE },
        // --- Otwarte morze (rozszerzona mapa) ---
        { kind: 'wreck', x: 56.5 * TILE, y: 28.5 * TILE, solid: true, r: 26 },
        { kind: 'rock', x: 54.9 * TILE, y: 27.2 * TILE, solid: true, r: 9 },
        { kind: 'rock', x: 58.2 * TILE, y: 29.8 * TILE, solid: true, r: 9 },
        { kind: 'rock', x: 58.6 * TILE, y: 26.8 * TILE, solid: true, r: 9 },
        { kind: 'buoy', x: 52.4 * TILE, y: 8.2 * TILE },
        { kind: 'buoy', x: 70.0 * TILE, y: 10.0 * TILE },
        { kind: 'buoy', x: 72.5 * TILE, y: 28.0 * TILE },
        { kind: 'buoy', x: 74.5 * TILE, y: 11.0 * TILE }
      ];

