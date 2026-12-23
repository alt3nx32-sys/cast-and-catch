      // Wstawiane przez build.js; serwer wpuszcza tylko tę samą wersję.
      const GAME_VERSION = '__GAME_VERSION__';
      const SAVE_KEY = 'cast_and_catch_2d_25d_v2';
      const LANGUAGE_DEFAULT_MIGRATION_KEY = 'cast_and_catch_default_english_v1';
      const ACCOUNTS_KEY = 'cast_and_catch_accounts_v1';
      const WS_URL_KEY = 'cast_and_catch_ws_url_v1';
      // Serwer gry (menu startowe łączy tylko z nim). Zmień tu, jeśli przeniesiesz serwer.
      const DEFAULT_WS_URL = 'wss://cast-and-catch.onrender.com';
      // Gra ZAWSZE łączy się z tym serwerem – bez trybu offline i bez własnych adresów.
      const SERVER_WS_URL = DEFAULT_WS_URL;
      try { localStorage.removeItem('cc_server_url'); } catch {} // stary adres z komendy /serwer
      const SERVER_HEALTH_URL = SERVER_WS_URL.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:') + '/health';

      const COLS = 135;
      const ROWS = 34;
      const TILE = 34;
      let VIEW_ZOOM = 2.55;
      const DAY_CYCLE_SECONDS = 160;
      const SPEED_UPGRADE_STEP = 18;

      // --- Tempo zdobywania poziomów (do strojenia) ---
      const XP_CURVE_BASE = 100;        // XP potrzebne na LV1 -> LV2
      const XP_CURVE_GROWTH = 1.22;     // o ile rośnie próg na każdy kolejny poziom (wcześniej 1.42)
      const XP_CURVE_LINEAR = 30;       // dodatek liniowy za poziom (wcześniej 45)
      const XP_CATCH_MULT = 2;          // mnożnik XP za każdą złowioną rybę
      const XP_NEW_SPECIES_BONUS = 40;  // jednorazowy bonus XP za pierwszy złowiony gatunek

      const MAX_CPS_LIMIT = 7;
      const CPS_WINDOW_MS = 1000;
      const ANTICHEAT_PENALTY_MS = 1400;

      const SKIN_COLORS = ['#38bdf8', '#f59e0b', '#34d399', '#f472b6', '#a78bfa', '#fb7185', '#22d3ee', '#facc15', '#f97316', '#e2e8f0', '#ef4444', '#84cc16', '#6366f1', '#475569'];
      const SKIN_HATS = ['none', 'cap', 'crown', 'bucket', 'straw', 'beanie', 'captain', 'pirate', 'wizard', 'cowboy', 'headphones', 'catears'];
      const SKIN_AURAS = ['none', 'glow', 'ring', 'sparkle', 'bubbles', 'hearts', 'fire', 'snow'];
      const SKIN_OUTFITS = ['jacket', 'vest', 'raincoat', 'hoodie', 'suit', 'stripes'];

      const LICENSES = {
        sea_pass: {
          id: 'sea_pass',
          name: 'Licencja Morska',
          nameEn: 'Sea License',
          price: 220,
          minLevel: 3,
          desc: 'Otwiera przejście na wschodni brzeg Morza i Pomost Morski.',
          descEn: 'Unlocks passage to the eastern Sea shore and Sea Pier.'
        },
        swamp_pass: {
          id: 'swamp_pass',
          name: 'Licencja Bagienna',
          nameEn: 'Swamp License',
          price: 540,
          minLevel: 7,
          desc: 'Otwiera zachodni szlak do Szepczących Bagien.',
          descEn: 'Unlocks the western trail to Whispering Swamp.'
        },
        canyon_pass: {
          id: 'canyon_pass',
          name: 'Licencja Głębinowa',
          nameEn: 'Deeps License',
          price: 1150,
          minLevel: 10,
          desc: 'Otwiera południowy szlak do Kopalni Szklanych Głębin.',
          descEn: 'Unlocks the southern trail to Glass Deeps Mine.'
        }
      };

      const AREA_ACCESS = {
        sea: {
          id: 'sea',
          name: 'Morze i Pomost',
          nameEn: 'Sea & Pier',
          minLevel: 3,
          requiredQuestIndex: 1,
          licenseId: 'sea_pass'
        },
        swamp: {
          id: 'swamp',
          name: 'Szepczące Bagna',
          nameEn: 'Whispering Swamp',
          minLevel: 7,
          requiredQuestIndex: 2,
          licenseId: 'swamp_pass'
        },
        canyon: {
          id: 'canyon',
          name: 'Kopalnia Szklanych Głębin',
          nameEn: 'Glass Deeps Mine',
          minLevel: 10,
          requiredQuestIndex: 3,
          licenseId: 'canyon_pass'
        }
      };

      // Wyspa Zgasłej Latarni: osobny obszar (NIE w AREA_ACCESS, bo ta lista służy do licencji).
      // Wymaga LV.1 oraz ukończenia zlecenia pobocznego od Kapitana Salwy (state.isleQuest === 2).
      const ISLET_ACCESS = {
        id: 'islet',
        name: 'Wyspa Zgasłej Latarni',
        nameEn: 'Dimlight Isle',
        minLevel: 1
      };

      const ISLE_QUEST = {
        id: 'isle_oil',
        title: 'Tran dla Zgasłej Latarni',
        titleEn: 'Oil for the Dim Lamp',
        desc: 'Złów 5 okazów na morzu lub z pomostu morskiego. Pustelnik Tobiasz zrobi z nich tran do lampy.',
        descEn: 'Catch 5 items at sea or from the sea pier. Hermit Tobias will render them into lamp oil.',
        target: 5,
        rewardCash: 150,
        rewardXp: 120
      };


