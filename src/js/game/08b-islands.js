      // ===== Bagno jako wyspa i łowisko kryształowe w jaskini =====
      // Całe strefy (z NPC i rekwizytami) przesuwamy na morze na wschodzie.
      // Wyspa Zgasłej Latarni na północ
      const LAMP_DX = -68 * TILE, LAMP_DY = -37 * TILE;
      for (const list of [NPCS, DECOR_HOUSES, VILLAGE_PROPS, [ISLET_ARRIVE]]) {
        for (const o of list) if (list[0] === ISLET_ARRIVE || isOnIslet(o.x, o.y, 1.25)) { o.x += LAMP_DX; o.y += LAMP_DY; }
      }
      ISLET.col += LAMP_DX / TILE;
      ISLET.row += LAMP_DY / TILE;
      const ISLE_SHIFT = 90;
      const NORTH_SHIFT = -11; // bagno: na zachód od startowej wyspy
      const WEST_SHIFT = 44;
      const W_PAD = 38 * TILE;
      for (const list of [NPCS, DECOR_HOUSES, VILLAGE_PROPS]) {
        for (const o of list) {
          const c = o.x / TILE, r = o.y / TILE;
          if (c > 13.5 && c < 35 && r >= 0 && r < 10.6) { o.y -= NORTH_SHIFT * TILE; o.x -= WEST_SHIFT * TILE; }
          if (c > 13.5 && c < 35 && r > 23.4) o.x += ISLE_SHIFT * TILE;
        }
      }
      SWAMP_ZONE.y -= NORTH_SHIFT * TILE;
      SWAMP_ZONE.x -= WEST_SHIFT * TILE;
      SWAMP_POOL.col -= WEST_SHIFT;
      SWAMP_PIER.colStart -= WEST_SHIFT;
      SWAMP_PIER.colEnd -= WEST_SHIFT;
      SWAMP_POOL.row -= NORTH_SHIFT;
      SWAMP_PIER.row -= NORTH_SHIFT;
      CANYON_ZONE.x += ISLE_SHIFT * TILE;
      CANYON_POOL.col += ISLE_SHIFT;
      CANYON_PIER.colStart += ISLE_SHIFT;
      CANYON_PIER.colEnd += ISLE_SHIFT;
      const CAVE_ISLE = { x: 24 * TILE, y: 54 * TILE, w: 9 * TILE, h: 5 * TILE };
      const inBox = (b, x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

      // przejścia: stań na znaczniku, żeby się przenieść (col, row -> tc, tr)
      const PORTALS = [
        { col: 31, row: 55.4, tc: 107, tr: 30, area: 'canyon', cave: true, pl: 'Wejście do jaskini', en: 'Cave entrance' },
        { col: 105.3, row: 28, tc: 31, tr: 57, cave: true, pl: 'Wyjście', en: 'Exit' },
      ];
      let portalArmed = true;
      function updatePortals() {
        // bez łodzi nie ma jak wrócić z wyspy (stary zapis): odstawiamy na pomost
        if (!state.boat && (onBlob(SWAMP_ZONE, player.x, player.y) || onBlob(CAVE_ISLE, player.x, player.y) || inBox(CANYON_ZONE, player.x, player.y))) {
          player.x = PIER_ARRIVE.x;
          player.y = PIER_ARRIVE.y;
        }
        // ratunek: postać zaklinowana w rekwizytach w jaskini
        if (inBox(CANYON_ZONE, player.x, player.y) && isBlockedAt(player.x, player.y)) { player.x = 107 * TILE; player.y = 30 * TILE; }
        const p = PORTALS.find((q) => Math.hypot(player.x - q.col * TILE, player.y - q.row * TILE) < 20);
        if (!p) { portalArmed = true; return; }
        if (!portalArmed || fishing.phase !== 'idle' || isAboard()) return;
        portalArmed = false;
        if (p.area && !checkAreaAccess(p.area).allowed) return notifyAreaLocked(p.area, player.x, player.y);
        player.x = p.tc * TILE;
        player.y = p.tr * TILE;
        showToast(state.lang === 'en' ? p.en : p.pl, 1600);
      }

      // tło: skała wokół jaskini i brzegi wysp
      function drawIsleBases() {
        ctx.fillStyle = '#17121f';
        ctx.fillRect(101 * TILE, 20 * TILE, (COLS - 101) * TILE, (ROWS - 20) * TILE);
        ctx.fillStyle = '#2b2438';
        for (let i = 0; i < 90; i++) {
          ctx.beginPath();
          ctx.arc((101.5 + (i * 7.3) % 33) * TILE, (20.5 + (i * 3.7) % 13) * TILE, 9 + (i % 5) * 5, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const [zone, inner] of [[SWAMP_ZONE, '#2f4a3a'], [CAVE_ISLE, '#64748b']]) {
          const [cx, cy, rx, ry, seed, pow] = blobOf(zone);
          for (const [color, d] of [['rgba(125,211,252,0.4)', 22], ['#f4d58d', 6], [inner, -26]]) {
            ctx.fillStyle = color;
            ctx.beginPath();
            blobPath(cx, cy, rx + d, ry + d, seed, pow);
            ctx.fill();
          }
        }
        drawCaveIsleDetails();
      }

      function drawCaveIsleDetails() {
        const at = (c, r) => [c * TILE, r * TILE];
        const oval = (x, y, rx, ry, color) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        };
        for (const [c, r] of [[25, 55.6], [26.4, 58.4], [30.8, 58.2], [32.4, 56.2], [27.8, 54.4]]) {
          const [x, y] = at(c, r);
          oval(x, y, 26, 13, '#4d7c5a');
          ctx.fillStyle = '#76a866';
          for (const d of [-14, -4, 7, 15]) ctx.fillRect(x + d, y - 6, 2, 7);
        }
        ctx.strokeStyle = 'rgba(203, 190, 160, 0.7)';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(...at(25.2, 57.6));
        ctx.quadraticCurveTo(...at(28.5, 57.4), ...at(31, 55.8));
        ctx.stroke();
        for (const [c, r, s] of [[29.9, 54.8, 1.3], [32.2, 54.9, 1.1], [32.9, 55.6, 0.8], [24.6, 56.8, 1], [29.4, 58.9, 0.7], [26, 54.6, 0.8]]) {
          const [x, y] = at(c, r);
          oval(x + 3, y + 6, 17 * s, 6 * s, 'rgba(0,0,0,0.2)');
          oval(x, y, 15 * s, 11 * s, '#475569');
          oval(x - 3 * s, y - 3 * s, 8 * s, 5 * s, '#94a3b8');
        }
        for (const [c, r, color] of [[30.1, 55.3, '#67e8f9'], [31.9, 55.4, '#c4b5fd'], [25.4, 56.6, '#67e8f9'], [28.8, 58.6, '#c4b5fd']]) {
          const [x, y] = at(c, r);
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(x - 5, y + 4);
          ctx.lineTo(x, y - 14);
          ctx.lineTo(x + 5, y + 4);
          ctx.fill();
        }
      }

      function drawPortals(nowSec) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = '700 8px "JetBrains Mono", monospace';
        for (const p of PORTALS) {
          const x = p.col * TILE, y = p.row * TILE;
          if (p.cave) {
            for (const [r, c] of [[30, '#475569'], [20, '#05030a']]) {
              ctx.fillStyle = c;
              ctx.beginPath();
              ctx.arc(x, y + 4, r, Math.PI, Math.PI * 2);
              ctx.fill();
            }
          } else {
            ctx.fillStyle = '#8a5a32';
            ctx.beginPath();
            ctx.ellipse(x, y, 20, 10, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.strokeStyle = `rgba(253, 224, 71, ${0.5 + 0.4 * Math.sin(nowSec * 3)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(x, y + 4, 17, 8, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#fef9c3';
          ctx.fillText(state.lang === 'en' ? p.en : p.pl, x, y - 32);
        }
        ctx.restore();
      }

      // mrok w jaskini
      function drawCaveDark() {
        if (!inBox(CANYON_ZONE, player.x, player.y)) return;
        const g = ctx.createRadialGradient(player.x, player.y, 70, player.x, player.y, 330);
        g.addColorStop(0, 'rgba(5, 3, 15, 0)');
        g.addColorStop(1, 'rgba(5, 3, 15, 0.82)');
        ctx.fillStyle = g;
        ctx.fillRect(player.x - 1200, player.y - 900, 2400, 1800);
      }

      // ===== Startowy ląd jako wyspa =====
      const OCEAN_PAD = 7 * TILE; // ile oceanu widać poza mapą
      const NS_PAD = 32 * TILE;   // świat na północ i południe od startowej wyspy
      const COAST_R = 3 * TILE;   // zaokrąglenie rogów wyspy

      function inCoastCorner(x, y) {
        const cy = y < COAST_R ? COAST_R : (y > ROWS * TILE - COAST_R ? ROWS * TILE - COAST_R : null);
        return x < COAST_R && cy !== null && Math.hypot(x - COAST_R, y - cy) > COAST_R - 9;
      }

      function drawMainIsland(nowSec) {
        const W = COLS * TILE, H = ROWS * TILE, P = OCEAN_PAD, east = SEA_START_COL * TILE;
        ctx.fillStyle = '#1590d1';
        ctx.fillRect(-P * 8, -P * 6, W + P * 11, H + P * 12);
        const shape = (color, inset) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          // wschód prosto (plaża), reszta brzegu postrzępiona na zewnątrz
          const wob = (t) => inset - TILE * (0.9 + 0.55 * Math.sin(t / 97) + 0.35 * Math.sin(t / 41 + 2));
          const r = COAST_R;
          ctx.moveTo(east, wob(east));
          for (let x = east - 20; x > r; x -= 20) ctx.lineTo(x, wob(x));
          ctx.quadraticCurveTo(wob(0), wob(0), wob(r), r);
          for (let y = r; y < H - r; y += 20) ctx.lineTo(wob(y), y);
          ctx.quadraticCurveTo(wob(0), H - wob(0), r, H - wob(r + 300));
          for (let x = r; x < east; x += 20) ctx.lineTo(x, H - wob(x + 300));
          ctx.lineTo(east, H - wob(east + 300));
          ctx.fill();
        };
        shape('rgba(125, 211, 252, 0.45)', -14);
        shape('#f4d58d', 0);
        shape('#46a552', 0.8 * TILE);
        // fale przy brzegach
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.5)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const wave = (x, y, i) => {
          const dx = x + Math.sin(nowSec * 0.8 + i) * 7;
          ctx.moveTo(dx - 7, y);
          ctx.quadraticCurveTo(dx, y - 4, dx + 7, y);
        };
        for (let i = 0; i < 90; i++) {
          const x = -P + ((i * 137) % (east + P)), d = 24 + ((i * 53) % (P - 30));
          wave(x, -d, i);
          wave(x, H + d, i + 2);
          wave(-d, (i * 97) % H, i + 4);
        }
        ctx.stroke();
      }

      // ===== Nieregularne linie brzegowe (szum tylko na zewnątrz, więc nic nie ląduje w wodzie) =====
      function coastNoise(a, seed) {
        return 1 + 0.06 * (1 + Math.sin(3 * a + seed)) + 0.035 * (1 + Math.sin(5 * a + seed * 2.3)) + 0.015 * (1 + Math.sin(11 * a + seed * 4.1));
      }
      // pow = 2 to elipsa, pow = 3 to "pękata" wyspa
      function blobPath(cx, cy, rx, ry, seed, pow = 2) {
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), f = coastNoise(a, seed);
          const x = cx + Math.sign(c) * Math.abs(c) ** (2 / pow) * rx * f;
          const y = cy + Math.sign(s) * Math.abs(s) ** (2 / pow) * ry * f;
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.closePath();
      }
      function inBlob(dx, dy, rx, ry, seed, pow = 2) {
        const u = dx / rx, v = dy / ry;
        const a = Math.atan2(Math.sign(v) * Math.abs(v) ** (pow / 2), Math.sign(u) * Math.abs(u) ** (pow / 2));
        return Math.abs(u) ** pow + Math.abs(v) ** pow <= coastNoise(a, seed) ** pow;
      }
      const blobOf = (zone) => {
        const sw = zone === SWAMP_ZONE;
        return [zone.x + zone.w / 2, zone.y + zone.h / 2, (sw ? 12.4 : 5.6) * TILE, (sw ? 6.6 : 3.4) * TILE, sw ? 1.7 : 4.2, 3];
      };
      const onBlob = (zone, x, y) => { const [cx, cy, ...r] = blobOf(zone); return inBlob(x - cx, y - cy, ...r); };

