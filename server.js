'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = path.join(__dirname, 'data');
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');
const HTML_CANDIDATES = [
  'index_4_fixed_admin_v4.html',
  'index_4_fixed_admin_v3.html',
  'cast_and_catch_lvl_rods_xp_8.html'
];

const SERVER_TITLES = [
  { id: 'novice', label: 'Nowicjusz', labelEn: 'Novice', minLevel: 1, minEarned: 0 },
  { id: 'angler', label: 'Wędkarz', labelEn: 'Angler', minLevel: 5, minEarned: 250 },
  { id: 'sea_wolf', label: 'Wilk Morski', labelEn: 'Sea Wolf', minLevel: 12, minEarned: 1200 },
  { id: 'bog_sage', label: 'Mędrzec Bagien', labelEn: 'Bog Sage', minLevel: 20, minEarned: 3500 },
  { id: 'abyss_lord', label: 'Władca Głębin', labelEn: 'Abyss Lord', minLevel: 30, minEarned: 8000 },
  { id: 'og', label: 'OG', labelEn: 'OG', minLevel: 1, minEarned: 0, adminOnly: true },
  { id: 'admin', label: 'ADMIN', labelEn: 'ADMIN', minLevel: 1, minEarned: 0, adminOnly: true }
];

const DAY_CYCLE_SECONDS = 160;
let worldDayTime = 0.35;
let worldEvent = 'clear';

fs.mkdirSync(DATA_DIR, { recursive: true });

function loadAccountsStore() {
  try {
    if (!fs.existsSync(ACCOUNTS_FILE)) return {};
    const parsed = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveAccountsStore(store) {
  try {
    fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to save accounts:', err.message);
  }
}

let accountsStore = loadAccountsStore();

function isAdminName(name) {
  const clean = String(name || '').trim().toLowerCase();
  return clean === 'halt3n';
}

function sanitizeProfile(raw, fallbackName = 'alt3n') {
  const base = raw && typeof raw === 'object' ? raw : {};
  const accName = String(base.accountName || fallbackName || 'alt3n').trim().slice(0, 16) || 'alt3n';
  const nick = String(base.nick || accName).trim().slice(0, 16) || accName;
  const level = Math.max(1, Math.min(999, Number(base.level) || 1));
  const xp = Math.max(0, Number(base.xp) || 0);
  const cash = Math.max(0, Number(base.cash) || 0);
  const totalEarned = Math.max(cash, Number(base.totalEarned) || 0);
  const unlocked = new Set(Array.isArray(base.unlockedTitles) ? base.unlockedTitles : ['novice']);
  unlocked.add('novice');
  if (level >= 5 || totalEarned >= 250) unlocked.add('angler');
  if (level >= 12 || totalEarned >= 1200) unlocked.add('sea_wolf');
  if (level >= 20 || totalEarned >= 3500) unlocked.add('bog_sage');
  if (level >= 30 || totalEarned >= 8000) unlocked.add('abyss_lord');
  if (isAdminName(accName) || isAdminName(nick)) {
    unlocked.add('og');
    unlocked.add('admin');
  }
  const granted = accountsStore[accName]?.grantedTitles || [];
  for (const gt of granted) unlocked.add(gt);

  return {
    ...base,
    lang: base.lang === 'en' ? 'en' : 'pl',
    accountName: accName,
    nick,
    level,
    xp,
    cash,
    totalEarned,
    rodId: typeof base.rodId === 'string' ? base.rodId : 'field',
    ownedRods: Array.isArray(base.ownedRods) && base.ownedRods.length ? base.ownedRods : ['field'],
    ownedTools: Array.isArray(base.ownedTools) ? base.ownedTools : [],
    ownedLicenses: Array.isArray(base.ownedLicenses) ? base.ownedLicenses : [],
    baits: base.baits && typeof base.baits === 'object' ? base.baits : { worm: 5 },
    activeBait: typeof base.activeBait === 'string' ? base.activeBait : 'worm',
    activeEvent: worldEvent,
    pos: base.pos && typeof base.pos === 'object' ? base.pos : { x: 9.2 * 34, y: 16.5 * 34 },
    levels: base.levels && typeof base.levels === 'object' ? base.levels : { cargo: 1, speed: 1 },
    cargo: base.cargo && typeof base.cargo === 'object' ? base.cargo : {},
    bestiary: base.bestiary && typeof base.bestiary === 'object' ? base.bestiary : {},
    questIndex: Math.max(0, Number(base.questIndex) || 0),
    questProgress: Math.max(0, Number(base.questProgress) || 0),
    skin: base.skin && typeof base.skin === 'object'
      ? base.skin
      : { color: '#38bdf8', hat: 'cap', aura: 'none' },
    unlockedTitles: Array.from(unlocked),
    activeTitle: typeof base.activeTitle === 'string' ? base.activeTitle : 'novice'
  };
}

function resolveHtmlFile() {
  for (const cand of HTML_CANDIDATES) {
    const p = path.join(__dirname, cand);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, players: clients.size, dayTime: worldDayTime, event: worldEvent }));
    return;
  }
  const htmlPath = resolveHtmlFile();
  if (!htmlPath) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Client HTML not found.');
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  fs.createReadStream(htmlPath).pipe(res);
});

