      // ===== Dekoracje łowisk i wysp (czysto wizualne, bez kolizji) =====
      let decorCache = null;
      const dEll = (x, y, rx, ry, c, a = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); ctx.fill(); };
      const dBox = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
      const dLine = (c, lw, ...p) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.stroke(); };
      const dTri = (c, ...p) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); ctx.lineTo(p[4], p[5]); ctx.fill(); };

      // każdy rysunek: (x, y, k = losowa 0..1, t = czas, n = noc)
      const DECOR = {
        reed(x, y, k, t) { for (let i = -2; i <= 2; i++) { const s = Math.sin(t * 1.5 + k * 9 + i) * 2; dLine('#4d7c3a', 1.8, x + i * 3, y, x + i * 4 + s, y - 14 - (i & 1) * 6); if (!(i & 1)) dEll(x + i * 4 + s, y - 15, 1.8, 4, '#7c4a23'); } },
        lily(x, y, k, t) { const b = Math.sin(t + k * 8); dEll(x, y + b, 9, 6, '#2f8f4e'); dTri('rgba(8,60,70,.6)', x, y + b, x + 9, y + b - 3, x + 9, y + b + 2); if (k > 0.6) { dEll(x - 2, y + b - 2, 3.5, 2.5, '#f9a8d4'); dEll(x - 2, y + b - 2, 1.3, 1, '#fde047'); } },
        rock(x, y, k) { dEll(x, y + 3, 11, 4, 'rgba(0,0,0,.2)'); dEll(x, y, 9 + k * 4, 7, '#64748b'); dEll(x - 3, y - 2, 4, 3, '#94a3b8'); dEll(x + 8, y + 2, 4, 3, '#475569'); },
        shroom(x, y, k) { for (const [dx, s] of [[0, 1], [8, 0.65]]) { dBox(x + dx - 2 * s, y - 7 * s, 4 * s, 7 * s, '#f5f0dc'); dEll(x + dx, y - 7 * s, 7 * s, 4.5 * s, k > 0.5 ? '#dc2626' : '#a16207'); dEll(x + dx - 2 * s, y - 8 * s, 1.3, 1, '#fff'); } },
        stump(x, y) { dEll(x, y + 4, 11, 4, 'rgba(0,0,0,.2)'); dBox(x - 8, y - 6, 16, 10, '#6b4226'); dEll(x, y - 6, 8, 4, '#c99a62'); dEll(x, y - 6, 4, 2, '#8a5a32'); },
        log(x, y) { dBox(x - 16, y - 5, 32, 10, '#5c3a21'); dEll(x + 16, y, 3.5, 5, '#c99a62'); dEll(x - 6, y - 4, 7, 2.5, '#4d7c3a'); },
        bush(x, y, k) { dEll(x, y + 4, 13, 4, 'rgba(0,0,0,.2)'); dEll(x - 6, y - 2, 8, 7, '#276b35'); dEll(x + 6, y - 2, 8, 7, '#2f7f43'); dEll(x, y - 6, 8, 7, '#3d9a4c'); if (k > 0.5) for (const d of [-6, 1, 7]) dEll(x + d, y - 4 + (d & 3), 1.8, 1.8, '#f43f5e'); },
        flowers(x, y, k) { const c = ['#fde047', '#f9a8d4', '#fff', '#c4b5fd', '#fb923c'][Math.floor(k * 50) % 5]; for (const [dx, dy] of [[0, 0], [9, 3], [-7, 5], [3, -7]]) { dBox(x + dx, y + dy, 1.5, 5, '#2f7f43'); dEll(x + dx, y + dy, 3, 3, c); dEll(x + dx, y + dy, 1, 1, '#b45309'); } },
        cactus(x, y, k) { dEll(x, y + 3, 9, 3, 'rgba(0,0,0,.2)'); dBox(x - 4, y - 24, 8, 27, '#3f7d4a'); dBox(x - 11, y - 17, 7, 5, '#3f7d4a'); dBox(x - 11, y - 24, 5, 10, '#3f7d4a'); dBox(x + 4, y - 11, 7, 5, '#3f7d4a'); dBox(x + 6, y - 19, 5, 11, '#3f7d4a'); if (k > 0.5) dEll(x, y - 25, 3, 3, '#f472b6'); },
        bones(x, y) { dLine('#e7e0cc', 2.5, x - 12, y, x + 10, y); for (let i = -8; i < 8; i += 5) dLine('#e7e0cc', 1.5, x + i, y - 5, x + i + 2, y, x + i, y + 5); dEll(x + 13, y, 5, 4, '#e7e0cc'); dEll(x + 14, y - 1, 1.2, 1.2, '#3f3f46'); },
        crystal(x, y, k, t) { const c = k > 0.5 ? '#67e8f9' : '#c4b5fd'; dEll(x, y, 14, 6, `rgba(165,180,252,${0.15 + 0.12 * Math.sin(t * 2 + k * 9)})`); dTri(c, x - 8, y + 2, x - 4, y - 14, x, y + 2); dTri('#e0e7ff', x - 3, y + 3, x + 2, y - 21, x + 7, y + 3); dTri(c, x + 4, y + 2, x + 10, y - 10, x + 11, y + 3); },
        shell(x, y, k) { dEll(x, y, 4.5, 3.5, k > 0.5 ? '#fecdd3' : '#fff7ed'); for (const d of [-3, 0, 3]) dLine('#d6a58f', 0.8, x, y + 3, x + d, y - 3); },
        star(x, y, k) { for (let i = 0; i < 5; i++) { const a = i * 1.2566 + k * 6; dLine('#f97316', 3, x, y, x + Math.cos(a) * 7, y + Math.sin(a) * 7); } },
        palm(x, y, k, t) { const s = Math.sin(t + k * 9) * 2; dEll(x, y + 3, 14, 5, 'rgba(0,0,0,.2)'); dLine('#8a5a32', 6, x, y, x + 3, y - 18, x + 8 + s, y - 36); for (const [dx, dy, a] of [[-14, 2, -0.3], [14, 4, 0.4], [-8, -8, 0.6], [10, -7, -0.6]]) dEll(x + 8 + s + dx, y - 36 + dy, 15, 4.5, '#2f9e55', a); dEll(x + 7 + s, y - 34, 3, 3, '#6b4226'); },
        umbrella(x, y, k) { dBox(x - 16, y + 2, 26, 11, k > 0.5 ? '#38bdf8' : '#f472b6'); dBox(x - 16, y + 6, 26, 3, '#fff'); dLine('#e2e8f0', 2, x + 8, y + 4, x + 8, y - 24); dEll(x + 8, y - 24, 18, 8, '#ef4444'); dEll(x + 8, y - 24, 6, 8, '#fff'); },
        barrel(x, y) { dEll(x, y + 8, 11, 4, 'rgba(0,0,0,.2)'); dEll(x, y, 8, 11, '#8a5a32'); dBox(x - 8, y - 5, 16, 2, '#334155'); dBox(x - 8, y + 4, 16, 2, '#334155'); dBox(x + 9, y - 2, 11, 11, '#a9743f'); dLine('#5c3a21', 1.5, x + 9, y - 2, x + 20, y + 9); },
        campfire(x, y, k, t, n) { dEll(x, y, 24, 14, `rgba(251,146,60,${0.08 + n * 0.22})`); for (let i = 0; i < 7; i++) dEll(x + Math.cos(i) * 9, y + Math.sin(i) * 5, 3, 2.5, '#64748b'); const f = Math.sin(t * 9 + k) * 2; dTri('#f97316', x - 6, y, x + f, y - 16, x + 6, y); dTri('#fde047', x - 3, y, x - f / 2, y - 9, x + 3, y); },
        lamp(x, y, k, t, n) { if (n > 0.2) { dEll(x, y - 22, 26, 22, `rgba(253,224,71,${n * 0.16})`); } dBox(x - 1.5, y - 22, 3, 24, '#3f2a18'); dBox(x - 4, y - 28, 8, 8, n > 0.3 ? '#fde047' : '#fef3c7'); dBox(x - 5, y - 30, 10, 3, '#1f2937'); },
        buoy(x, y, k, t) { const b = Math.sin(t * 2 + k * 9) * 2; dEll(x, y + 4, 11, 3, 'rgba(255,255,255,.3)'); dEll(x, y + b, 6, 7, '#ef4444'); dBox(x - 6, y + b - 2, 12, 3, '#fff'); dLine('#1f2937', 1.5, x, y + b - 7, x, y + b - 13); },
        coral(x, y, k) { const c = k > 0.5 ? 'rgba(244,114,182,.55)' : 'rgba(251,146,60,.55)'; for (const d of [-8, -2, 5, 10]) { dLine(c, 3, x, y + 6, x + d, y - 4 - (d & 5)); dEll(x + d, y - 4 - (d & 5), 2.5, 2.5, c); } },
        fern(x, y, k) { for (let i = -3; i <= 3; i++) dEll(x + i * 4, y - 6 + Math.abs(i), 9, 2.2, i & 1 ? '#2f7f43' : '#4d9a3f', i * 0.4 - (i < 0 ? -1.2 : 1.2)); },
        hay(x, y) { dEll(x, y + 7, 14, 4, 'rgba(0,0,0,.2)'); dEll(x, y, 12, 9, '#e3b341'); dEll(x, y, 7, 5, '#c8952c'); dEll(x, y, 3, 2, '#e3b341'); },
        bench(x, y) { dBox(x - 14, y - 2, 28, 5, '#a9743f'); dBox(x - 14, y - 11, 28, 4, '#8a5a32'); for (const d of [-12, 9]) dBox(x + d, y - 11, 3, 19, '#5c3a21'); },
        fence(x, y) { dBox(x - 18, y - 7, 36, 2.5, '#c99a62'); dBox(x - 18, y - 1, 36, 2.5, '#c99a62'); for (let d = -18; d <= 16; d += 11) dBox(x + d, y - 12, 4, 17, '#8a5a32'); },
        sign(x, y) { dBox(x - 1.5, y - 14, 3, 18, '#5c3a21'); dBox(x - 12, y - 23, 22, 9, '#c99a62'); dTri('#c99a62', x + 10, y - 23, x + 16, y - 18.5, x + 10, y - 14); dLine('#5c3a21', 1.5, x - 8, y - 18.5, x + 7, y - 18.5); },
        well(x, y) { dEll(x, y, 14, 9, '#94a3b8'); dEll(x, y - 1, 9, 5, '#0c4a6e'); for (const d of [-12, 10]) dBox(x + d, y - 26, 3, 26, '#5c3a21'); dTri('#b91c1c', x - 18, y - 24, x, y - 38, x + 18, y - 24); },
        tent(x, y, k) { dEll(x, y + 2, 24, 6, 'rgba(0,0,0,.2)'); dTri(k > 0.5 ? '#0d9488' : '#d97706', x - 22, y + 2, x, y - 26, x + 22, y + 2); dTri('#1f2937', x - 8, y + 2, x, y - 14, x + 8, y + 2); },
        rack(x, y) { for (const d of [-16, 14]) dBox(x + d, y - 18, 3, 22, '#5c3a21'); dLine('#8a5a32', 2, x - 17, y - 17, x + 18, y - 17); for (const d of [-9, 0, 9]) { dEll(x + d, y - 9, 3, 6, '#94a3b8'); dTri('#64748b', x + d, y - 4, x + d - 3, y, x + d + 3, y); } },
        chest(x, y, k, t) { dBox(x - 10, y - 6, 20, 12, '#8a5a32'); dEll(x, y - 6, 10, 5, '#a9743f'); dBox(x - 2, y - 6, 4, 6, '#fbbf24'); dEll(x + 7, y - 10, 1.5 + Math.sin(t * 3 + k * 9), 1.5, '#fef9c3'); },
        anchor(x, y) { dLine('#475569', 3, x, y - 16, x, y + 4); dLine('#475569', 3, x - 7, y - 10, x + 7, y - 10); dLine('#475569', 3, x - 10, y - 3, x - 6, y + 4, x, y + 5, x + 6, y + 4, x + 10, y - 3); },
        castle(x, y) { dBox(x - 13, y - 6, 26, 10, '#e6bf6d'); for (const d of [-13, -3, 7]) dBox(x + d, y - 14, 6, 9, '#d9ad55'); dLine('#5c3a21', 1, x, y - 14, x, y - 23); dTri('#ef4444', x, y - 23, x + 8, y - 20, x, y - 18); },
        // latające / chodzące
        frog(x, y, k, t) { const h = Math.max(0, Math.sin(t * 2 + k * 30) - 0.8) * 50; dEll(x, y - h, 6, 4.5, '#65a30d'); for (const s of [-3, 3]) { dEll(x + s, y - h - 4, 2, 2, '#d9f99d'); dEll(x + s, y - h - 4, 0.8, 0.8, '#111'); } },
        duck(x, y, k, t) { const d = Math.cos(t * 0.3 + k * 9), px = x + Math.sin(t * 0.3 + k * 9) * 28, s = d > 0 ? 1 : -1; dEll(px, y + 3, 12, 3, 'rgba(255,255,255,.3)'); dEll(px, y, 8, 5, '#f8fafc'); dEll(px + s * 6, y - 6, 4, 4, k > 0.5 ? '#15803d' : '#f8fafc'); dTri('#f59e0b', px + s * 9, y - 7, px + s * 14, y - 5, px + s * 9, y - 4); },
        chicken(x, y, k, t) { const px = x + Math.sin(t * 0.5 + k * 9) * 14, p = Math.sin(t * 6 + k * 9) > 0.6 ? 4 : 0; dLine('#d97706', 1, px - 2, y, px - 2, y + 5); dLine('#d97706', 1, px + 2, y, px + 2, y + 5); dEll(px, y - 2, 6, 5, '#fff7ed'); dEll(px + 5, y - 7 + p, 3, 3, '#fff7ed'); dEll(px + 5, y - 10 + p, 2, 1.5, '#dc2626'); },
        jelly(x, y, k, t) { const b = Math.sin(t * 1.4 + k * 9) * 4; dEll(x, y + b, 7, 5, 'rgba(249,168,212,.6)'); for (const d of [-4, 0, 4]) dLine('rgba(249,168,212,.5)', 1, x + d, y + b + 3, x + d + Math.sin(t * 3 + d) * 2, y + b + 13); },
        dolphin(x, y, k, t) { const c = (t * 0.18 + k) % 1; if (c > 0.2) return; const f = c / 0.2, px = x + f * 60 - 30, py = y - Math.sin(f * Math.PI) * 30, a = (f - 0.5) * 1.6; dEll(px, py, 15, 5, '#64748b', a); dTri('#475569', px - 3, py - 3, px + 1, py - 12, px + 5, py - 3); dEll(x + (f < 0.5 ? -30 : 30), y, 9, 3, 'rgba(255,255,255,.5)'); },
        butterfly(x, y, k, t) { const px = x + Math.sin(t * 0.7 + k * 20) * 22, py = y - 16 + Math.cos(t * 1.1 + k * 9) * 12, f = 1 + Math.abs(Math.sin(t * 9 + k)) * 3; const c = k > 0.5 ? '#fbbf24' : '#a78bfa'; dEll(px - f, py, f, 3.5, c); dEll(px + f, py, f, 3.5, c); },
        dragonfly(x, y, k, t) { const px = x + Math.sin(t * 1.3 + k * 9) * 30, py = y - 12 + Math.sin(t * 2.6 + k) * 8; dLine('#0e7490', 2, px - 6, py, px + 5, py); dEll(px, py - 3, 2, 4, 'rgba(224,242,254,.8)', 0.5); dEll(px, py + 3, 2, 4, 'rgba(224,242,254,.8)', -0.5); },
        firefly(x, y, k, t, n) { if (n < 0.25) return; const px = x + Math.sin(t * 0.6 + k * 30) * 18, py = y - 14 + Math.cos(t * 0.9 + k * 17) * 14, a = n * (0.5 + 0.5 * Math.sin(t * 3 + k * 40)); dEll(px, py, 5, 5, `rgba(190,242,100,${a * 0.3})`); dEll(px, py, 1.6, 1.6, `rgba(254,249,195,${a})`); },
        crab(x, y, k, t) { const px = x + Math.sin(t * 0.8 + k * 9) * 16; for (const s of [-1, 1]) { dLine('#c2410c', 1.5, px, y, px + s * 8, y + 4); dEll(px + s * 8, y - 3, 2.5, 2.5, '#ea580c'); dBox(px + s * 2 - 1, y - 6, 2, 2, '#111827'); } dEll(px, y, 6, 4, '#ea580c'); },
      };
      const DECOR_FLYING = ['butterfly', 'dragonfly', 'firefly', 'crab', 'frog', 'duck', 'chicken', 'jelly', 'dolphin'];

      function getDecor() {
        if (decorCache) return decorCache;
        let seed = 1234;
        const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const list = [];
        const wet = (x, y) => getWaterAt(x, y);
        const clear = (x, y) => !NPCS.some((n) => Math.hypot(n.x - x, n.y - y) < 55) &&
          !VILLAGE_PROPS.some((p) => Math.hypot(p.x - x, p.y - y) < 48) &&
          !DECOR_HOUSES.some((h) => Math.abs(h.x - x) < h.w * 0.6 + 12 && Math.abs(h.y - y) < h.h * 0.6 + 14);
        // where: 'land' | 'water'; area: prostokąt w kafelkach [c1, r1, c2, r2]
        const scatter = (type, count, [c1, r1, c2, r2], where = 'land', gap = 26) => {
          // roślinność przerzedzona: 0.15 = zostaje 15%
          if (['reed', 'lily', 'flowers', 'bush', 'fern', 'shroom', 'cactus', 'palm', 'coral'].includes(type)) count = Math.ceil(count * 0.15);
          for (let i = 0, done = 0; i < count * 30 && done < count; i++) {
            const x = (c1 + rnd() * (c2 - c1)) * TILE, y = (r1 + rnd() * (r2 - r1)) * TILE;
            const inWater = [[0, 0], [12, 0], [-12, 0], [0, 10], [0, -10]].map(([a, b]) => !!wet(x + a, y + b));
            if (where === 'water' ? !inWater.every(Boolean) : inWater.some(Boolean)) continue;
            if (!clear(x, y) || list.some((o) => Math.hypot(o.x - x, o.y - y) < gap)) continue;
            list.push({ type, x, y, k: rnd() });
            done++;
          }
        };
        // brzeg jeziora i stawów: pierścień dookoła wody
        const L = LAKE_CENTER;
        const lakeBox = [L.col - 7, L.row - 7, L.col + 7, L.row + 7];
        scatter('reed', 30, lakeBox.map((v, i) => v + [1, 1, -1, -1][i]), 'land');
        scatter('lily', 18, lakeBox, 'water');
        scatter('rock', 8, lakeBox); scatter('flowers', 14, lakeBox);
        scatter('dragonfly', 6, lakeBox, 'water'); scatter('campfire', 1, lakeBox); scatter('barrel', 2, lakeBox);
        // wioska i łąki
        for (const [t, n] of [['flowers', 30], ['bush', 16], ['barrel', 5], ['lamp', 7], ['butterfly', 10]]) scatter(t, n, [1, 1, 13, 33]);
        for (const [t, n] of [['flowers', 16], ['bush', 10], ['rock', 6], ['butterfly', 5]]) scatter(t, n, [14, 11, 35, 23]);
        // bagno
        const sw = [-29.5, 12.2, -10, 21.4];
        for (const [t, n] of [['reed', 34], ['shroom', 16], ['log', 6], ['stump', 7], ['firefly', 18]]) scatter(t, n, sw);
        scatter('lily', 20, sw, 'water');
        // kanion
        const ca = [104.5, 23.8, 124, 32.8];
        for (const [t, n] of [['rock', 18], ['cactus', 14], ['bones', 4], ['crystal', 12], ['campfire', 1]]) scatter(t, n, ca, 'land', 30);
        // plaża
        const beach = [SEA_START_COL - 2.3, 1, SEA_START_COL - 0.3, 33];
        for (const [t, n] of [['shell', 24], ['star', 10], ['crab', 7], ['palm', 7], ['umbrella', 4]]) scatter(t, n, beach, 'land', 24);
        // morze
        const sea = [SEA_START_COL + 1, 1, COLS - 2, 33];
        scatter('buoy', 14, sea, 'water', 120); scatter('coral', 40, sea, 'water', 60); scatter('rock', 12, sea, 'water', 90);
        // wyspy
        for (const I of [ISLET, ENCHANT_ISLE]) {
          const box = [I.col - I.rx, I.row - I.ry, I.col + I.rx, I.row + I.ry];
          for (const [t, n] of [['palm', 5], ['shell', 8], ['star', 4], ['crab', 3], ['crystal', 4], ['bush', 5], ['firefly', 6]]) scatter(t, n, box, 'land', 30);
        }
        // druga warstwa: większe rekwizyty i zwierzaki
        for (const [area, items] of [
          [lakeBox, [['duck', 6, 'water'], ['frog', 8], ['fern', 12], ['bench', 3], ['tent', 2], ['rack', 2], ['sign', 2]]],
          [[1, 1, 13, 33], [['chicken', 9], ['hay', 7], ['fence', 9], ['bench', 4], ['well', 2], ['sign', 4], ['flowers', 25]]],
          [[14, 11, 35, 23], [['fern', 14], ['hay', 4], ['tent', 2], ['flowers', 18]]],
          [sw, [['fern', 25], ['frog', 14], ['shroom', 12], ['chest', 1]]],
          [ca, [['tent', 2], ['chest', 3], ['bones', 4], ['barrel', 3], ['sign', 2], ['crystal', 10]]],
          [beach, [['castle', 4], ['anchor', 3], ['rack', 2], ['chest', 2], ['log', 4], ['shell', 14]]],
          [sea, [['jelly', 18, 'water'], ['dolphin', 8, 'water'], ['duck', 5, 'water']]],
        ]) for (const [t, n, where] of items) scatter(t, n, area, where || 'land', 30);
        // latarenki wzdłuż pomostu morskiego
        for (let c = SEA_PIER.colStart + 1; c < SEA_PIER.colEnd; c += 3) list.push({ type: 'lamp', x: c * TILE, y: (SEA_PIER.row - 0.5) * TILE, k: rnd() });
        decorCache = list.sort((a, b) => a.y - b.y);
        return decorCache;
      }

      function drawDecor(nowSec, nightFactor, inView, flying) {
        ctx.save();
        for (const d of getDecor()) {
          if (DECOR_FLYING.includes(d.type) !== flying || !inView(d.x, d.y, 50)) continue;
          DECOR[d.type](d.x, d.y, d.k, nowSec, nightFactor);
        }
        ctx.restore();
      }

