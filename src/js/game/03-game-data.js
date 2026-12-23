      const RODS = {
        field: { id: 'field', shop: 'village', name: 'Wędka Polowa', nameEn: 'Field Rod', short: 'Polowa', shortEn: 'Field', price: 0, power: 1, control: 2, luck: 0, xpBonus: 0.0, castRange: 96, sweetWidth: 0.34, maxFishValue: 26, rarityBonus: 0, color: '#cbd5e1', desc: 'Podstawowa wędka startowa na drobne ryby.', descEn: 'Basic starter rod for small catches.' },
        steel: { id: 'steel', shop: 'village', name: 'Wędka Stalowa', nameEn: 'Steel Rod', short: 'Stalowa', shortEn: 'Steel', price: 900, power: 3, control: 4, luck: 2, xpBonus: 0.08, castRange: 124, sweetWidth: 0.29, maxFishValue: 75, rarityBonus: 0.14, color: '#38bdf8', desc: 'Solidny zasięg i większa siła holu.', descEn: 'Solid casting reach and stronger pull.' },
        titan: { id: 'titan', shop: 'village', name: 'Wędka Tytanowa', nameEn: 'Titan Rod', short: 'Tytanowa', shortEn: 'Titan', price: 3200, power: 5, control: 6, luck: 4, xpBonus: 0.18, castRange: 152, sweetWidth: 0.25, maxFishValue: 240, rarityBonus: 0.28, color: '#f59e0b', desc: 'Wędka na trudniejsze ryby morskie i bagienne.', descEn: 'Built for tougher sea and swamp catches.' },
        peat: { id: 'peat', shop: 'swamp', name: 'Wędka Torfowa', nameEn: 'Peat Rod', short: 'Torfowa', shortEn: 'Peat', price: 2200, power: 4, control: 6, luck: 4, xpBonus: 0.15, castRange: 140, sweetWidth: 0.28, maxFishValue: 180, rarityBonus: 0.24, color: '#84cc16', desc: 'Stworzona na gęstą wodę Szepczących Bagien.', descEn: 'Made for the dense waters of Whispering Swamp.' },
        bogfang: { id: 'bogfang', shop: 'swamp', name: 'Kieł Bagienny', nameEn: 'Bogfang', short: 'Kieł', shortEn: 'Bogfang', price: 5500, power: 7, control: 7, luck: 6, xpBonus: 0.26, castRange: 165, sweetWidth: 0.24, maxFishValue: 480, rarityBonus: 0.38, color: '#a3e635', desc: 'Wyciąga rzadkie gady i ryby z torfowej toni.', descEn: 'Pulls rare swamp dwellers from peat depths.' },
        quartz: { id: 'quartz', shop: 'canyon', name: 'Wędka Kwarcowa', nameEn: 'Quartz Rod', short: 'Kwarcowa', shortEn: 'Quartz', price: 7000, power: 8, control: 8, luck: 7, xpBonus: 0.30, castRange: 175, sweetWidth: 0.23, maxFishValue: 650, rarityBonus: 0.42, color: '#22d3ee', desc: 'Lekka wędka z włókna szklanego kopalni.', descEn: 'Lightweight mine-crafted fiberglass rod.' },
        abyss: { id: 'abyss', shop: 'canyon', name: 'Szklana Otchłań', nameEn: 'Glass Abyss', short: 'Otchłań', shortEn: 'Abyss', price: 12000, power: 11, control: 10, luck: 10, xpBonus: 0.45, castRange: 196, sweetWidth: 0.21, maxFishValue: 9999, rarityBonus: 0.62, color: '#e879f9', desc: 'Najpotężniejsza wędka w całym świecie wyspy.', descEn: 'The mightiest rod across the entire island.' },
        runic: { id: 'runic', shop: 'isle', minLevel: 18, name: 'Wędka Runiczna', nameEn: 'Runic Rod', short: 'Runiczna', shortEn: 'Runic', price: 15000, power: 12, control: 11, luck: 11, xpBonus: 0.50, castRange: 206, sweetWidth: 0.20, maxFishValue: 9999, rarityBonus: 0.68, color: '#a78bfa', desc: 'Wykuta z run Wyspy Run. Stabilna i daleko rzuca.', descEn: 'Forged from the runes of Rune Isle. Steady and long-casting.' },
        stormcaller: { id: 'stormcaller', shop: 'isle', minLevel: 24, name: 'Burzowa Wędka', nameEn: 'Stormcaller', short: 'Burzowa', shortEn: 'Storm', price: 21000, power: 13, control: 12, luck: 12, xpBonus: 0.56, castRange: 218, sweetWidth: 0.19, maxFishValue: 9999, rarityBonus: 0.76, color: '#38bdf8', desc: 'Przyciąga ryby jak błyskawica. Świetna na głębinę.', descEn: 'Draws fish like lightning. Great for the deep sea.' },
        leviathan: { id: 'leviathan', shop: 'isle', minLevel: 30, name: 'Harpun Lewiatana', nameEn: 'Leviathan Spear', short: 'Lewiatan', shortEn: 'Leviathan', price: 32000, power: 15, control: 13, luck: 14, xpBonus: 0.66, castRange: 232, sweetWidth: 0.18, maxFishValue: 9999, rarityBonus: 0.92, color: '#f43f5e', desc: 'Najpotężniejsza wędka morza. Dla tych, którzy łowią legendy.', descEn: 'The mightiest rod of the sea. For those who hunt legends.' }
      };

      const TOOLS = {
        swamp_lantern: { id: 'swamp_lantern', shop: 'swamp', name: 'Latarnia Bagienna', nameEn: 'Swamp Lantern', price: 240, desc: 'Skraca czas oczekiwania na branie o 20%.', descEn: 'Reduces bite wait time by 20%.' },
        herb_lure: { id: 'herb_lure', shop: 'swamp', name: 'Zanęta Ziołowa', nameEn: 'Herb Lure', price: 390, desc: '+15% szansy na rzadsze gatunki.', descEn: '+15% chance for rarer species.' },
        quartz_gloves: { id: 'quartz_gloves', shop: 'canyon', name: 'Rękawice Kwarcowe', nameEn: 'Quartz Gloves', price: 520, desc: 'Zwiększa siłę zwijania podczas minigry.', descEn: 'Increases reeling gain during the minigame.' },
        deep_magnet: { id: 'deep_magnet', shop: 'canyon', name: 'Magnes Głębinowy', nameEn: 'Deep Magnet', price: 820, desc: 'Zwiększa wartość sprzedawanych łupów o 15%.', descEn: 'Increases sold loot value by 15%.' }
      };

      const BAITS = {
        worm: { id: 'worm', shop: 'village', name: 'Robak Ziemny', nameEn: 'Earthworm', price: 35, pack: 10, waitMult: 0.9, rarityBoost: 0.05, color: '#fb923c', desc: 'Lekko skraca czekanie i podbija rzadkość.', descEn: 'Slightly trims wait time and boosts rarity.' },
        minnow_bait: { id: 'minnow_bait', shop: 'village', name: 'Błystka Rzeczna', nameEn: 'River Spinner', price: 110, pack: 10, waitMult: 0.82, rarityBoost: 0.14, color: '#38bdf8', desc: 'Dobrze ściąga lepsze okazy.', descEn: 'Draws stronger catches.' },
        glow_leech: { id: 'glow_leech', shop: 'village', name: 'Pijawka Neonowa', nameEn: 'Neon Leech', price: 240, pack: 10, waitMult: 0.75, rarityBoost: 0.25, color: '#22d3ee', desc: 'Mocno zwiększa szansę na rzadkie ryby.', descEn: 'Strongly boosts rare fish odds.' },
        void_krill: { id: 'void_krill', shop: 'village', name: 'Kryl Otchłani', nameEn: 'Void Krill', price: 420, pack: 10, waitMult: 0.68, rarityBoost: 0.38, color: '#e879f9', desc: 'Przynęta z głębin na najgrubsze sztuki.', descEn: 'Deep-sea bait for massive catches.' },
        rune_shrimp: { id: 'rune_shrimp', shop: 'isle', name: 'Krewetka Runiczna', nameEn: 'Rune Shrimp', price: 520, pack: 10, waitMult: 0.62, rarityBoost: 0.46, color: '#a78bfa', desc: 'Świeci runami. Szybkie brania i rzadsze okazy.', descEn: 'Glows with runes. Fast bites and rarer catches.' },
        moon_jelly: { id: 'moon_jelly', shop: 'isle', name: 'Meduza Księżycowa', nameEn: 'Moon Jelly', price: 780, pack: 10, waitMult: 0.57, rarityBoost: 0.56, color: '#93c5fd', desc: 'Delikatna przynęta, na którą rzucają się drapieżniki.', descEn: 'A delicate lure that predators cannot resist.' },
        leviathan_oil: { id: 'leviathan_oil', shop: 'isle', name: 'Tran Lewiatana', nameEn: 'Leviathan Oil', price: 1250, pack: 8, waitMult: 0.5, rarityBoost: 0.78, color: '#f43f5e', desc: 'Legendarny tran. Najkrótsze czekanie i najlepsze okazy.', descEn: 'Legendary oil. Shortest waits and the finest catches.' }
      };

      // ---- Łodzie gracza (kupowane u Szkutnika) ----
      const PLAYER_BOATS = {
        dinghy: { id: 'dinghy', name: 'Łódź Wiosłowa', nameEn: 'Rowboat', type: 'rowboat', price: 800, minLevel: 10, speed: 125, cargoBonus: 4, seaRarity: 0.0, len: 30, hull: '#0f766e', trim: '#ccfbf1', desc: 'Mała i zwrotna. Pozwala wypłynąć za zasięg wędki z pomostu.', descEn: 'Small and nimble. Lets you leave the pier casting range.' },
        skiff: { id: 'skiff', name: 'Kuter Rybacki', nameEn: 'Fishing Cutter', type: 'fishing', price: 3000, minLevel: 14, speed: 160, cargoBonus: 10, seaRarity: 0.06, len: 44, hull: '#b45309', trim: '#fde68a', desc: 'Solidny kuter z większą ładownią i lepszym łowiskiem.', descEn: 'Sturdy cutter with a bigger hold and better fishing.' },
        sloop: { id: 'sloop', name: 'Jacht Żaglowy', nameEn: 'Sailing Sloop', type: 'sloop', price: 8500, minLevel: 20, speed: 205, cargoBonus: 18, seaRarity: 0.12, len: 56, hull: '#e2e8f0', trim: '#1d4ed8', desc: 'Najszybsza łódź. Idealna na dalekie rejsy po otwartym morzu.', descEn: 'The fastest boat. Ideal for long open-sea voyages.' },
        trawler: { id: 'trawler', name: 'Trawler Głębinowy', nameEn: 'Deep Trawler', type: 'trawler', price: 18000, minLevel: 28, speed: 170, cargoBonus: 40, seaRarity: 0.2, len: 72, hull: '#334155', trim: '#f97316', desc: 'Ogromna ładownia i najlepsze szanse na rzadkie okazy z głębin.', descEn: 'Huge hold and the best odds for rare deep-sea catches.' }
      };
      const BOAT_SELL_RATE = 0.6; // zwrot przy sprzedaży łodzi u Szkutnika (to samo w server.js)
      const DEEP_MIN_TILES = 8; // tyle kafli od brzegu / pomostu / wyspy zaczyna się głębina

      function sanitizeBoatState(raw, owned) {
        if (!raw || typeof raw !== 'object' || !PLAYER_BOATS[raw.id] || !Array.isArray(owned) || !owned.includes(raw.id)) return null;
        const x = Number(raw.x);
        const y = Number(raw.y);
        return {
          id: raw.id,
          x: Number.isFinite(x) ? Math.max(-38 * TILE, Math.min((COLS - 1) * TILE, x)) : 39.4 * TILE,
          y: Number.isFinite(y) ? Math.max(-32 * TILE, Math.min((ROWS + 32) * TILE, y)) : 16.9 * TILE,
          heading: Number.isFinite(Number(raw.heading)) ? Number(raw.heading) : 0,
          aboard: Boolean(raw.aboard)
        };
      }

      // ---- Enchanty na wędki (Wyspa Run) ----
      const ENCHANT_MAX_LVL = 3;
      const ENCHANT_COSTS = { essence: [60, 160, 380], cash: [200, 650, 1800] }; // koszt poziomu 1 / 2 / 3
      const ENCHANT_SLOTS = { field: 1, steel: 2, titan: 2, peat: 2, bogfang: 3, quartz: 3, abyss: 4, runic: 4, stormcaller: 4, leviathan: 5 };
      const ESSENCE_PER_VALUE = 0.18; // Esencja za ofiarowaną rybę = wartość ryby * 0.18
      const ENCHANTS = {
        swiftbite: { id: 'swiftbite', name: 'Szybkie Branie', nameEn: 'Swift Bite', color: '#fbbf24', per: 8, desc: 'Skraca czas oczekiwania na branie o {v}%.', descEn: 'Cuts bite wait time by {v}%.' },
        steady: { id: 'steady', name: 'Pewna Ręka', nameEn: 'Steady Hand', color: '#34d399', per: 2, desc: 'Poszerza złote pole minigry o {v} pkt proc.', descEn: 'Widens the minigame sweet spot by {v} pts.' },
        grip: { id: 'grip', name: 'Żelazny Chwyt', nameEn: 'Iron Grip', color: '#94a3b8', per: 9, desc: 'Każde trafienie zwija o {v}% więcej linki.', descEn: 'Every hit reels in {v}% more line.' },
        midas: { id: 'midas', name: 'Złoty Dotyk', nameEn: 'Midas Touch', color: '#facc15', per: 6, desc: 'Złowione ryby są warte o {v}% więcej.', descEn: 'Caught fish are worth {v}% more.' },
        fortune: { id: 'fortune', name: 'Szczęście Łowcy', nameEn: "Angler's Fortune", color: '#38bdf8', per: 8, desc: 'Rzadkie ryby biorą częściej (+{v}% wagi).', descEn: 'Rare fish bite more often (+{v}% weight).' },
        mutagen: { id: 'mutagen', name: 'Mutagen', nameEn: 'Mutagen', color: '#e879f9', per: 6, desc: 'Zwiększa szansę na mutacje o {v}%.', descEn: 'Raises mutation chance by {v}%.' },
        scholar: { id: 'scholar', name: 'Mądrość Głębin', nameEn: 'Deep Wisdom', color: '#a78bfa', per: 10, desc: 'Każdy połów daje o {v}% więcej XP.', descEn: 'Every catch grants {v}% more XP.' }
      };

      function sanitizeRodEnchants(raw) {
        const out = {};
        if (!raw || typeof raw !== 'object') return out;
        for (const [rodId, list] of Object.entries(raw)) {
          if (!RODS[rodId] || !Array.isArray(list)) continue;
          const slots = ENCHANT_SLOTS[rodId] || 1;
          const seen = new Set();
          const clean = [];
          for (const e of list) {
            if (!e || !ENCHANTS[e.id] || seen.has(e.id)) continue;
            seen.add(e.id);
            clean.push({ id: e.id, lvl: Math.max(1, Math.min(ENCHANT_MAX_LVL, Math.floor(Number(e.lvl) || 1))) });
            if (clean.length >= slots) break;
          }
          if (clean.length) out[rodId] = clean;
        }
        return out;
      }

      const WEATHER_EVENTS = {
        clear: { id: 'clear', name: 'Pogodnie', nameEn: 'Clear', mult: 1.0, mutBoost: 0, waitMult: 1.0, tint: null, desc: 'Normalne warunki łowienia.', descEn: 'Standard fishing weather.' },
        starfall: { id: 'starfall', name: 'Deszcz Meteorów', nameEn: 'Starfall', mult: 1.45, mutBoost: 0.35, waitMult: 0.85, tint: 'rgba(129, 140, 248, 0.14)', desc: 'Fisch event: +45% wartości i więcej mutacji.', descEn: 'Fisch event: +45% value and more mutations.' },
        aurora: { id: 'aurora', name: 'Zorza Polarna', nameEn: 'Aurora Borealis', mult: 1.6, mutBoost: 0.45, waitMult: 0.8, tint: 'rgba(34, 211, 238, 0.15)', desc: 'Fisch event: neonowe i rzadkie okazy biorą częściej.', descEn: 'Fisch event: neon and rare catches bite more often.' },
        eclipse: { id: 'eclipse', name: 'Zaćmienie', nameEn: 'Eclipse', mult: 1.85, mutBoost: 0.6, waitMult: 0.78, tint: 'rgba(168, 85, 247, 0.22)', desc: 'Fisch event: mrok podbija szansę na Void i Radiant.', descEn: 'Fisch event: darkness boosts Void and Radiant odds.' },
        storm: { id: 'storm', name: 'Sztorm', nameEn: 'Storm Surge', mult: 1.35, mutBoost: 0.25, waitMult: 0.7, tint: 'rgba(15, 23, 42, 0.28)', desc: 'Fisch event: błyskawiczne brania i silny hol.', descEn: 'Fisch event: fast bites and heavy pulls.' },
        blood_moon: { id: 'blood_moon', name: 'Krwawy Księżyc', nameEn: 'Blood Moon', mult: 2.1, mutBoost: 0.75, waitMult: 0.75, tint: 'rgba(225, 29, 72, 0.18)', desc: 'Fisch event: ekstremalne mnożniki i rzadkie łupy.', descEn: 'Fisch event: extreme multipliers and rare loot.' },
        // totemOnly: nie losuje się sama i admin jej nie włączy – tylko Wrath Totem
        wrath: { id: 'wrath', name: 'Gniew Otchłani', nameEn: 'Abyssal Wrath', mult: 1.0, luck: 3, totemOnly: true, mutBoost: 0, waitMult: 1.0, tint: 'rgba(16, 120, 60, 0.24)', desc: 'Zielona otchłań: 3x szczęście i mutacja Wrath.', descEn: 'Green abyss: 3x luck and the Wrath mutation.' },
        shiny: { id: 'shiny', name: 'Lśniące Niebo', nameEn: 'Shiny Skies', mult: 1.0, luck: 2.5, totemOnly: true, mutBoost: 0, waitMult: 1.0, tint: 'rgba(253, 230, 138, 0.12)', desc: 'Gwiazdy i blask: 2.5x szczęście i mutacja Shiny.', descEn: 'Stars and sparkles: 2.5x luck and the Shiny mutation.' }
      };

      const CATCH_ITEMS = {
        boot: { id: 'boot', name: 'Stary But', nameEn: 'Old Boot', zone: 'both', value: 4, weight: 22, color: '#78716c', lore: 'Ktoś zgubił go dawno temu przy brzegu.', loreEn: 'Someone dropped it near the shore long ago.' },
        roach: { id: 'roach', name: 'Płoć', nameEn: 'Roach', zone: 'lake', value: 9, weight: 42, color: '#94a3b8', lore: 'Spokojna ryba jeziorna, dobra na start.', loreEn: 'Calm lake fish, good for beginners.' },
        bream: { id: 'bream', name: 'Leszcz', nameEn: 'Bream', zone: 'lake', value: 16, weight: 28, color: '#cbd5e1', lore: 'Lubiany przez miejscowych wędkarzy.', loreEn: 'Popular among local anglers.' },
        pikeperch: { id: 'pikeperch', name: 'Sandacz', nameEn: 'Pikeperch', zone: 'lake', value: 38, weight: 12, color: '#fbbf24', lore: 'Drapieżnik polujący bliżej środka jeziorka.', loreEn: 'Predator hunting toward the lake center.' },
        cod: { id: 'cod', name: 'Dorsz Bałtycki', nameEn: 'Cod', zone: 'sea', value: 36, weight: 28, color: '#7dd3fc', lore: 'Podstawa handlu przy pomoście morskim.', loreEn: 'Staple catch near the sea pier.' },
        salmon: { id: 'salmon', name: 'Łosoś', nameEn: 'Salmon', zone: 'sea', value: 74, weight: 26, color: '#fb7185', lore: 'Silna ryba płynąca z otwartych wód.', loreEn: 'Strong fish coming from open waters.' },
        tuna: { id: 'tuna', name: 'Tuńczyk Błękitnopłetwy', nameEn: 'Bluefin Tuna', zone: 'deep', value: 120, weight: 30, color: '#60a5fa', lore: 'Szybki wędrowiec z otwartego morza. Daleko od brzegu żeruje stadami.', loreEn: 'Fast roamer of the open sea. Far from shore it hunts in schools.' },
        marlin: { id: 'marlin', name: 'Marlin', nameEn: 'Marlin', zone: 'deep', value: 260, weight: 18, color: '#38bdf8', lore: 'Błękitny drapieżnik z mieczem zamiast pyska. Walczy do końca.', loreEn: 'Blue predator with a spear for a snout. Fights to the end.' },
        hammerhead: { id: 'hammerhead', name: 'Rekin Młot', nameEn: 'Hammerhead Shark', zone: 'deep', value: 520, weight: 9, color: '#94a3b8', lore: 'Pływa tam, gdzie dno znika w ciemności. Rzadko zbliża się do wysp.', loreEn: 'Swims where the seabed vanishes into darkness. Rarely nears the islands.' },
        oarfish: { id: 'oarfish', name: 'Wstęgornik Olbrzymi', nameEn: 'Giant Oarfish', zone: 'deep', value: 980, weight: 3, color: '#f0abfc', lore: 'Marynarze mówią, że widok wstęgornika zwiastuje sztorm. Albo wielkie szczęście.', loreEn: 'Sailors say sighting an oarfish foretells a storm. Or great luck.' },
        giant_squid: { id: 'giant_squid', name: 'Kałamarnica Olbrzymia', nameEn: 'Giant Squid', zone: 'deep', value: 1650, weight: 1.2, color: '#fb7185', lore: 'Legenda głębin. Nikt nie wie, ile ich naprawdę jest.', loreEn: 'A legend of the deep. Nobody knows how many there really are.' },
        ray: { id: 'ray', name: 'Płaszczka', nameEn: 'Ray', zone: 'sea', value: 145, weight: 16, color: '#c084fc', lore: 'Unikatowy okaz z głębszej strefy morza.', loreEn: 'Rare catch from deeper sea waters.' },
        mud_carp: { id: 'mud_carp', name: 'Karp Błotny', nameEn: 'Mud Carp', zone: 'swamp', value: 44, weight: 38, color: '#84cc16', lore: 'Przetrwa w najbardziej mętnej wodzie.', loreEn: 'Survives in the murkiest water.' },
        bog_eel: { id: 'bog_eel', name: 'Węgorz Torfowy', nameEn: 'Bog Eel', zone: 'swamp', value: 78, weight: 24, color: '#4ade80', lore: 'Śliski i szybki, ciężko go zaciąć.', loreEn: 'Slippery and fast, tricky to hook.' },
        moss_catfish: { id: 'moss_catfish', name: 'Sum Mszysty', nameEn: 'Moss Catfish', zone: 'swamp', value: 135, weight: 11, color: '#22c55e', lore: 'Legenda Szepczących Bagien zarośnięta mchem.', loreEn: 'Moss-covered legend of Whispering Swamp.' },
        will_o_fish: { id: 'will_o_fish', name: 'Błędny Ogienek', nameEn: 'Will-o-Fish', zone: 'swamp', value: 210, weight: 5, color: '#a3e635', lore: 'Świeci w nocy nad taflą torfowiska.', loreEn: 'Glows over the bog surface at night.' },
        quartz_perch: { id: 'quartz_perch', name: 'Okoń Kwarcowy', nameEn: 'Quartz Perch', zone: 'canyon', value: 98, weight: 34, color: '#38bdf8', lore: 'Łuski odbijają światło kryształów.', loreEn: 'Scales reflect crystal light.' },
        glass_trout: { id: 'glass_trout', name: 'Pstrąg Szklany', nameEn: 'Glass Trout', zone: 'canyon', value: 165, weight: 20, color: '#22d3ee', lore: 'Niemal przezroczysta ryba kopalnianych wód.', loreEn: 'Nearly transparent fish of mine pools.' },
        prism_sturgeon: { id: 'prism_sturgeon', name: 'Jesiotr Pryzmatyczny', nameEn: 'Prism Sturgeon', zone: 'canyon', value: 290, weight: 9, color: '#e879f9', lore: 'Duma Kolekcjonera z Kopalni Szklanych Głębin.', loreEn: 'Pride of the Glass Deeps Mine.' },
        abyss_leviathan: { id: 'abyss_leviathan', name: 'Lewiatan Otchłani', nameEn: 'Abyss Leviathan', zone: 'canyon', value: 480, weight: 3, color: '#f472b6', lore: 'Starożytny strażnik szklanego basenu.', loreEn: 'Ancient guardian of the glass pool.' },
        vanilla_perch: { id: 'vanilla_perch', name: 'Vanilla Okoń', nameEn: 'Vanilla Perch', zone: 'lake', value: 14, weight: 46, color: '#f8fafc', lore: 'Klasyczna ryba vanilla bez żadnych udziwnień.', loreEn: 'Classic vanilla fish with zero modifiers.' },
        vanilla_mackerel: { id: 'vanilla_mackerel', name: 'Vanilla Makrela', nameEn: 'Vanilla Mackerel', zone: 'sea', value: 48, weight: 36, color: '#e2e8f0', lore: 'Czysta morska makrela z ławicy vanilla.', loreEn: 'Clean sea mackerel from the vanilla shoal.' },
        vanilla_carp: { id: 'vanilla_carp', name: 'Vanilla Karp', nameEn: 'Vanilla Carp', zone: 'swamp', value: 52, weight: 40, color: '#cbd5e1', lore: 'Spokojny karp vanilla z torfowych zatoczek.', loreEn: 'Calm vanilla carp from peat backwaters.' },
        vanilla_minnow: { id: 'vanilla_minnow', name: 'Vanilla Pstrążek', nameEn: 'Vanilla Minnow', zone: 'canyon', value: 110, weight: 32, color: '#f1f5f9', lore: 'Przejrzysty okaz vanilla z chłodnych grot.', loreEn: 'Crisp vanilla catch from cool grottoes.' }
      };

      const MUTATIONS = {
        none: { id: 'none', name: 'Vanilla', nameEn: 'Vanilla', mult: 1.0, chance: 0.945, color: '#e2e8f0' },
        gold: { id: 'gold', name: 'Złota', nameEn: 'Golden', mult: 1.5, chance: 0.036, color: '#facc15' },
        neon: { id: 'neon', name: 'Neonowa', nameEn: 'Neon', mult: 2.1, chance: 0.013, color: '#22d3ee' },
        void: { id: 'void', name: 'Otchłanna', nameEn: 'Void', mult: 3.0, chance: 0.0045, color: '#c084fc' },
        radiant: { id: 'radiant', name: 'Radiant', nameEn: 'Radiant', mult: 4.5, chance: 0.0015, color: '#fb7185' },
        wrath: { id: 'wrath', name: 'Wrath', nameEn: 'Wrath', mult: 2.5, chance: 0.35, color: '#4ade80', eventOnly: 'wrath' },
        shiny: { id: 'shiny', name: 'Shiny', nameEn: 'Shiny', mult: 2.0, chance: 0.5, color: '#fde68a', eventOnly: 'shiny' }
      };

      // ---- Totemy (przywołują pogodę). Cena i czas – to samo w server.js (TOTEM_INFO) ----
      const TOTEMS = {
        wrath_totem: { id: 'wrath_totem', name: 'Wrath Totem', price: 30000, eventId: 'wrath', minutes: 5, color: '#4ade80', desc: 'Przywołuje Gniew Otchłani na 5 minut: 3x szczęście i mutacja Wrath (2.5x $). Działa dla całego serwera.', descEn: 'Summons Abyssal Wrath for 5 minutes: 3x luck and the Wrath mutation (2.5x $). Affects the whole server.' },
        shiny_totem: { id: 'shiny_totem', name: 'Shiny Totem', price: 15000, eventId: 'shiny', minutes: 5, color: '#fde68a', desc: 'Przywołuje Lśniące Niebo na 5 minut: 2.5x szczęście i 50% szans na mutację Shiny (2x $). Działa dla całego serwera.', descEn: 'Summons Shiny Skies for 5 minutes: 2.5x luck and a 50% chance of the Shiny mutation (2x $). Affects the whole server.' }
      };
      function eventBonusLabel(ev) { return ev.luck ? `${ev.luck}x luck` : `${ev.mult}x`; }


      // ---- Zlecenia NPC (Wyspa Run i Wyspa Zgasłej Latarni) ----
      // match: zone (lista stref) | item (id ryby) | mutated | value (min. wartość bazowa)
      const NPC_QUESTS = [
        { id: 'jonas_sea', npc: 'castaway_jonas', minLevel: 8, title: 'Kolacja dla Rozbitka', titleEn: 'Dinner for the Castaway', desc: 'Złów 5 okazów na morzu (pomost, wyspa lub łódź).', descEn: 'Catch 5 items at sea (pier, island or boat).', target: 5, match: { zone: ['sea', 'deep'] }, rewardCash: 450, rewardXp: 260, rewardBaits: { rune_shrimp: 5 } },
        { id: 'jonas_deep', npc: 'castaway_jonas', minLevel: 10, title: 'Prosto z Głębiny', titleEn: 'Straight from the Deep', desc: 'Złów 3 okazy na głębokiej wodzie. Przyda się łódź.', descEn: 'Catch 3 items in deep water. A boat will help.', target: 3, match: { zone: ['deep'] }, rewardCash: 900, rewardXp: 480, rewardEssence: 30 },
        { id: 'jonas_mut', npc: 'castaway_jonas', minLevel: 12, title: 'Dziwny Błysk', titleEn: 'A Strange Glimmer', desc: 'Złów 2 zmutowane ryby (Złota, Neonowa, Otchłanna lub Radiant).', descEn: 'Catch 2 mutated fish (Golden, Neon, Void or Radiant).', target: 2, match: { mutated: true }, rewardCash: 1500, rewardXp: 700, rewardBaits: { moon_jelly: 5 } },
        { id: 'selene_marlin', npc: 'cartographer_selene', minLevel: 14, title: 'Mapa Marlinów', titleEn: 'Chart of Marlins', desc: 'Złów 2 Marliny, żeby Selene mogła nanieść ich szlaki.', descEn: 'Catch 2 Marlins so Selene can chart their routes.', target: 2, match: { item: 'marlin' }, rewardCash: 1100, rewardXp: 560, rewardBaits: { rune_shrimp: 5 } },
        { id: 'selene_hammer', npc: 'cartographer_selene', minLevel: 18, title: 'Cień pod Falami', titleEn: 'Shadow Below the Waves', desc: 'Złów Rekina Młota. Pływa tam, gdzie dno znika w mroku.', descEn: 'Catch a Hammerhead Shark. It swims where the seabed vanishes.', target: 1, match: { item: 'hammerhead' }, rewardCash: 2000, rewardXp: 900, rewardEssence: 60 },
        { id: 'selene_oar', npc: 'cartographer_selene', minLevel: 22, title: 'Wstęga Sztormu', titleEn: 'Ribbon of the Storm', desc: 'Złów Wstęgornika Olbrzymiego. Marynarze mówią, że to zwiastun sztormu.', descEn: 'Catch a Giant Oarfish. Sailors say it foretells a storm.', target: 1, match: { item: 'oarfish' }, rewardCash: 4200, rewardXp: 1600, rewardEssence: 120, rewardBaits: { leviathan_oil: 3 } },
        { id: 'kora_sea', npc: 'pearl_diver_kora', minLevel: 6, title: 'Perły Wymagają Cierpliwości', titleEn: 'Pearls Take Patience', desc: 'Złów 6 okazów na morzu.', descEn: 'Catch 6 items at sea.', target: 6, match: { zone: ['sea', 'deep'] }, rewardCash: 520, rewardXp: 300, rewardBaits: { rune_shrimp: 5 } },
        { id: 'kora_tuna', npc: 'pearl_diver_kora', minLevel: 12, title: 'Srebrne Ławice', titleEn: 'Silver Shoals', desc: 'Złów 3 Tuńczyki Błękitnopłetwe.', descEn: 'Catch 3 Bluefin Tuna.', target: 3, match: { item: 'tuna' }, rewardCash: 1400, rewardXp: 620, rewardBaits: { moon_jelly: 5 } },
        { id: 'kora_rich', npc: 'pearl_diver_kora', minLevel: 16, title: 'Skarb Kory', titleEn: "Kora's Treasure", desc: 'Złów 2 ryby o wartości bazowej co najmniej 250.', descEn: 'Catch 2 fish with a base value of at least 250.', target: 2, match: { value: 250 }, rewardCash: 2600, rewardXp: 1000, rewardEssence: 50 }
      ];
      const NPC_QUEST_BY_ID = Object.fromEntries(NPC_QUESTS.map((q) => [q.id, q]));

      // npcQuests: { [questId]: { st: 1 (przyjęte) | 2 (ukończone), pr: postęp } }
      function sanitizeNpcQuests(raw) {
        const out = {};
        if (!raw || typeof raw !== 'object') return out;
        for (const [id, v] of Object.entries(raw)) {
          const q = NPC_QUEST_BY_ID[id];
          if (!q || !v || typeof v !== 'object') continue;
          const st = Number(v.st) === 2 ? 2 : (Number(v.st) === 1 ? 1 : 0);
          if (!st) continue;
          out[id] = { st, pr: st === 2 ? q.target : Math.max(0, Math.min(q.target, Math.floor(Number(v.pr) || 0))) };
        }
        return out;
      }

      // Minimalna moc wędki (RODS[].power), żeby w ogóle łowić na danym łowisku.
      // Słabsza wędka nie może tam zarzucić (dostaje komunikat, jaka wędka jest potrzebna).
      const WATER_MIN_POWER = { lake: 1, sea: 3, swamp: 4, canyon: 7, deep: 8 };
      const WATER_ZONE_KEY = { lake: 'zoneLake', sea: 'zoneSea', swamp: 'zoneSwamp', canyon: 'zoneCanyon', deep: 'zoneDeep' };
