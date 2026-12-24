'use strict';

/*
 * Cast & Catch – serwer HTTP + WebSocket (bez zależności).
 *
 * Zmienne środowiskowe:
 *   PORT, HOST          – adres nasłuchu (domyślnie 0.0.0.0:8080)
 *   ADMIN_TOKEN         – token admina. BEZ niego panel admina jest wyłączony.
 *   TERMINAL_PASSWORD   – hasło komend terminala (~). BEZ niego komendy są wyłączone.
 *   UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN – trwały zapis kont w Upstash (np. darmowy Render)
 *   DATA_DIR            – katalog z kontami (np. dysk trwały na płatnym Renderze)
 *   ALLOWED_ORIGINS     – lista originów po przecinku (np. https://moja-gra.pl); puste = bez sprawdzania
 *   TRUST_PROXY=1       – bierz IP z nagłówka X-Forwarded-For (gdy stoisz za tunelem / proxy)
 *   MAX_CLIENTS         – limit jednoczesnych połączeń (domyślnie 200)
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { censor, isBadName } = require('./moderation');

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
let ADMIN_TOKEN = String(process.env.ADMIN_TOKEN || '');
const TERMINAL_PASSWORD = String(process.env.TERMINAL_PASSWORD || '6yLBN-A4YWJ-KKcWZ-oajiz');
const ALLOWED_ORIGINS = String(process.env.ALLOWED_ORIGINS || '')
  .split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const MAX_CLIENTS = Number(process.env.MAX_CLIENTS || 200);
const MAX_CONN_PER_IP = Number(process.env.MAX_CONN_PER_IP || 10);

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const REDIS_URL = String(process.env.UPSTASH_REDIS_REST_URL || '');
const REDIS_TOKEN = String(process.env.UPSTASH_REDIS_REST_TOKEN || '');
const REDIS_KEY = 'castandcatch:accounts';
const REMOTE = Boolean(REDIS_URL && REDIS_TOKEN);
const SAVE_DELAY_MS = REMOTE ? 60000 : 1500; // oszczędza darmowy limit bazy
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');
const HTML_CANDIDATES = [
  'index2.html',
  'index_4_fixed_admin_v4_5_2.html',
  'index_4_fixed_admin_v4.html',
  'index_4_fixed_admin_v3.html',
  'cast_and_catch_lvl_rods_xp_8.html'
];
const MUSIC_FILES = new Set([
  'home-island.mp3',
  'open-sea.mp3',
  'whispering-swamp.mp3',
  'glass-deeps.mp3',
  'rune-isle.mp3',
  'dimlight-isle.mp3'
]);

// ---- limity (do dostrojenia) ----
const MAX_FRAME_BYTES = 64 * 1024;
const MAX_BUFFER_BYTES = 128 * 1024;
const MAX_MSGS_PER_SEC = 120;
const CHAT_MIN_INTERVAL_MS = 700;
const PIN_MIN_LEN = 4;
const PIN_MAX_LEN = 16;
const AUTH_FAIL_LIMIT = 8;
const AUTH_FAIL_WINDOW_MS = 10 * 60 * 1000;
const HEARTBEAT_MS = 30 * 1000;
const IDLE_TIMEOUT_MS = 90 * 1000;

// Wiarygodność postępu (serwer nie widzi samej gry, więc tylko odcina absurdalne skoki).
const NEW_ACCOUNT_MAX_LEVEL = 60;
const NEW_ACCOUNT_MAX_EARNED = 1000000;
const GAIN_BASE_EARNED = 5000;        // $ „za darmo” na jedną synchronizację
const GAIN_PER_SEC_EARNED = 1500;     // + tyle $ na sekundę od ostatniego zapisu
const GAIN_BASE_LEVELS = 3;
const GAIN_SEC_PER_LEVEL = 20;        // + 1 lvl na tyle sekund
const MAX_ELAPSED_MS = 30 * 24 * 3600 * 1000;
// Krzywa XP – MUSI zgadzać się z xpForNextLevel() w src/js/game/05-state.js (stałe XP_CURVE_* w 01-config.js).
const XP_CURVE_BASE = 100;
const XP_CURVE_GROWTH = 1.22;
const XP_CURVE_LINEAR = 30;
const GAIN_BASE_XP = 2000;            // XP „za darmo” na jedną synchronizację (ponad regułę poziomów)
const GAIN_PER_SEC_XP = 400;          // + tyle XP na sekundę od ostatniego zapisu
const NEW_ACCOUNT_MAX_ESSENCE = 3000;
const NEW_ACCOUNT_MAX_ENCHANT_LVLS = 8;
const GAIN_BASE_ESSENCE = 2000;       // Esencja „za darmo” na jedną synchronizację (m.in. zwrot za usunięty enchant)
const GAIN_PER_SEC_ESSENCE = 100;
const GAIN_BASE_ENCHANT_LVLS = 3;
const GAIN_SEC_PER_ENCHANT_LVL = 30;

const COLS = 135;
const ROWS = 34;
const TILE = 34;

const KNOWN = {
  rods: new Set(['field', 'steel', 'titan', 'peat', 'bogfang', 'quartz', 'abyss', 'runic', 'stormcaller', 'leviathan']),
  tools: new Set(['swamp_lantern', 'herb_lure', 'quartz_gloves', 'deep_magnet']),
  licenses: new Set(['sea_pass', 'swamp_pass', 'canyon_pass']),
  baits: new Set(['worm', 'minnow_bait', 'glow_leech', 'void_krill', 'rune_shrimp', 'moon_jelly', 'leviathan_oil'])
};
// Zlecenia NPC (id -> cel). Musi się zgadzać z NPC_QUESTS w 03-game-data.js.
const NPC_QUEST_TARGETS = {
  jonas_sea: 5, jonas_deep: 3, jonas_mut: 2,
  selene_marlin: 2, selene_hammer: 1, selene_oar: 1,
  kora_sea: 6, kora_tuna: 3, kora_rich: 2
};
// Totemy – cena i czas muszą zgadzać się z TOTEMS w src/js/game/03-game-data.js.
const TOTEM_INFO = { 
  wrath_totem: { name: 'Wrath Totem', weather: 'Gniew Otchłani', price: 30000, eventId: 'wrath', ms: 5 * 60 * 1000 },
  shiny_totem: { name: 'Shiny Totem', weather: 'Lśniące Niebo', price: 15000, eventId: 'shiny', ms: 5 * 60 * 1000 }
};
const TOTEM_IDS = new Set(Object.keys(TOTEM_INFO));
const BOAT_SELL_RATE = 0.6; // musi się zgadzać z BOAT_SELL_RATE w src/js/game/03-game-data.js
const BOAT_INFO = {
  dinghy: { price: 800, minLevel: 10 },
  skiff: { price: 3000, minLevel: 14 },
  sloop: { price: 8500, minLevel: 20 },
  trawler: { price: 18000, minLevel: 28 }
};
const ENCHANT_IDS = new Set(['swiftbite', 'steady', 'grip', 'midas', 'fortune', 'mutagen', 'scholar']);
const ENCHANT_MAX_LVL = 3;
const ENCHANT_SLOTS = { field: 1, steel: 2, titan: 2, peat: 2, bogfang: 3, quartz: 3, abyss: 4, runic: 4, stormcaller: 4, leviathan: 5 };
const SKIN_COLORS = ['#38bdf8', '#f59e0b', '#34d399', '#f472b6', '#a78bfa', '#fb7185', '#22d3ee', '#facc15', '#f97316', '#e2e8f0', '#ef4444', '#84cc16', '#6366f1', '#475569'];
const SKIN_HATS = ['none', 'cap', 'crown', 'bucket', 'straw', 'beanie', 'captain', 'pirate', 'wizard', 'cowboy', 'headphones', 'catears'];
const SKIN_AURAS = ['none', 'glow', 'ring', 'sparkle', 'bubbles', 'hearts', 'fire', 'snow'];
const SKIN_OUTFITS = ['jacket', 'vest', 'raincoat', 'hoodie', 'suit', 'stripes'];
const KEY_RE = /^[\w:.\-|]{1,64}$/;

const SERVER_TITLES = [
  { id: 'novice', label: 'Nowicjusz', labelEn: 'Novice', minLevel: 1, minEarned: 0 },
  { id: 'angler', label: 'Wędkarz', labelEn: 'Angler', minLevel: 5, minEarned: 250 },
  { id: 'sea_wolf', label: 'Wilk Morski', labelEn: 'Sea Wolf', minLevel: 12, minEarned: 1200 },
  { id: 'bog_sage', label: 'Mędrzec Bagien', labelEn: 'Bog Sage', minLevel: 20, minEarned: 3500 },
  { id: 'abyss_lord', label: 'Władca Głębin', labelEn: 'Abyss Lord', minLevel: 30, minEarned: 8000 },
  { id: 'streak_100', label: 'Łowca Serii', labelEn: 'Streak Hunter', minLevel: 1, minEarned: 0, minStreak: 100 },
  { id: 'streak_500', label: 'Mistrz Haczyka', labelEn: 'Hook Master', minLevel: 1, minEarned: 0, minStreak: 500 },
  { id: 'streak_1000', label: 'Legenda Oceanu', labelEn: 'Ocean Legend', minLevel: 1, minEarned: 0, minStreak: 1000 },
  { id: 'og', label: 'OG', labelEn: 'OG', minLevel: 1, minEarned: 0, adminOnly: true },
  { id: 'admin', label: 'ADMIN', labelEn: 'ADMIN', minLevel: 1, minEarned: 0, adminOnly: true }
];
const TITLE_IDS = new Set(SERVER_TITLES.map((t) => t.id));

const DAY_CYCLE_SECONDS = 160;
const AUTO_EVENTS = ['starfall', 'aurora', 'eclipse', 'storm', 'blood_moon'];
const VALID_EVENTS = new Set(['clear', ...AUTO_EVENTS]);
let worldDayTime = 0.35;
let worldEvent = 'clear';
let prevDayTime = worldDayTime;
let eventExpiresAt = 0;

fs.mkdirSync(DATA_DIR, { recursive: true });

// Token ustawiony komendą /ustawtoken ma pierwszeństwo przed zmienną środowiskową i domyślnym.
const TOKEN_FILE = path.join(DATA_DIR, 'admin-token.txt');
try {
  const saved = fs.readFileSync(TOKEN_FILE, 'utf8').trim();
  if (saved) ADMIN_TOKEN = saved;
} catch {}

// ---------------------------------------------------------------- helpers

function isPlainObj(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function num(v, min, max, def) {
  const n = Number(v);
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, n));
}

function cleanName(raw) {
  if (typeof raw !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  const s = raw.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 16);
  return s;
}

function sha256(s) {
  return crypto.createHash('sha256').update(String(s)).digest();
}

function safeEqual(a, b) {
  return crypto.timingSafeEqual(sha256(a), sha256(b));
}

// ---------------------------------------------------------------- konta: wczytywanie / zapis

function readJsonFile(file) {
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!isPlainObj(parsed)) throw new Error('plik nie zawiera obiektu');
  return parsed;
}

function loadAccountsStore() {
  const store = Object.create(null); // bez prototypu: nazwa konta „__proto__” nie zaszkodzi
  for (const file of [ACCOUNTS_FILE, ACCOUNTS_FILE + '.bak']) {
    if (!fs.existsSync(file)) continue;
    try {
      const parsed = readJsonFile(file);
      for (const [k, v] of Object.entries(parsed)) {
        if (isPlainObj(v)) store[k] = v;
      }
      if (file !== ACCOUNTS_FILE) console.warn('[accounts] główny plik uszkodzony – wczytano kopię .bak');
      return store;
    } catch (err) {
      const dest = `${file}.corrupt-${Date.now()}`;
      try { fs.copyFileSync(file, dest); } catch {}
      console.error(`[accounts] nie można wczytać ${path.basename(file)} (${err.message}); kopia: ${path.basename(dest)}`);
    }
  }
  return store;
}

let saveTimer = null;
let saveDirty = false;

async function redis(command) {
  const res = await fetch(REDIS_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(15000)
  });
  const data = await res.json();
  if (!res.ok || data.error) throw new Error(data.error || `HTTP ${res.status}`);
  return data.result;
}

let remoteQueue = Promise.resolve();
function pushRemote() {
  const packed = zlib.gzipSync(JSON.stringify(accountsStore)).toString('base64');
  remoteQueue = remoteQueue
    .then(() => redis(['SET', REDIS_KEY, packed]))
    .catch((err) => {
      console.error('[accounts] zapis do Upstash nie powiódł się:', err.message);
      scheduleSave();
    });
  return remoteQueue;
}

// Baza ma pierwszeństwo przed plikiem. Gdy nie odpowiada, serwer NIE startuje,
// żeby pustym stanem nie nadpisać kont.
async function loadRemote() {
  if (!REMOTE) return;
  const packed = await redis(['GET', REDIS_KEY]);
  if (!packed) {
    if (Object.keys(accountsStore).length) await pushRemote();
    return;
  }
  const parsed = JSON.parse(zlib.gunzipSync(Buffer.from(packed, 'base64')).toString('utf8'));
  for (const k of Object.keys(accountsStore)) delete accountsStore[k];
  for (const [k, v] of Object.entries(parsed)) if (isPlainObj(v)) accountsStore[k] = v;
}

function flushSave() {
  if (!saveDirty) return;
  saveDirty = false;
  try {
    const tmp = ACCOUNTS_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(accountsStore, null, 2), 'utf8');
    if (fs.existsSync(ACCOUNTS_FILE)) {
      try { fs.copyFileSync(ACCOUNTS_FILE, ACCOUNTS_FILE + '.bak'); } catch {}
    }
    fs.renameSync(tmp, ACCOUNTS_FILE); // zapis atomowy
    if (REMOTE) pushRemote();
  } catch (err) {
    saveDirty = true;
    console.error('[accounts] zapis nie powiódł się:', err.message);
  }
}

function scheduleSave() {
  saveDirty = true;
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    flushSave();
  }, SAVE_DELAY_MS);
}

const accountsStore = loadAccountsStore();

function findAccountKey(name) {
  const lower = String(name || '').toLowerCase();
  if (!lower) return null;
  if (accountsStore[name]) return name;
  for (const k of Object.keys(accountsStore)) {
    if (k.toLowerCase() === lower) return k;
  }
  return null;
}

// Cel dla admina: nazwa konta LUB nick. Najpierw gracze online, potem zapisane konta.
function findTargetKey(name) {
  const lower = String(name || '').toLowerCase();
  const same = (v) => String(v || '').toLowerCase() === lower;
  const online = Array.from(clients.values()).filter((c) => c.authedAccount);
  const live = online.find((c) => same(c.authedAccount)) || online.find((c) => same(c.state.nick));
  if (live) return live.authedAccount;
  const keys = Object.keys(accountsStore);
  // konta bez PIN-u to m.in. „puste” wpisy po wcześniejszym nadawaniu na nick – na końcu
  const real = keys.filter((k) => accountsStore[k].pin || accountsStore[k].pinHash);
  return real.find(same) || real.find((k) => same(accountsStore[k].profile && accountsStore[k].profile.nick)) || findAccountKey(name);
}

// ---------------------------------------------------------------- PIN-y (scrypt) i limity prób

function hashPin(pin, salt) {
  return crypto.scryptSync(pin, salt, 32).toString('hex');
}

function setPin(entry, pin) {
  entry.pinSalt = crypto.randomBytes(16).toString('hex');
  entry.pinHash = hashPin(pin, entry.pinSalt);
  delete entry.pin; // usuń stary PIN jawnym tekstem
}

// true/false = poprawny/niepoprawny, null = konto nie ma jeszcze PIN-u
function checkPin(entry, pin) {
  if (entry.pinHash && entry.pinSalt) {
    const a = Buffer.from(hashPin(pin, entry.pinSalt), 'hex');
    const b = Buffer.from(String(entry.pinHash), 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  if (entry.pin) return safeEqual(entry.pin, pin);
  return null;
}

const failures = new Map(); // klucz -> { count, resetAt }

function isLimited(key) {
  const f = failures.get(key);
  if (!f) return false;
  if (Date.now() > f.resetAt) {
    failures.delete(key);
    return false;
  }
  return f.count >= AUTH_FAIL_LIMIT;
}

function noteFailure(...keys) {
  const now = Date.now();
  for (const key of keys) {
    const f = failures.get(key);
    if (!f || now > f.resetAt) failures.set(key, { count: 1, resetAt: now + AUTH_FAIL_WINDOW_MS });
    else f.count += 1;
  }
}

setInterval(() => {
  const now = Date.now();
  for (const [k, f] of failures) if (now > f.resetAt) failures.delete(k);
}, 60 * 1000).unref();

// ---------------------------------------------------------------- profil gracza

function pickCounts(obj, allowed, maxValue, maxKeys = 300) {
  const out = {};
  if (!isPlainObj(obj)) return out;
  let n = 0;
  for (const [k, v] of Object.entries(obj)) {
    if (allowed ? !allowed.has(k) : !KEY_RE.test(k)) continue;
    const c = Math.floor(Number(v));
    if (!Number.isFinite(c) || c <= 0) continue;
    out[k] = Math.min(c, maxValue);
    if (++n >= maxKeys) break;
  }
  return out;
}

function pickNpcQuests(raw) {
  const out = {};
  if (!isPlainObj(raw)) return out;
  for (const [id, v] of Object.entries(raw)) {
    const target = NPC_QUEST_TARGETS[id];
    if (!target || !isPlainObj(v)) continue;
    const st = Number(v.st) === 2 ? 2 : (Number(v.st) === 1 ? 1 : 0);
    if (!st) continue;
    out[id] = { st, pr: st === 2 ? target : Math.max(0, Math.min(target, Math.floor(Number(v.pr) || 0))) };
  }
  return out;
}

function pickRodEnchants(raw, ownedRods) {
  const out = {};
  if (!isPlainObj(raw)) return out;
  for (const rodId of ownedRods) {
    const list = raw[rodId];
    if (!KNOWN.rods.has(rodId) || !Array.isArray(list)) continue;
    const seen = new Set();
    const clean = [];
    for (const e of list) {
      if (!isPlainObj(e) || !ENCHANT_IDS.has(e.id) || seen.has(e.id)) continue;
      seen.add(e.id);
      clean.push({ id: e.id, lvl: Math.max(1, Math.min(ENCHANT_MAX_LVL, Math.floor(Number(e.lvl) || 1))) });
      if (clean.length >= (ENCHANT_SLOTS[rodId] || 1)) break;
    }
    if (clean.length) out[rodId] = clean;
  }
  return out;
}

function enchantTotal(map) {
  let n = 0;
  if (isPlainObj(map)) for (const list of Object.values(map)) for (const e of list) n += e.lvl;
  return n;
}

function pickBoat(raw, owned) {
  if (!isPlainObj(raw) || !BOAT_INFO[raw.id] || !owned.includes(raw.id)) return null;
  return {
    id: raw.id,
    x: num(raw.x, -38 * TILE, (COLS - 1) * TILE, 39.4 * TILE),
    y: num(raw.y, -32 * TILE, (ROWS + 32) * TILE, 16.9 * TILE),
    heading: num(raw.heading, -10, 10, 0),
    aboard: Boolean(raw.aboard)
  };
}

function pickIds(arr, allowed, fallback) {
  const list = Array.isArray(arr) ? arr.filter((id) => typeof id === 'string' && allowed.has(id)) : [];
  const uniq = Array.from(new Set(list));
  return uniq.length ? uniq : fallback;
}

// Biała lista pól: nic spoza niej nie trafia do pliku kont ani do innych graczy.
function sanitizeProfile(raw, fallbackName, opts = {}) {
  const b = isPlainObj(raw) ? raw : {};
  const accName = cleanName(fallbackName) || cleanName(b.accountName) || 'alt3n';
  const nick = cleanName(b.nick) || accName;
  const level = Math.floor(num(b.level, 1, 999, 1));
  const cash = num(b.cash, 0, 1e12, 0);
  const totalEarned = Math.max(cash, num(b.totalEarned, 0, 1e12, 0));

  const unlocked = new Set(['novice']);
  for (const t of SERVER_TITLES) {
    if (!t.adminOnly && (!t.minStreak || Number(b.bestStreak) >= t.minStreak) && (level >= t.minLevel && totalEarned >= t.minEarned)) unlocked.add(t.id);
  }
  for (const gt of Array.isArray(opts.granted) ? opts.granted : []) {
    if (TITLE_IDS.has(gt)) unlocked.add(gt);
  }
  if (opts.isAdmin) {
    unlocked.add('og');
    unlocked.add('admin');
  }

  // Łódź można mieć tylko, jeśli stać było na nią zarobkami i poziomem (serwer nie widzi zakupu, więc sprawdza wiarygodność).
  const ownedBoats = Array.from(new Set(Array.isArray(b.ownedBoats) ? b.ownedBoats : []))
    .filter((id) => typeof id === 'string' && BOAT_INFO[id] && BOAT_INFO[id].price <= totalEarned && BOAT_INFO[id].minLevel <= level);
  const rodId = KNOWN.rods.has(b.rodId) ? b.rodId : 'field';
  const ownedRods = pickIds(b.ownedRods, KNOWN.rods, ['field']);
  if (!ownedRods.includes(rodId)) ownedRods.push(rodId);

  const baits = isPlainObj(b.baits) ? pickCounts(b.baits, KNOWN.baits, 99999) : { worm: 5 };

  const granted = {};
  if (isPlainObj(b.grantedTitles)) {
    for (const k of Object.keys(b.grantedTitles).slice(0, 20)) if (TITLE_IDS.has(k)) granted[k] = true;
  }

  return {
    lang: b.lang === 'en' ? 'en' : 'pl',
    accountName: accName,
    nick,
    level,
    xp: num(b.xp, 0, 1e12, 0),
    cash,
    totalEarned,
    rodId,
    ownedRods,
    ownedBoats,
    boat: pickBoat(b.boat, ownedBoats),
    essence: Math.floor(num(b.essence, 0, 1e9, 0)),
    rodEnchants: pickRodEnchants(b.rodEnchants, ownedRods),
    ownedTools: pickIds(b.ownedTools, KNOWN.tools, []),
    ownedLicenses: pickIds(b.ownedLicenses, KNOWN.licenses, []),
    baits,
    totems: pickCounts(b.totems, TOTEM_IDS, 99),
    activeBait: KNOWN.baits.has(b.activeBait) ? b.activeBait : 'worm',
    activeEvent: worldEvent,
    pos: {
      x: num(b.pos && b.pos.x, -38 * TILE, (COLS - 1) * TILE, 9.2 * TILE),
      y: num(b.pos && b.pos.y, -32 * TILE, (ROWS + 32) * TILE, 16.5 * TILE)
    },
    levels: {
      cargo: Math.floor(num(b.levels && b.levels.cargo, 1, 999, 1)),
      speed: Math.floor(num(b.levels && b.levels.speed, 1, 999, 1))
    },
    cargo: pickCounts(b.cargo, null, 1e6),
    cargoKg: Object.fromEntries(Object.entries(isPlainObj(b.cargoKg) ? b.cargoKg : {}).filter(([k, v]) => KEY_RE.test(k) && Array.isArray(v)).slice(0, 300).map(([k, v]) => [k, v.slice(0, 500).map((n) => num(n, 0.01, 2000, 1))])),
    bestiary: pickCounts(b.bestiary, null, 1e9, 100),
    catchStreak: Math.floor(num(b.catchStreak, 0, 1e9, 0)),
    bestStreak: Math.floor(num(b.bestStreak, 0, 1e9, 0)),
    questIndex: Math.floor(num(b.questIndex, 0, 1000, 0)),
    questProgress: Math.floor(num(b.questProgress, 0, 1e9, 0)),
    isleQuest: Math.floor(num(b.isleQuest, 0, 2, 0)),
    isleQuestProgress: Math.floor(num(b.isleQuestProgress, 0, 5, 0)),
    npcQuests: pickNpcQuests(b.npcQuests),
    skin: {
      color: SKIN_COLORS.includes(b.skin && b.skin.color) ? b.skin.color : SKIN_COLORS[0],
      hat: SKIN_HATS.includes(b.skin && b.skin.hat) ? b.skin.hat : 'cap',
      aura: SKIN_AURAS.includes(b.skin && b.skin.aura) ? b.skin.aura : 'none',
      outfit: SKIN_OUTFITS.includes(b.skin && b.skin.outfit) ? b.skin.outfit : 'jacket',
      body: b.skin && b.skin.body === 'female' ? 'female' : 'male'
    },
    grantedTitles: granted,
    selectedSlot: Math.floor(num(b.selectedSlot, 0, 50, 0)),
    tilt25d: Boolean(b.tilt25d),
    keepPlayerCenter: b.keepPlayerCenter !== false,
    dayTime: num(b.dayTime, 0, 1, 0.35),
    soundOn: b.soundOn !== false,
    unlockedTitles: Array.from(unlocked),
    activeTitle: unlocked.has(b.activeTitle) ? b.activeTitle : 'novice'
  };
}

function xpForNextLevel(lvl) {
  const l = Math.max(1, Number(lvl) || 1);
  return Math.round(XP_CURVE_BASE * Math.pow(XP_CURVE_GROWTH, l - 1) + (l - 1) * XP_CURVE_LINEAR);
}

// Całkowite XP „od zera” dla pary (poziom, xp w poziomie). Dzięki temu zmiana krzywej XP
// (klient przelicza stare XP na wyższe poziomy) nie wygląda na oszustwo.
function totalXp(level, xp) {
  let sum = Math.max(0, Number(xp) || 0);
  const lv = Math.min(1000, Math.max(1, Math.floor(Number(level) || 1)));
  for (let l = 1; l < lv; l++) sum += xpForNextLevel(l);
  return sum;
}

function splitTotalXp(total) {
  let rest = Math.max(0, Math.floor(total));
  let level = 1;
  while (level < 999 && rest >= xpForNextLevel(level)) {
    rest -= xpForNextLevel(level);
    level += 1;
  }
  return { level, xp: rest };
}

// Odcina nierealne skoki postępu względem tego, co serwer ma zapisane.
function clampProgress(prev, next, elapsedMs) {
  const out = { ...next };
  if (!prev) {
    out.level = Math.min(out.level, NEW_ACCOUNT_MAX_LEVEL);
    out.totalEarned = Math.min(out.totalEarned, NEW_ACCOUNT_MAX_EARNED);
    out.cash = Math.min(out.cash, out.totalEarned);
    out.essence = Math.min(out.essence, NEW_ACCOUNT_MAX_ESSENCE);
    if (enchantTotal(out.rodEnchants) > NEW_ACCOUNT_MAX_ENCHANT_LVLS) out.rodEnchants = {};
    out.totems = {};
    return out;
  }
  const sec = Math.min(Math.max(elapsedMs, 0), MAX_ELAPSED_MS) / 1000;
  const maxEarned = prev.totalEarned + GAIN_BASE_EARNED + sec * GAIN_PER_SEC_EARNED;
  out.totalEarned = Math.min(out.totalEarned, Math.floor(maxEarned));
  const gained = Math.max(0, out.totalEarned - prev.totalEarned);
  // Sprzedaż łodzi u Szkutnika zwraca gotówkę bez przyrostu „zarobków” – nie wolno tego przyciąć.
  let boatRefund = 0;
  if (Array.isArray(prev.ownedBoats) && Array.isArray(out.ownedBoats)) {
    for (const id of prev.ownedBoats) {
      if (BOAT_INFO[id] && !out.ownedBoats.includes(id)) boatRefund += Math.floor(BOAT_INFO[id].price * BOAT_SELL_RATE);
    }
  }
  out.cash = Math.min(out.cash, prev.cash + gained + boatRefund);
  out.totems = prev.totems || {}; // zmienia je tylko buy_totem / use_totem
  out.essence = Math.min(out.essence, Math.floor((prev.essence || 0) + GAIN_BASE_ESSENCE + sec * GAIN_PER_SEC_ESSENCE));
  const maxEnchLvls = enchantTotal(prev.rodEnchants) + GAIN_BASE_ENCHANT_LVLS + Math.floor(sec / GAIN_SEC_PER_ENCHANT_LVL);
  if (enchantTotal(out.rodEnchants) > maxEnchLvls) out.rodEnchants = prev.rodEnchants || {};
  // Limit postępu liczony w XP. Dopuszczamy: (a) dawną regułę „+3 poziomy i +1 na 20 s”,
  // (b) dotychczasowe XP + niewielki przyrost. Po przekroczeniu limitu postęp jest TYLKO obcinany
  // do limitu – wcześniej XP było zerowane (utrata np. 19 tys. XP po zmianie krzywej).
  const maxLevel = Math.min(999, prev.level + GAIN_BASE_LEVELS + Math.floor(sec / GAIN_SEC_PER_LEVEL));
  const levelRuleTotal = totalXp(maxLevel + 1, 0) - 1;
  const prevTotal = totalXp(prev.level, prev.xp);
  const maxTotal = Math.max(levelRuleTotal, Math.floor(prevTotal + GAIN_BASE_XP + sec * GAIN_PER_SEC_XP));
  if (totalXp(out.level, out.xp) > maxTotal) {
    const cut = splitTotalXp(maxTotal);
    out.level = cut.level;
    out.xp = cut.xp;
  }
  return out;
}

// Wygrywa profil „dalej zaawansowany”; wejście od klienta jest przycięte. Gotówka NIE jest
// już brana jako max(stare, nowe), bo to pozwalało cofać wydatki przez ponowne logowanie.
function mergeProfile(prev, incoming, updatedAt) {
  const clamped = clampProgress(prev, incoming, Date.now() - (Number(updatedAt) || 0));
  if (!prev) return clamped;
  const ahead = clamped.totalEarned > prev.totalEarned ||
    (clamped.totalEarned === prev.totalEarned && clamped.level >= prev.level);
  return ahead ? clamped : prev;
}

function profileOpts(entry, isAdmin) {
  return { granted: entry && entry.grantedTitles, isAdmin: Boolean(isAdmin) };
}

// ---------------------------------------------------------------- HTTP

function resolveHtmlFile() {
  for (const cand of HTML_CANDIDATES) {
    const p = path.join(__dirname, cand);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

const clients = new Map();

// Wersja gry, którą serwer aktualnie udostępnia (wstawia ją build.js).
function currentGameVersion() {
  const file = resolveHtmlFile();
  const m = file && fs.readFileSync(file, 'utf8').match(/const GAME_VERSION = '([0-9a-f]{12})'/);
  return m ? m[1] : null;
}
const GAME_VERSION = currentGameVersion(); // czytana przy starcie serwera

function versionAllowed(client, msg) {
  if (!GAME_VERSION) return true;
  if (msg.type === 'account_auth' || msg.type === 'state') client.versionOk = msg.version === GAME_VERSION;
  if (client.versionOk) return true;
  if (!client.toldOutdated && (msg.type === 'account_auth' || msg.type === 'state')) {
    client.toldOutdated = true;
    sendJson(client, { type: 'chat', nick: 'SERWER', text: 'Masz starą wersję gry. Odśwież stronę (Ctrl+F5).' });
    sendJson(client, { type: 'account_error', reason: 'old_version' });
  }
  return false;
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end();
    return;
  }
  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ ok: true, players: clients.size, dayTime: worldDayTime, event: worldEvent }));
    return;
  }

  // Public, read-only soundtrack files. Whitelist exact names to prevent path traversal.
  const musicPrefix = '/assets/music/';
  if (urlPath.startsWith(musicPrefix)) {
    let filename = '';
    try { filename = decodeURIComponent(urlPath.slice(musicPrefix.length)); } catch (_) {}
    if (!MUSIC_FILES.has(filename)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('Music file not found.');
      return;
    }
    const musicPath = path.join(__dirname, 'assets', 'music', filename);
    if (!fs.existsSync(musicPath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('Music file not found.');
      return;
    }
    const stat = fs.statSync(musicPath);
    const range = req.headers.range;
    let start = 0;
    let end = stat.size - 1;
    let statusCode = 200;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || (!match[1] && !match[2])) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}`, 'Cache-Control': 'no-store' });
        res.end();
        return;
      }
      if (!match[1]) {
        const suffixLength = Number(match[2]);
        start = Math.max(0, stat.size - suffixLength);
      } else {
        start = Number(match[1]);
        if (match[2]) end = Math.min(end, Number(match[2]));
      }
      if (start >= stat.size || end < start) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}`, 'Cache-Control': 'no-store' });
        res.end();
        return;
      }
      statusCode = 206;
    }
    const headers = {
      'Content-Type': 'audio/mpeg',
      'Content-Length': end - start + 1,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Accept-Ranges': 'bytes'
    };
    if (statusCode === 206) headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
    res.writeHead(statusCode, headers);
    if (req.method === 'HEAD') { res.end(); return; }
    const stream = fs.createReadStream(musicPath, { start, end });
    stream.on('error', () => res.destroy());
    stream.pipe(res);
    return;
  }

  const htmlPath = resolveHtmlFile();
  if (!htmlPath) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Client HTML not found.');
    return;
  }
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer'
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  const stream = fs.createReadStream(htmlPath);
  stream.on('error', () => res.destroy());
  stream.pipe(res);
});

// ---------------------------------------------------------------- WebSocket (ramki)

function computeAcceptKey(secKey) {
  return crypto
    .createHash('sha1')
    .update(String(secKey) + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');
}

function encodeFrame(text, opcode = 0x1) {
  const payload = Buffer.from(String(text), 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  header[0] = 0x80 | opcode;
  return Buffer.concat([header, payload]);
}

function sendJson(client, obj) {
  if (!client || client.closed || client.socket.destroyed) return;
  try { client.socket.write(encodeFrame(JSON.stringify(obj))); } catch {}
}

function broadcastJson(obj, excludeId = null) {
  const frame = encodeFrame(JSON.stringify(obj));
  for (const [id, c] of clients.entries()) {
    if (excludeId && id === excludeId) continue;
    if (c.closed || c.socket.destroyed) continue;
    try { c.socket.write(frame); } catch {}
  }
}

function closeClient(client, code = 1000) {
  if (client.closed) return;
  client.closed = true;
  try {
    const f = Buffer.alloc(4);
    f[0] = 0x88;
    f[1] = 2;
    f.writeUInt16BE(code, 2);
    client.socket.write(f);
    client.socket.end();
  } catch {}
  setTimeout(() => { try { client.socket.destroy(); } catch {} }, 1000).unref();
}

function serializePlayersList() {
  const list = [];
  for (const [id, c] of clients.entries()) {
    const s = c.state || {};
    const tMeta = SERVER_TITLES.find((x) => x.id === s.activeTitle) || SERVER_TITLES[0];
    list.push({
      id,
      nick: s.nick || 'Gracz',
      accountName: s.accountName || s.nick || 'Gracz',
      x: Number(s.x) || 9.2 * TILE,
      y: Number(s.y) || 16.5 * TILE,
      facingAngle: Number(s.facingAngle) || 0,
      rodAngle: Number(s.rodAngle) || 0,
      rodId: s.rodId || 'field',
      level: Number(s.level) || 1,
      totalEarned: Number(s.totalEarned) || 0,
      zone: s.zone || 'OSADA',
      skin: s.skin || { color: SKIN_COLORS[0], hat: 'cap', aura: 'none', outfit: 'jacket' },
      activeTitle: s.activeTitle || 'novice',
      streak: Number(s.streak) || 0,
      titleLabel: tMeta.label,
      titleLabelEn: tMeta.labelEn,
      boat: s.boat || null,
      fishing: s.fishing || null,
      heldFish: s.heldFish || null
    });
  }
  return list;
}

function nickReserved(nick, client) {
  const lower = nick.toLowerCase();
  if (findAccountKey(nick)) return true;
  for (const c of clients.values()) {
    if (c !== client && c.authedAccount && c.authedAccount.toLowerCase() === lower) return true;
  }
  return false;
}

function cleanHeldFish(f) {
  if (!isPlainObj(f) || !/^[a-z0-9_]{1,32}$/.test(f.id) || !/^#[0-9a-fA-F]{3,8}$/.test(f.color)) return null;
  return { id: f.id, color: f.color, kg: num(f.kg, 0, 2000, 1) };
}

function cleanFishing(f) {
  if (!isPlainObj(f)) return null;
  return {
    phase: String(f.phase || '').slice(0, 12),
    bobberX: num(f.bobberX, -38 * TILE, COLS * TILE, 0),
    bobberY: num(f.bobberY, -32 * TILE, (ROWS + 32) * TILE, 0),
    zone: String(f.zone || '').slice(0, 12)
  };
}

// ---------------------------------------------------------------- obsługa wiadomości

function handleAccountAuth(client, msg) {
  const requested = cleanName(msg.accountName);
  if (!requested) {
    sendJson(client, { type: 'account_error', reason: 'invalid_name' });
    return;
  }
  const pin = String(msg.pin || '').trim().slice(0, PIN_MAX_LEN);
  const key = findAccountKey(requested) || requested;
  const ipKey = 'ip:' + client.ip;
  const accKey = 'acc:' + key.toLowerCase();

  if (isLimited(ipKey) || isLimited(accKey)) {
    sendJson(client, { type: 'account_error', reason: 'rate_limited' });
    return;
  }

  let entry = accountsStore[key];
  if (entry) {
    const ok = checkPin(entry, pin);
    if (ok === null) {
      // konto bez PIN-u (stare / utworzone przez admina): pierwszy, kto ustawi PIN, je przejmuje
      if (pin.length < PIN_MIN_LEN) {
        sendJson(client, { type: 'account_error', reason: 'pin_required' });
        return;
      }
      setPin(entry, pin);
    } else if (!ok) {
      noteFailure(ipKey, accKey);
      sendJson(client, { type: 'account_error', reason: 'invalid_pin' });
      return;
    } else if (entry.pin) {
      setPin(entry, pin); // migracja starego PIN-u jawnym tekstem do hasha
    }
  } else {
    if (pin.length < PIN_MIN_LEN) {
      sendJson(client, { type: 'account_error', reason: 'pin_required' });
      return;
    }
    if (isBadName(requested)) {
      sendJson(client, { type: 'account_error', reason: 'invalid_name' });
      return;
    }
    entry = { grantedTitles: [], profile: null, updatedAt: Date.now() };
    setPin(entry, pin);
  }

  if (client.authedAccount !== key) client.isAdmin = false; // zmiana konta = nowe logowanie admina
  const opts = profileOpts(entry, client.isAdmin);
  const prev = entry.profile ? sanitizeProfile(entry.profile, key, opts) : null;
  const incoming = sanitizeProfile(msg.profile, key, opts);
  const merged = sanitizeProfile(mergeProfile(prev, incoming, entry.updatedAt), key, opts);

  // Przy logowaniu liczy się tytuł zapisany na serwerze, nie stary z przeglądarki
  if (prev) merged.activeTitle = prev.activeTitle;

  entry.profile = merged;
  entry.grantedTitles = Array.isArray(entry.grantedTitles) ? entry.grantedTitles : [];
  entry.updatedAt = Date.now();
  accountsStore[key] = entry;
  scheduleSave();

  client.accountName = key;
  client.authedAccount = key;
  client.state = {
    ...client.state,
    nick: merged.nick,
    accountName: key,
    level: merged.level,
    totalEarned: merged.totalEarned,
    rodId: merged.rodId,
    skin: merged.skin,
    activeTitle: merged.activeTitle
  };

  sendJson(client, {
    type: 'account_loaded',
    adminPanel: canUseAdminPanel(key),
    isAdmin: client.isAdmin,
    profile: merged,
    titles: SERVER_TITLES,
    dayTime: worldDayTime,
    event: worldEvent
  });
  broadcastJson({ type: 'players_list', players: serializePlayersList(), dayTime: worldDayTime });
}

function handleAccountSync(client, msg) {
  const key = client.authedAccount;
  if (!key || !msg.profile) return; // tylko zalogowany, tylko własne konto
  const entry = accountsStore[key];
  if (!entry) return;
  const opts = profileOpts(entry, client.isAdmin);
  const prev = entry.profile ? sanitizeProfile(entry.profile, key, opts) : null;
  const incoming = sanitizeProfile(msg.profile, key, opts);
  const merged = sanitizeProfile(mergeProfile(prev, incoming, entry.updatedAt), key, opts);
  entry.profile = merged;
  entry.updatedAt = Date.now();
  scheduleSave();
  client.state.level = merged.level;
  client.state.totalEarned = merged.totalEarned;
}

function handleState(client, msg) {
  const prev = client.state || {};
  const key = client.authedAccount;
  const stored = key && accountsStore[key] && accountsStore[key].profile;

  let nick;
  let accountName;
  if (stored) {
    nick = stored.nick || key;
    accountName = key;
  } else {
    nick = cleanName(msg.nick) || prev.nick || 'alt3n';
    if (nickReserved(nick, client)) nick = ('Gosc-' + client.id.slice(0, 4)).slice(0, 16);
    accountName = nick;
  }

  client.state = {
    ...prev,
    nick,
    accountName,
    x: num(msg.x, -38 * TILE, COLS * TILE, prev.x),
    y: num(msg.y, -32 * TILE, (ROWS + 32) * TILE, prev.y),
    facingAngle: num(msg.facingAngle, -100, 100, 0),
    rodAngle: num(msg.rodAngle, -100, 100, 0),
    rodId: KNOWN.rods.has(msg.rodId) ? msg.rodId : (prev.rodId || 'field'),
    level: stored ? stored.level : Math.floor(num(msg.level, 1, NEW_ACCOUNT_MAX_LEVEL, 1)),
    totalEarned: stored ? stored.totalEarned : Math.floor(num(msg.totalEarned, 0, NEW_ACCOUNT_MAX_EARNED, 0)),
    zone: typeof msg.zone === 'string' ? msg.zone.slice(0, 32) : (prev.zone || 'OSADA'),
    skin: {
      color: SKIN_COLORS.includes(msg.skin && msg.skin.color) ? msg.skin.color : SKIN_COLORS[0],
      hat: SKIN_HATS.includes(msg.skin && msg.skin.hat) ? msg.skin.hat : 'cap',
      aura: SKIN_AURAS.includes(msg.skin && msg.skin.aura) ? msg.skin.aura : 'none',
      outfit: SKIN_OUTFITS.includes(msg.skin && msg.skin.outfit) ? msg.skin.outfit : 'jacket',
      body: msg.skin && msg.skin.body === 'female' ? 'female' : 'male'
    },
    activeTitle: stored ? stored.activeTitle : 'novice',
    streak: Math.floor(num(msg.streak, 0, 1e9, 0)),
    boat: isPlainObj(msg.boat) && BOAT_INFO[msg.boat.id] ? { id: msg.boat.id, heading: num(msg.boat.heading, -10, 10, 0) } : null,
    fishing: cleanFishing(msg.fishing),
    heldFish: cleanHeldFish(msg.heldFish)
  };
  broadcastJson({
    type: 'player_update',
    player: serializePlayersList().find((p) => p.id === client.id)
  }, client.id);
}

// Kto widzi przycisk panelu i może podać token: Halt3n oraz konta dodane komendą w terminalu.
function canUseAdminPanel(key) {
  if (!key || !accountsStore[key]) return false;
  return key.toLowerCase() === 'halt3n' || accountsStore[key].adminPanel === true;
}

function handleTerminal(client, msg) {
  const reply = (ok, text) => sendJson(client, { type: 'terminal_result', ok, text });
  if (!client.authedAccount) return reply(false, 'Najpierw zaloguj się na konto (PIN min. 4 znaki).');

  const parts = String(msg.line || '').trim().slice(0, 100).split(/\s+/);
  const cmd = parts.shift().toLowerCase();
  const known = ['/dodajadmin', '/usunadmin', '/ustawtoken', '/wycisz', '/odcisz', '/usunkonto'];
  if (!known.includes(cmd)) return reply(false, 'Nieznana komenda. Wpisz /pomoc');
  if (!TERMINAL_PASSWORD) return reply(false, 'Terminal wyłączony: ustaw TERMINAL_PASSWORD na serwerze.');

  const ipKey = 'term:' + client.ip;
  if (isLimited(ipKey)) return reply(false, 'Zbyt wiele prób. Odczekaj 10 minut.');
  const password = parts.shift() || '';
  if (!safeEqual(password, TERMINAL_PASSWORD)) {
    noteFailure(ipKey);
    return reply(false, 'Złe hasło.');
  }

  if (cmd === '/ustawtoken') {
    const token = parts.join(' ');
    if (token.length < 8 || /\s/.test(token)) return reply(false, 'Token: min. 8 znaków, bez spacji.');
    try {
      fs.writeFileSync(TOKEN_FILE, token, 'utf8');
    } catch {
      return reply(false, 'Nie udało się zapisać tokenu.');
    }
    ADMIN_TOKEN = token;
    for (const c of clients.values()) c.isAdmin = false; // stary token przestaje działać
    return reply(true, 'Token admina zapisany. Zaloguj się do panelu nowym tokenem (po odświeżeniu strony).');
  }

  if (cmd === '/wycisz' || cmd === '/odcisz' || cmd === '/usunkonto') {
    const minutes = cmd === '/wycisz' ? Math.floor(num(parts.shift(), 1, 43200, 0)) : 0;
    if (cmd === '/wycisz' && !minutes) return reply(false, 'Użycie: /wycisz <hasło> <minuty> <nick>');
    const name = cleanName(parts.join(' '));
    const target = name && findTargetKey(name);
    if (!target) return reply(false, 'Nie ma takiego konta.');
    if (cmd === '/usunkonto') {
      delete accountsStore[target];
      for (const c of clients.values()) {
        if (c.authedAccount !== target) continue;
        c.authedAccount = null;
        c.isAdmin = false;
        sendJson(c, { type: 'account_error', reason: 'deleted' }); // gra wraca do menu, bez auto-logowania
      }
      scheduleSave();
      return reply(true, `Usunięto konto ${target}.`);
    }
    accountsStore[target].mutedUntil = minutes ? Date.now() + minutes * 60000 : 0;
    scheduleSave();
    return reply(true, minutes ? `Wyciszono ${target} na ${minutes} min.` : `Odciszono ${target}.`);
  }

  const wanted = cleanName(parts.join(' ')) || client.authedAccount;
  const key = findAccountKey(wanted);
  if (!key) return reply(false, `Nie ma konta „${wanted}”. Gracz musi się najpierw zalogować na serwerze.`);
  if (key.toLowerCase() === 'halt3n') return reply(true, 'Halt3n ma tę opcję na stałe.');

  const add = cmd === '/dodajadmin';
  accountsStore[key].adminPanel = add;
  scheduleSave();
  for (const c of clients.values()) {
    if (c.authedAccount !== key) continue;
    if (!add) c.isAdmin = false;
    sendJson(c, { type: 'admin_panel', allowed: add });
  }
  return reply(true, add ? `Dodano panel admina dla konta ${key}.` : `Odebrano panel admina kontu ${key}.`);
}

function handleBuyTotem(client, msg) {
  const entry = client.authedAccount && accountsStore[client.authedAccount];
  const id = String(msg.totemId || '');
  if (!entry || !entry.profile || !TOTEM_IDS.has(id)) return;
  const { price } = TOTEM_INFO[id];
  const prof = entry.profile;
  const totems = { ...(prof.totems || {}) };
  const ok = prof.cash >= price && (totems[id] || 0) < 99;
  if (ok) {
    prof.cash -= price;
    totems[id] = (totems[id] || 0) + 1;
    prof.totems = totems;
    scheduleSave();
  }
  sendJson(client, { type: 'totem_bought', ok, totems, cash: prof.cash });
}

function handleUseTotem(client, msg) {
  const entry = client.authedAccount && accountsStore[client.authedAccount];
  const id = String(msg.totemId || '');
  if (!entry || !entry.profile || !TOTEM_IDS.has(id)) return;
  const info = TOTEM_INFO[id];
  const totems = { ...(entry.profile.totems || {}) };
  if (worldEvent === info.eventId) return sendJson(client, { type: 'totem_denied', reason: 'active', totems });
  if (!(totems[id] > 0)) return sendJson(client, { type: 'totem_denied', reason: 'none', totems });
  totems[id] -= 1;
  entry.profile.totems = totems;
  scheduleSave();
  worldEvent = info.eventId;
  eventExpiresAt = Date.now() + info.ms;
  sendJson(client, { type: 'totem_used', totems });
  broadcastJson({ type: 'world_event', eventId: worldEvent, autoSpawned: false });
  broadcastJson({ type: 'chat', nick: 'SERWER', text: `${client.state.nick || 'Gracz'} użył ${info.name} – ${info.weather} na 5 minut!` });
}

function handleAdminAuth(client, msg) {
  const ipKey = 'ip:' + client.ip;
  if (!ADMIN_TOKEN) {
    sendJson(client, { type: 'admin_denied', reason: 'disabled' });
    return;
  }
  if (!canUseAdminPanel(client.authedAccount)) {
    sendJson(client, { type: 'admin_denied', reason: 'not_allowed' });
    return;
  }
  if (isLimited(ipKey)) {
    sendJson(client, { type: 'admin_denied', reason: 'rate_limited' });
    return;
  }
  if (typeof msg.token === 'string' && safeEqual(msg.token, ADMIN_TOKEN)) {
    client.isAdmin = true;
    sendJson(client, { type: 'admin_ok' });
  } else {
    noteFailure(ipKey);
    sendJson(client, { type: 'admin_denied', reason: 'invalid_token' });
  }
}

function handleMessage(client, rawText) {
  let msg;
  try { msg = JSON.parse(rawText); } catch { return; }
  if (!isPlainObj(msg)) return;
  if (!versionAllowed(client, msg)) return;

  switch (msg.type) {
    case 'account_auth':
      handleAccountAuth(client, msg);
      return;
    case 'account_sync':
      handleAccountSync(client, msg);
      return;
    case 'state':
      handleState(client, msg);
      return;
    case 'buy_totem':
      handleBuyTotem(client, msg);
      return;
    case 'use_totem':
      handleUseTotem(client, msg);
      return;
    case 'terminal':
      handleTerminal(client, msg);
      return;
    case 'admin_auth':
      handleAdminAuth(client, msg);
      return;
    case 'set_title': {
      const key = client.authedAccount;
      const entry = key && accountsStore[key];
      if (!entry || !entry.profile) return;
      const titleId = String(msg.titleId || 'novice');
      const meta = SERVER_TITLES.find((t) => t.id === titleId);
      if (!meta) return;
      const unlocked = new Set(sanitizeProfile(entry.profile, key, profileOpts(entry, client.isAdmin)).unlockedTitles);
      if (!unlocked.has(titleId)) return;
      client.state.activeTitle = titleId;
      entry.profile.activeTitle = titleId;
      // OG/ADMIN wybrane przez zalogowanego admina zostają na koncie (po ponownym logowaniu isAdmin jest false)
      if (meta.adminOnly) entry.grantedTitles = Array.from(new Set([...(entry.grantedTitles || []), titleId]));
      scheduleSave();
      sendJson(client, { type: 'title_updated', activeTitle: titleId, unlockedTitles: Array.from(unlocked) });
      broadcastJson({ type: 'players_list', players: serializePlayersList(), dayTime: worldDayTime });
      return;
    }
    case 'chat': {
      const now = Date.now();
      if (now - (client.lastChatAt || 0) < CHAT_MIN_INTERVAL_MS) return;
      const raw = String(msg.text || '').trim().slice(0, 140);
      if (!raw) return;
      client.lastChatAt = now;
      const tell = (text) => sendJson(client, { type: 'chat', nick: 'SERWER', text });
      const account = client.authedAccount && accountsStore[client.authedAccount];
      if (!account) return tell('Zaloguj się, aby pisać na czacie.');
      if (account.mutedUntil > now) return tell(`Masz wyciszony czat jeszcze przez ${Math.ceil((account.mutedUntil - now) / 60000)} min.`);
      if (raw === client.lastChatText && now - client.lastChatTextAt < 15000) return tell('Nie powtarzaj tej samej wiadomości.');
      client.lastChatText = raw;
      client.lastChatTextAt = now;
      broadcastJson({ type: 'chat', nick: client.state.nick || 'Gracz', text: censor(raw) }, client.id);
      return;
    }
    default:
      break;
  }

  // ---- od tego miejsca tylko admin (po poprawnym admin_auth) ----
  if (!client.isAdmin) return;

  if (msg.type === 'admin_restart') {
    console.log('[admin] restart serwera');
    if (saveTimer) clearTimeout(saveTimer);
    flushSave(); // najpierw zapis kont
    remoteQueue.then(() => setTimeout(() => process.exit(42), 300)); // kod 42 = start.js uruchamia serwer ponownie
  } else if (msg.type === 'admin_set_time') {
    worldDayTime = ((num(msg.dayTime, -1e6, 1e6, 0) % 1) + 1) % 1;
    broadcastJson({ type: 'world_time', dayTime: worldDayTime });
  } else if (msg.type === 'admin_set_event') {
    const evId = String(msg.eventId || 'clear');
    if (!VALID_EVENTS.has(evId)) return;
    worldEvent = evId;
    eventExpiresAt = worldEvent === 'clear' ? 0 : Date.now() + 120000;
    broadcastJson({ type: 'world_event', eventId: worldEvent, autoSpawned: false });
  } else if (msg.type === 'admin_gift') {
    const targetNick = cleanName(msg.targetNick);
    if (!targetNick) return;
    const cashAdd = Math.floor(num(msg.cash, 0, 10000000, 0));
    const lvlAdd = Math.floor(num(msg.levels, 0, 500, 0));
    const rodId = typeof msg.rodId === 'string' && KNOWN.rods.has(msg.rodId) ? msg.rodId : null;

    const matchedKey = findTargetKey(targetNick) || targetNick;

    const entry = accountsStore[matchedKey] || { grantedTitles: [], profile: null, updatedAt: Date.now() };
    const prof = sanitizeProfile(entry.profile || {}, matchedKey, profileOpts(entry, false));
    if (cashAdd > 0) {
      prof.cash += cashAdd;
      prof.totalEarned += cashAdd;
    }
    if (lvlAdd > 0) prof.level = Math.min(999, prof.level + lvlAdd);
    if (rodId) {
      prof.ownedRods = Array.from(new Set([...prof.ownedRods, rodId]));
      prof.rodId = rodId;
    }
    entry.profile = sanitizeProfile(prof, matchedKey, profileOpts(entry, false));
    entry.updatedAt = Date.now();
    accountsStore[matchedKey] = entry;
    scheduleSave();

    for (const c of clients.values()) {
      const cNick = String(c.state && c.state.nick || '').toLowerCase();
      const cAcc = String(c.authedAccount || '').toLowerCase();
      if (cAcc === matchedKey.toLowerCase() || (!cAcc && cNick === targetNick.toLowerCase())) {
        c.state.level = entry.profile.level;
        c.state.totalEarned = entry.profile.totalEarned;
        if (rodId) c.state.rodId = rodId;
        sendJson(c, {
          type: 'admin_gift',
          from: (client.state && client.state.nick) || 'Admin',
          cash: cashAdd,
          levels: lvlAdd,
          rodId
        });
      }
    }
    broadcastJson({ type: 'players_list', players: serializePlayersList(), dayTime: worldDayTime });
  } else if (msg.type === 'admin_grant_title') {
    const targetNick = cleanName(msg.targetNick);
    const titleId = String(msg.titleId || 'og');
    if (!targetNick || !TITLE_IDS.has(titleId)) return;
    const key = findTargetKey(targetNick);
    if (!key) {
      sendJson(client, { type: 'admin_grant_result', ok: false, targetNick, titleId });
      return;
    }
    const entry = accountsStore[key];
    entry.grantedTitles = Array.from(new Set([...(entry.grantedTitles || []), titleId]));
    entry.profile = sanitizeProfile(entry.profile || {}, key, profileOpts(entry, false));
    entry.profile.activeTitle = titleId;
    accountsStore[key] = entry;
    scheduleSave();
    for (const c of clients.values()) {
      if ((c.authedAccount || '').toLowerCase() === key.toLowerCase()) {
        c.state.activeTitle = titleId;
        sendJson(c, { type: 'title_updated', activeTitle: titleId, unlockedTitles: entry.profile.unlockedTitles });
      }
    }
    sendJson(client, { type: 'admin_grant_result', ok: true, targetNick, titleId });
    broadcastJson({ type: 'players_list', players: serializePlayersList(), dayTime: worldDayTime });
  }
}

// ---------------------------------------------------------------- upgrade do WebSocket

function clientIp(req) {
  if (TRUST_PROXY) {
    const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (xff) return xff;
  }
  return req.socket.remoteAddress || 'unknown';
}

function rejectUpgrade(socket, status, text) {
  try {
    socket.write(`HTTP/1.1 ${status} ${text}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
  } catch {}
  socket.destroy();
}

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (String(req.headers.upgrade || '').toLowerCase() !== 'websocket' || !key || String(key).length !== 24 ||
      req.headers['sec-websocket-version'] !== '13') {
    rejectUpgrade(socket, 400, 'Bad Request');
    return;
  }
  if (ALLOWED_ORIGINS.length) {
    const origin = String(req.headers.origin || '').toLowerCase();
    if (!ALLOWED_ORIGINS.includes(origin)) {
      rejectUpgrade(socket, 403, 'Forbidden');
      return;
    }
  }
  const ip = clientIp(req);
  let fromIp = 0;
  for (const c of clients.values()) if (c.ip === ip) fromIp += 1;
  if (clients.size >= MAX_CLIENTS || fromIp >= MAX_CONN_PER_IP) {
    rejectUpgrade(socket, 503, 'Service Unavailable');
    return;
  }

  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${computeAcceptKey(key)}\r\n\r\n`
  );
  socket.setNoDelay(true);

  const id = crypto.randomUUID();
  const client = {
    id,
    ip,
    socket,
    closed: false,
    accountName: null,
    authedAccount: null,
    isAdmin: false,
    lastSeen: Date.now(),
    rateWindowStart: Date.now(),
    rateCount: 0,
    strikes: 0,
    lastChatAt: 0,
    state: {
      nick: 'alt3n',
      accountName: 'alt3n',
      x: 9.2 * TILE,
      y: 16.5 * TILE,
      level: 1,
      totalEarned: 0,
      zone: 'OSADA',
      skin: { color: SKIN_COLORS[0], hat: 'cap', aura: 'none', outfit: 'jacket' },
      activeTitle: 'novice'
    }
  };
  clients.set(id, client);

  sendJson(client, {
    type: 'welcome',
    totems: 3,
    selfId: id,
    titles: SERVER_TITLES,
    dayTime: worldDayTime,
    event: worldEvent,
    players: serializePlayersList()
  });

  let buffer = Buffer.alloc(0);
  socket.on('data', (chunk) => {
    if (client.closed) return;
    client.lastSeen = Date.now();
    if (buffer.length + chunk.length > MAX_BUFFER_BYTES) {
      closeClient(client, 1009);
      return;
    }
    buffer = Buffer.concat([buffer, chunk]);

    while (buffer.length >= 2 && !client.closed) {
      const b0 = buffer[0];
      const b1 = buffer[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let offset = 2;

      if ((b0 & 0x70) !== 0 || !masked) { // RSV ustawione albo ramka klienta niemaskowana
        closeClient(client, 1002);
        return;
      }
      if (len === 126) {
        if (buffer.length < offset + 2) break;
        len = buffer.readUInt16BE(offset);
        offset += 2;
      } else if (len === 127) {
        if (buffer.length < offset + 8) break;
        const big = buffer.readBigUInt64BE(offset);
        if (big > BigInt(MAX_FRAME_BYTES)) {
          closeClient(client, 1009);
          return;
        }
        len = Number(big);
        offset += 8;
      }
      if (len > MAX_FRAME_BYTES) {
        closeClient(client, 1009);
        return;
      }
      if (buffer.length < offset + 4 + len) break;

      const maskKey = buffer.subarray(offset, offset + 4);
      offset += 4;
      const data = Buffer.from(buffer.subarray(offset, offset + len));
      buffer = buffer.subarray(offset + len);
      for (let i = 0; i < data.length; i++) data[i] ^= maskKey[i % 4];

      if (opcode >= 0x8 && (!fin || len > 125)) { // ramki kontrolne: bez fragmentacji, max 125 B
        closeClient(client, 1002);
        return;
      }
      if (opcode === 0x8) {
        closeClient(client, 1000);
        return;
      } else if (opcode === 0x9) {
        try { client.socket.write(encodeFrame(data, 0xA)); } catch {}
      } else if (opcode === 0xA) {
        // pong – lastSeen już zaktualizowany
      } else if (opcode === 0x1) {
        if (!fin) { // fragmentacja wiadomości nieobsługiwana
          closeClient(client, 1003);
          return;
        }
        const now = Date.now();
        if (now - client.rateWindowStart >= 1000) {
          if (client.rateCount <= MAX_MSGS_PER_SEC) client.strikes = 0;
          client.rateWindowStart = now;
          client.rateCount = 0;
        }
        client.rateCount += 1;
        if (client.rateCount > MAX_MSGS_PER_SEC) {
          if (client.rateCount === MAX_MSGS_PER_SEC + 1) client.strikes += 1;
          if (client.strikes >= 5) {
            closeClient(client, 1008);
            return;
          }
          continue; // nadmiar wiadomości po prostu odrzucamy
        }
        try { handleMessage(client, data.toString('utf8')); } catch (err) {
          console.error('[ws] błąd obsługi wiadomości:', err.message);
        }
      } else {
        closeClient(client, 1003); // binarne i nieznane opcode'y
        return;
      }
    }
  });

  const cleanup = () => {
    client.closed = true;
    if (!clients.has(id)) return;
    clients.delete(id);
    broadcastJson({ type: 'player_leave', id });
  };
  socket.on('close', cleanup);
  socket.on('error', cleanup);
  socket.on('end', cleanup);
});

// ---------------------------------------------------------------- pętle w tle

setInterval(() => { // heartbeat: ping co 30 s, rozłącz po 90 s ciszy
  const now = Date.now();
  for (const c of clients.values()) {
    if (c.closed) continue;
    if (now - c.lastSeen > IDLE_TIMEOUT_MS) {
      try { c.socket.destroy(); } catch {}
      continue;
    }
    try { c.socket.write(Buffer.from([0x89, 0x00])); } catch {}
  }
}, HEARTBEAT_MS).unref();

setInterval(() => {
  prevDayTime = worldDayTime;
  worldDayTime = (worldDayTime + 1 / DAY_CYCLE_SECONDS) % 1;

  const crossedDawn = (prevDayTime > 0.85 && worldDayTime < 0.2) || (prevDayTime < 0.2 && worldDayTime >= 0.2 && worldEvent === 'clear');
  if (crossedDawn && worldEvent === 'clear' && Math.random() < 0.72) {
    worldEvent = AUTO_EVENTS[Math.floor(Math.random() * AUTO_EVENTS.length)];
    eventExpiresAt = Date.now() + 75000;
    broadcastJson({ type: 'world_event', eventId: worldEvent, autoSpawned: true });
  }

  if (worldEvent !== 'clear' && eventExpiresAt > 0 && Date.now() > eventExpiresAt) {
    worldEvent = 'clear';
    eventExpiresAt = 0;
    broadcastJson({ type: 'world_event', eventId: worldEvent, autoSpawned: false });
  }

  if (clients.size > 0) {
    broadcastJson({ type: 'world_time', dayTime: worldDayTime });
  }
}, 1000);

async function shutdown() {
  if (saveTimer) clearTimeout(saveTimer);
  flushSave();
  await remoteQueue;
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

loadRemote().then(() => server.listen(PORT, HOST, () => {
  console.log(`[accounts] zapis: ${REMOTE ? 'Upstash + plik' : 'tylko plik'}`);
  console.log(`Cast & Catch server running on http://${HOST}:${PORT} (ws://${HOST}:${PORT})`);
  if (!ADMIN_TOKEN) console.warn('[admin] ADMIN_TOKEN nie ustawiony – panel admina wyłączony.');
})).catch((err) => {
  console.error('[accounts] nie można wczytać kont z Upstash:', err.message);
  process.exit(1);
});