// Minimal RFC 6455 WebSocket server (zero external dependencies)
const clients = new Map(); // id -> { id, socket, state, accountName, isAdmin }

function computeAcceptKey(secKey) {
  return crypto
    .createHash('sha1')
    .update(String(secKey) + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');
}

function encodeFrame(text) {
  const payload = Buffer.from(String(text), 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function sendJson(client, obj) {
  if (!client || client.socket.destroyed) return;
  try { client.socket.write(encodeFrame(JSON.stringify(obj))); } catch {}
}

function broadcastJson(obj, excludeId = null) {
  const frame = encodeFrame(JSON.stringify(obj));
  for (const [id, c] of clients.entries()) {
    if (excludeId && id === excludeId) continue;
    if (c.socket.destroyed) continue;
    try { c.socket.write(frame); } catch {}
  }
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
      x: Number(s.x) || 9.2 * 34,
      y: Number(s.y) || 16.5 * 34,
      facingAngle: Number(s.facingAngle) || 0,
      rodAngle: Number(s.rodAngle) || 0,
      rodId: s.rodId || 'field',
      level: Number(s.level) || 1,
      totalEarned: Number(s.totalEarned) || 0,
      zone: s.zone || 'OSADA',
      skin: s.skin || { color: '#38bdf8', hat: 'cap', aura: 'none' },
      activeTitle: s.activeTitle || 'novice',
      titleLabel: tMeta.label,
      titleLabelEn: tMeta.labelEn,
      fishing: s.fishing || null
    });
  }
  return list;
}

function handleMessage(client, rawText) {
  let msg;
  try { msg = JSON.parse(rawText); } catch { return; }
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'account_auth') {
    const accName = String(msg.accountName || 'alt3n').trim().slice(0, 16) || 'alt3n';
    const pin = String(msg.pin || '').trim().slice(0, 8);
    const existing = accountsStore[accName];
    if (existing && existing.pin && existing.pin !== pin) {
      sendJson(client, { type: 'account_error', reason: 'invalid_pin' });
      return;
    }
    const incoming = sanitizeProfile(msg.profile, accName);
    const merged = existing && existing.profile
      ? sanitizeProfile({
          ...existing.profile,
          ...incoming,
          cash: Math.max(Number(existing.profile.cash) || 0, Number(incoming.cash) || 0),
          totalEarned: Math.max(Number(existing.profile.totalEarned) || 0, Number(incoming.totalEarned) || 0),
          level: Math.max(Number(existing.profile.level) || 1, Number(incoming.level) || 1)
        }, accName)
      : incoming;

    accountsStore[accName] = {
      pin: existing?.pin || pin,
      profile: merged,
      grantedTitles: existing?.grantedTitles || [],
      updatedAt: Date.now()
    };
    saveAccountsStore(accountsStore);

    client.accountName = accName;
    client.isAdmin = isAdminName(accName) || isAdminName(merged.nick);
    client.state = {
      ...client.state,
      nick: merged.nick,
      accountName: accName,
      level: merged.level,
      totalEarned: merged.totalEarned,
      rodId: merged.rodId,
      skin: merged.skin,
      activeTitle: merged.activeTitle
    };

    sendJson(client, {
      type: 'account_loaded',
      profile: merged,
      titles: SERVER_TITLES,
      dayTime: worldDayTime,
      event: worldEvent
    });
    broadcastJson({ type: 'players_list', players: serializePlayersList(), dayTime: worldDayTime });
  } else if (msg.type === 'account_sync') {
    const accName = String(msg.accountName || client.accountName || '').trim().slice(0, 16);
    if (!accName || !msg.profile) return;
    const existing = accountsStore[accName] || { pin: '', grantedTitles: [] };
    const clean = sanitizeProfile(msg.profile, accName);
    accountsStore[accName] = {
      ...existing,
      profile: clean,
      updatedAt: Date.now()
    };
    saveAccountsStore(accountsStore);
  } else if (msg.type === 'state') {
    const prev = client.state || {};
    const nextNick = String(msg.nick || prev.nick || 'alt3n').slice(0, 16);
    const nextAcc = String(msg.accountName || prev.accountName || nextNick).slice(0, 16);
    client.isAdmin = isAdminName(nextNick) || isAdminName(nextAcc);
    client.state = {
      ...prev,
      nick: nextNick,
      accountName: nextAcc,
      x: Number.isFinite(Number(msg.x)) ? Number(msg.x) : prev.x,
      y: Number.isFinite(Number(msg.y)) ? Number(msg.y) : prev.y,
      facingAngle: Number(msg.facingAngle) || 0,
      rodAngle: Number(msg.rodAngle) || 0,
      rodId: typeof msg.rodId === 'string' ? msg.rodId : (prev.rodId || 'field'),
      level: Math.max(1, Number(msg.level) || prev.level || 1),
      totalEarned: Math.max(0, Number(msg.totalEarned) || prev.totalEarned || 0),
      zone: typeof msg.zone === 'string' ? msg.zone : (prev.zone || 'OSADA'),
      skin: msg.skin && typeof msg.skin === 'object' ? msg.skin : (prev.skin || { color: '#38bdf8', hat: 'cap', aura: 'none' }),
      activeTitle: typeof msg.activeTitle === 'string' ? msg.activeTitle : (prev.activeTitle || 'novice'),
      fishing: msg.fishing || null
    };
    broadcastJson({
      type: 'player_update',
      player: serializePlayersList().find((p) => p.id === client.id)
    }, client.id);
  } else if (msg.type === 'set_title') {
    const titleId = String(msg.titleId || 'novice');
    const accName = client.accountName || client.state?.accountName;
    const unlocked = new Set(accountsStore[accName]?.profile?.unlockedTitles || ['novice']);
    unlocked.add('novice');
    if (client.isAdmin) { unlocked.add('og'); unlocked.add('admin'); }
    if (!unlocked.has(titleId)) return;
    client.state.activeTitle = titleId;
    if (accName && accountsStore[accName]?.profile) {
      accountsStore[accName].profile.activeTitle = titleId;
      saveAccountsStore(accountsStore);
    }
    sendJson(client, { type: 'title_updated', activeTitle: titleId, unlockedTitles: Array.from(unlocked) });
    broadcastJson({ type: 'players_list', players: serializePlayersList(), dayTime: worldDayTime });
  } else if (msg.type === 'chat') {
    const nick = String(msg.nick || client.state?.nick || 'Gracz').slice(0, 16);
    const text = String(msg.text || '').trim().slice(0, 140);
    if (!text) return;
    broadcastJson({ type: 'chat', nick, text }, client.id);
  } else if (msg.type === 'admin_set_time') {
    if (!client.isAdmin) return;
    worldDayTime = ((Number(msg.dayTime) % 1) + 1) % 1;
    broadcastJson({ type: 'world_time', dayTime: worldDayTime });
  } else if (msg.type === 'admin_set_event') {
    if (!client.isAdmin) return;
    worldEvent = String(msg.eventId || 'clear');
    eventExpiresAt = worldEvent === 'clear' ? 0 : Date.now() + 120000;
    broadcastJson({ type: 'world_event', eventId: worldEvent, autoSpawned: false });
  } else if (msg.type === 'admin_gift') {
    if (!client.isAdmin) return;
    const targetNick = String(msg.targetNick || '').trim().slice(0, 16);
    if (!targetNick) return;
    const cashAdd = Math.max(0, Math.min(10000000, Number(msg.cash) || 0));
    const lvlAdd = Math.max(0, Math.min(500, Number(msg.levels) || 0));
    const rodId = typeof msg.rodId === 'string' && msg.rodId.trim() ? msg.rodId.trim() : null;

    const matchedKey = Object.keys(accountsStore).find(
      (k) => k.toLowerCase() === targetNick.toLowerCase() || (accountsStore[k]?.profile?.nick || '').toLowerCase() === targetNick.toLowerCase()
    ) || targetNick;

    const existing = accountsStore[matchedKey] || { pin: '', grantedTitles: [], profile: sanitizeProfile({}, matchedKey) };
    const prof = sanitizeProfile(existing.profile || {}, matchedKey);
    if (cashAdd > 0) {
      prof.cash = (Number(prof.cash) || 0) + cashAdd;
      prof.totalEarned = (Number(prof.totalEarned) || 0) + cashAdd;
    }
    if (lvlAdd > 0) {
      prof.level = Math.min(999, (Number(prof.level) || 1) + lvlAdd);
    }
    if (rodId) {
      prof.ownedRods = Array.from(new Set([...(prof.ownedRods || ['field']), rodId]));
      prof.rodId = rodId;
    }
    accountsStore[matchedKey] = { ...existing, profile: prof, updatedAt: Date.now() };
    saveAccountsStore(accountsStore);

    for (const c of clients.values()) {
      const cNick = (c.state?.nick || '').toLowerCase();
      const cAcc = (c.accountName || c.state?.accountName || '').toLowerCase();
      if (cNick === targetNick.toLowerCase() || cAcc === targetNick.toLowerCase()) {
        c.state.level = prof.level;
        c.state.totalEarned = prof.totalEarned;
        if (rodId) c.state.rodId = rodId;
        sendJson(c, {
          type: 'admin_gift',
          from: client.state?.nick || 'Halt3n',
          cash: cashAdd,
          levels: lvlAdd,
          rodId
        });
      }
    }
    broadcastJson({ type: 'players_list', players: serializePlayersList(), dayTime: worldDayTime });
  } else if (msg.type === 'admin_grant_title') {
    if (!client.isAdmin) return;
    const targetNick = String(msg.targetNick || '').trim().slice(0, 16);
    const titleId = String(msg.titleId || 'og');
    if (!targetNick) return;
    accountsStore[targetNick] = accountsStore[targetNick] || { pin: '', grantedTitles: [], profile: sanitizeProfile({}, targetNick) };
    const set = new Set(accountsStore[targetNick].grantedTitles || []);
    set.add(titleId);
    accountsStore[targetNick].grantedTitles = Array.from(set);
    if (accountsStore[targetNick].profile) {
      const u = new Set(accountsStore[targetNick].profile.unlockedTitles || ['novice']);
      u.add(titleId);
      accountsStore[targetNick].profile.unlockedTitles = Array.from(u);
      accountsStore[targetNick].profile.activeTitle = titleId;
    }
    saveAccountsStore(accountsStore);
    for (const c of clients.values()) {
      if ((c.state?.nick || '').toLowerCase() === targetNick.toLowerCase() || (c.accountName || '').toLowerCase() === targetNick.toLowerCase()) {
        c.state.activeTitle = titleId;
        sendJson(c, {
          type: 'title_updated',
          activeTitle: titleId,
          unlockedTitles: accountsStore[targetNick].profile?.unlockedTitles || ['novice', titleId]
        });
      }
    }
    broadcastJson({ type: 'players_list', players: serializePlayersList(), dayTime: worldDayTime });
  }
}

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }
  const accept = computeAcceptKey(key);
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );

  const id = crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(8).toString('hex');
  const client = {
    id,
    socket,
    accountName: null,
    isAdmin: false,
    state: {
      nick: 'alt3n',
      accountName: 'alt3n',
      x: 9.2 * 34,
      y: 16.5 * 34,
      level: 1,
      totalEarned: 0,
      zone: 'OSADA',
      skin: { color: '#38bdf8', hat: 'cap', aura: 'none' },
      activeTitle: 'novice'
    }
  };
  clients.set(id, client);

  sendJson(client, {
    type: 'welcome',
    selfId: id,
    titles: SERVER_TITLES,
    dayTime: worldDayTime,
    event: worldEvent,
    players: serializePlayersList()
  });

  let buffer = Buffer.alloc(0);
  socket.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length >= 2) {
      const b0 = buffer[0];
      const b1 = buffer[1];
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let offset = 2;

      if (len === 126) {
        if (buffer.length < offset + 2) break;
        len = buffer.readUInt16BE(offset);
        offset += 2;
      } else if (len === 127) {
        if (buffer.length < offset + 8) break;
        len = Number(buffer.readBigUInt64BE(offset));
        offset += 8;
      }

      const maskLen = masked ? 4 : 0;
      if (buffer.length < offset + maskLen + len) break;

      let maskKey = null;
      if (masked) {
        maskKey = buffer.subarray(offset, offset + 4);
        offset += 4;
      }
      const data = Buffer.from(buffer.subarray(offset, offset + len));
      buffer = buffer.subarray(offset + len);

      if (masked && maskKey) {
        for (let i = 0; i < data.length; i++) data[i] ^= maskKey[i % 4];
      }

      if (opcode === 0x8) {
        socket.end();
        break;
      } else if (opcode === 0x9) {
        // Pong
        const pong = Buffer.alloc(2 + data.length);
        pong[0] = 0x8a;
        pong[1] = data.length;
        data.copy(pong, 2);
        try { socket.write(pong); } catch {}
      } else if (opcode === 0x1) {
        handleMessage(client, data.toString('utf8'));
      }
    }
  });

  const cleanup = () => {
    if (!clients.has(id)) return;
    clients.delete(id);
    broadcastJson({ type: 'player_leave', id });
  };
  socket.on('close', cleanup);
  socket.on('error', cleanup);
});

const AUTO_EVENTS = ['starfall', 'aurora', 'eclipse', 'storm', 'blood_moon'];
let prevDayTime = worldDayTime;
let eventExpiresAt = 0;

setInterval(() => {
  prevDayTime = worldDayTime;
  worldDayTime = (worldDayTime + 1 / DAY_CYCLE_SECONDS) % 1;

  // Spawn a random event out of nowhere after night (dawn crossing ~0.20)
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

server.listen(PORT, HOST, () => {
  console.log(`Cast & Catch server running on http://${HOST}:${PORT} (ws://${HOST}:${PORT})`);
});
