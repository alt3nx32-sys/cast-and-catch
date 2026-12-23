      // Czteroramienna gwiazdka (błysk).
      function drawSparkle(x, y, r) {
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.quadraticCurveTo(x, y, x, y + r);
        ctx.quadraticCurveTo(x, y, x - r, y);
        ctx.quadraticCurveTo(x, y, x, y - r);
        ctx.fill();
      }

      // Lśniące Niebo: złota poświata, migoczące gwiazdki i spadająca gwiazda.
      function drawShinySky(w, h, nowSec) {
        const r = Math.hypot(w, h) / 2;
        ctx.save();
        const g = ctx.createRadialGradient(w / 2, h / 2, r * 0.35, w / 2, h / 2, r);
        g.addColorStop(0, 'rgba(253, 230, 138, 0)');
        g.addColorStop(1, 'rgba(253, 230, 138, 0.3)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        const colors = ['#ffffff', '#fde68a', '#a5f3fc', '#f9a8d4'];
        for (let i = 0; i < 36; i++) {
          const x = ((i * 0.6180339) % 1) * w;
          const y = ((i * 0.7548776 + 0.13) % 1) * h;
          const blink = Math.pow(Math.max(0, Math.sin(nowSec * 2 + i * 2.4)), 3);
          if (blink < 0.05) continue;
          ctx.globalAlpha = blink * 0.8;
          ctx.fillStyle = colors[i % colors.length];
          drawSparkle(x, y, (3 + (i % 4) * 1.6) * blink);
        }
        const cycle = nowSec % 4;
        if (cycle < 0.8) {
          const p = cycle / 0.8;
          const sx = w * (0.2 + ((Math.floor(nowSec / 4) * 0.37) % 0.7)) - p * w * 0.2;
          const sy = h * 0.08 + p * h * 0.25;
          ctx.globalAlpha = 1 - p;
          ctx.strokeStyle = '#fef9c3';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + 46, sy - 30);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          drawSparkle(sx, sy, 8);
        }
        ctx.restore();
      }

      // Gniew Otchłani: pulsujący mrok na brzegach, wir nad ekranem i zielone pęknięcia.
      function drawWrathAbyss(w, h, nowSec) {
        const r = Math.hypot(w, h) / 2;
        const pulse = Math.sin(nowSec * 1.6) * 0.04;
        ctx.save();
        const g = ctx.createRadialGradient(w / 2, h / 2, r * (0.3 + pulse), w / 2, h / 2, r);
        g.addColorStop(0, 'rgba(2, 20, 12, 0)');
        g.addColorStop(0.65, 'rgba(4, 60, 32, 0.38)');
        g.addColorStop(1, 'rgba(0, 10, 6, 0.85)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.lineWidth = 3;
        for (let i = 0; i < 6; i++) {
          const a = nowSec * 0.18 + (i * Math.PI) / 3;
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.13)';
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, r * (0.62 + (i % 3) * 0.12), a, a + 0.7);
          ctx.stroke();
        }
        const cycle = nowSec % 6;
        if (cycle < 0.45) { // łagodny błysk co 6 s
          ctx.strokeStyle = `rgba(134, 239, 172, ${(0.55 * (1 - cycle / 0.45)).toFixed(2)})`;
          ctx.lineWidth = 2;
          const seed = Math.floor(nowSec / 6);
          let px = w * (0.15 + ((seed * 0.37) % 0.7));
          let py = 0;
          ctx.beginPath();
          ctx.moveTo(px, py);
          for (let i = 1; i <= 7; i++) {
            px += Math.sin(seed * 9 + i * 4.3) * 34;
            py += h * 0.07;
            ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      function drawWorld(nowSec) {
        const w = stageWrap.clientWidth;
        const h = stageWrap.clientHeight;
        const worldW = COLS * TILE;
        const worldH = ROWS * TILE;
        const nightFactor = getNightFactor(state.dayTime);
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.scale(VIEW_ZOOM, VIEW_ZOOM);
        ctx.translate(-cam.x, -cam.y);

        // Culling: rysujemy tylko to, co mieści się w kadrze (z zapasem na duże obiekty)
        const viewR = cam.x + w / VIEW_ZOOM;
        const viewB = cam.y + h / VIEW_ZOOM;
        const inView = (px, py, m = 80) => px > cam.x - m && px < viewR + m && py > cam.y - m && py < viewB + m;

        drawMainIsland(nowSec);
        drawTufts(getScenery().land, inView);

        const seaX = SEA_START_COL * TILE;
        ctx.fillStyle = '#f4d58d';
        ctx.fillRect(seaX - 2.6 * TILE, 0, 2.6 * TILE, worldH);
        ctx.fillStyle = '#1590d1';
        ctx.fillRect(seaX, 0, worldW - seaX, worldH);

        // --- Wyspa Run: płycizna, piasek, trawa, dok i plac z runami ---
        {
          const I = ENCHANT_ISLE;
          const icx = I.col * TILE;
          const icy = I.row * TILE;
          const plazaY = icy - 0.2 * TILE;
          ctx.fillStyle = 'rgba(125, 211, 252, 0.30)';
          ctx.beginPath();
          blobPath(icx, icy, (I.rx + 0.55) * TILE, (I.ry + 0.5) * TILE, 2.6);
          ctx.fill();
          ctx.fillStyle = '#f4d58d';
          ctx.beginPath();
          blobPath(icx, icy, I.rx * TILE, I.ry * TILE, 2.6);
          ctx.fill();
          ctx.fillStyle = '#3e9a55';
          ctx.beginPath();
          blobPath(icx, icy, (I.rx - 0.85) * TILE, (I.ry - 0.7) * TILE, 2.6);
          ctx.fill();
          {
            const x0 = I.dock.colStart * TILE, x1 = I.dock.colEnd * TILE;
            const y0 = (I.dock.row - I.dock.half) * TILE, hh = I.dock.half * 2 * TILE;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
            ctx.fillRect(x0, y0 + 5, x1 - x0, hh);
            ctx.fillStyle = '#4a2e1b';
            for (let px = x0 + 2; px < x1 - 20; px += 26) { ctx.fillRect(px, y0 - 4, 5, 8); ctx.fillRect(px, y0 + hh - 2, 5, 10); }
            ctx.fillStyle = '#8a5a32';
            ctx.fillRect(x0, y0, x1 - x0, hh);
            ctx.fillStyle = '#5c3a21';
            for (let px = x0 + 9; px < x1; px += 9) ctx.fillRect(px, y0, 1.5, hh);
          }
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.ellipse(icx, plazaY, 2.9 * TILE, 2.1 * TILE, 0, 0, Math.PI * 2);
          ctx.fill();
          for (const rr of [2.7, 2.1, 1.4]) {
            ctx.strokeStyle = `rgba(192, 132, 252, ${(0.35 + 0.2 * Math.sin(nowSec * 1.4 + rr)).toFixed(3)})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(icx, plazaY, rr * TILE, rr * 0.72 * TILE, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2 + nowSec * 0.15;
            ctx.fillStyle = `rgba(216, 180, 254, ${(0.5 + 0.3 * Math.sin(nowSec * 2 + k)).toFixed(3)})`;
            ctx.fillRect(icx + Math.cos(a) * 2.45 * TILE - 1.5, plazaY + Math.sin(a) * 1.75 * TILE - 1.5, 3, 3);
          }
        }

        // --- Wyspa Zgasłej Latarni: płycizna, piasek, mchy i ścieżka do latarni ---
        {
          const S = ISLET;
          const scx = S.col * TILE;
          const scy = S.row * TILE;
          ctx.fillStyle = 'rgba(125, 211, 252, 0.26)';
          ctx.beginPath();
          blobPath(scx, scy, (S.rx + 0.6) * TILE, (S.ry + 0.55) * TILE, 5.1);
          ctx.fill();
          ctx.fillStyle = '#f4d58d';
          ctx.beginPath();
          blobPath(scx, scy, S.rx * TILE, S.ry * TILE, 5.1);
          ctx.fill();
          ctx.fillStyle = '#46a552';
          ctx.beginPath();
          blobPath(scx, scy - 0.1 * TILE, (S.rx - 0.8) * TILE, (S.ry - 0.65) * TILE, 5.1);
          ctx.fill();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(79.0 * TILE + LAMP_DX, 18.8 * TILE + LAMP_DY);
          ctx.lineTo(83.5 * TILE + LAMP_DX, 19.3 * TILE + LAMP_DY);
          ctx.lineTo(88.6 * TILE + LAMP_DX, 15.0 * TILE + LAMP_DY);
          ctx.stroke();
          // blade światło zgasłej latarni (pulsuje, mocniej nocą)
          const dimGlow = 0.08 + 0.05 * Math.sin(nowSec * 0.9) + nightFactor * 0.12;
          ctx.fillStyle = `rgba(253, 230, 138, ${dimGlow.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(89.0 * TILE + LAMP_DX, 12.9 * TILE + LAMP_DY, 1.5 * TILE, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = '#f4d58d';
        ctx.beginPath();
        ctx.arc(LAKE_CENTER.col * TILE, LAKE_CENTER.row * TILE, LAKE_CENTER.sandRadius * TILE, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#29b0e0';
        ctx.beginPath();
        ctx.arc(LAKE_CENTER.col * TILE, LAKE_CENTER.row * TILE, LAKE_CENTER.waterRadius * TILE, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#c58f56';
        ctx.lineWidth = 22;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(7.4 * TILE, 12.6 * TILE);
        ctx.lineTo(11.4 * TILE, 12.6 * TILE);
        ctx.lineTo(12.2 * TILE, 16.5 * TILE);
        ctx.lineTo(8.2 * TILE, 21.4 * TILE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(12 * TILE, 14.5 * TILE);
        ctx.lineTo(15.2 * TILE, 9.2 * TILE);
        ctx.lineTo(18 * TILE, 5.8 * TILE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(13.5 * TILE, 20.2 * TILE);
        ctx.lineTo(17.5 * TILE, 25.0 * TILE);
        ctx.lineTo(17.5 * TILE, 29.0 * TILE);
        ctx.stroke();

        drawIsleBases();
        ctx.fillStyle = '#2f6b4a';
        ctx.strokeStyle = 'rgba(132, 204, 22, 0.25)';
        ctx.lineWidth = 2;
        ctx.fillStyle = '#365314';
        ctx.beginPath();
        ctx.ellipse(SWAMP_POOL.col * TILE, SWAMP_POOL.row * TILE, SWAMP_POOL.rx * TILE, SWAMP_POOL.ry * TILE, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1a2e05';
        ctx.beginPath();
        ctx.ellipse(SWAMP_POOL.col * TILE, SWAMP_POOL.row * TILE, (SWAMP_POOL.rx - 0.65) * TILE, (SWAMP_POOL.ry - 0.5) * TILE, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(SWAMP_PIER.colStart * TILE, (SWAMP_PIER.row - 0.5) * TILE + 2, (SWAMP_PIER.colEnd - SWAMP_PIER.colStart + 0.9) * TILE, TILE - 4);

        ctx.fillStyle = '#3b3f73';
        ctx.fillRect(CANYON_ZONE.x, CANYON_ZONE.y, CANYON_ZONE.w, CANYON_ZONE.h);
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.28)';
        ctx.lineWidth = 2;
        ctx.strokeRect(CANYON_ZONE.x + 2, CANYON_ZONE.y + 2, CANYON_ZONE.w - 4, CANYON_ZONE.h - 4);
        ctx.fillStyle = '#0e7490';
        ctx.beginPath();
        ctx.ellipse(CANYON_POOL.col * TILE, CANYON_POOL.row * TILE, CANYON_POOL.rx * TILE, CANYON_POOL.ry * TILE, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.fillRect(CANYON_PIER.colStart * TILE, (CANYON_PIER.row - 0.5) * TILE + 2, (CANYON_PIER.colEnd - CANYON_PIER.colStart + 0.9) * TILE, TILE - 4);

        ctx.fillStyle = '#7c4d2b';
        ctx.fillRect(SEA_PIER.colStart * TILE, (SEA_PIER.row - 0.4) * TILE, (SEA_PIER.colEnd - SEA_PIER.colStart + 0.9) * TILE, TILE * 0.8);

        drawTufts(getScenery().isles.filter((p) => isOnIslet(p.x, p.y)), inView);
        drawWaves(nowSec, inView);

        drawGateBarrier(seaX - 2.6 * TILE, 8 * TILE, 14, 18 * TILE, 'sea');

        drawDecor(nowSec, nightFactor, inView, false);
        drawPortals(nowSec);

        for (const p of VILLAGE_PROPS) {
          if (!inView(p.x, p.y, p.kind === 'lighthouse' ? 220 : 80)) continue;
          if (p.kind === 'stall') {
            ctx.fillStyle = '#7c4d2b';
            ctx.fillRect(p.x - 22, p.y - 4, 44, 18);
            ctx.fillStyle = p.accent;
            ctx.fillRect(p.x - 24, p.y - 14, 48, 10);
          } else if (p.kind === 'rod_rack') {
            ctx.fillStyle = '#5c3a21';
            ctx.fillRect(p.x - 20, p.y - 10, 40, 16);
          } else if (p.kind === 'cottage' || p.kind === 'workshop') {
            ctx.fillStyle = p.wall;
            ctx.fillRect(p.x - 28, p.y - 12, 56, 30);
            ctx.fillStyle = p.roof;
            ctx.fillRect(p.x - 31, p.y - 22, 62, 14);
          } else if (p.kind === 'bush') {
            ctx.fillStyle = '#166534';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === 'reed') {
            ctx.strokeStyle = '#65a30d';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y + 6);
            ctx.lineTo(p.x + Math.sin(nowSec * 2 + p.x) * 2, p.y - 8);
            ctx.stroke();
          } else if (p.kind === 'lily') {
            ctx.fillStyle = '#4d7c0f';
            ctx.beginPath();
            ctx.arc(p.x, p.y, 7, 0.25, Math.PI * 1.9);
            ctx.fill();
            ctx.fillStyle = '#f472b6';
            ctx.beginPath();
            ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === 'mushroom') {
            ctx.fillStyle = '#fef3c7';
            ctx.fillRect(p.x - 1.5, p.y, 3, 5);
            ctx.fillStyle = '#a3e635';
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4.5, Math.PI, 0);
            ctx.fill();
          } else if (p.kind === 'log') {
            ctx.fillStyle = '#451a03';
            ctx.fillRect(p.x - 14, p.y - 4, 28, 8);
          } else if (p.kind === 'crystal') {
            const s = p.s || 1;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(p.x - 6 * s, p.y + 4 * s);
            ctx.lineTo(p.x, p.y - 11 * s);
            ctx.lineTo(p.x + 6 * s, p.y + 4 * s);
            ctx.closePath();
            ctx.fill();
          } else if (p.kind === 'cart') {
            ctx.fillStyle = '#334155';
            ctx.fillRect(p.x - 12, p.y - 7, 24, 14);
            ctx.fillStyle = '#22d3ee';
            ctx.fillRect(p.x - 5, p.y - 4, 10, 6);
          } else if (p.kind === 'rock') {
            ctx.fillStyle = '#475569';
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, 10, 6, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === 'barrel') {
            ctx.fillStyle = '#92400e';
            ctx.beginPath();
            ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === 'lantern') {
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(p.x, p.y - 6, 4, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === 'lighthouse') {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
            ctx.beginPath();
            ctx.ellipse(p.x + 6, p.y + 11, 16, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(p.x - 10, p.y + 10);
            ctx.lineTo(p.x - 6, p.y - 30);
            ctx.lineTo(p.x + 6, p.y - 30);
            ctx.lineTo(p.x + 10, p.y + 10);
            ctx.closePath();
            ctx.clip();
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(p.x - 12, p.y - 32, 24, 46);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(p.x - 12, p.y - 24, 24, 8);
            ctx.fillRect(p.x - 12, p.y - 6, 24, 8);
            ctx.restore();
            ctx.fillStyle = '#facc15';
            ctx.fillRect(p.x - 7, p.y - 39, 14, 9);
            ctx.fillStyle = '#7f1d1d';
            ctx.beginPath();
            ctx.moveTo(p.x - 9, p.y - 39);
            ctx.lineTo(p.x, p.y - 47);
            ctx.lineTo(p.x + 9, p.y - 39);
            ctx.closePath();
            ctx.fill();
            if (nightFactor > 0.12) {
              const beamA = Math.min(1, nightFactor * 2);
              ctx.save();
              ctx.translate(p.x, p.y - 34);
              ctx.rotate(nowSec * 0.9);
              for (let side = 0; side < 2; side++) {
                ctx.fillStyle = `rgba(254, 240, 138, ${(0.22 * beamA).toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(170, -18);
                ctx.lineTo(170, 18);
                ctx.closePath();
                ctx.fill();
                ctx.rotate(Math.PI);
              }
              ctx.restore();
              ctx.fillStyle = `rgba(253, 224, 71, ${(0.5 * beamA).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(p.x, p.y - 34, 7, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (p.kind === 'net_rack') {
            ctx.fillStyle = '#5c3a21';
            ctx.fillRect(p.x - 20, p.y - 14, 4, 24);
            ctx.fillRect(p.x + 16, p.y - 14, 4, 24);
            ctx.fillRect(p.x - 20, p.y - 14, 40, 3);
            ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
            ctx.fillRect(p.x - 16, p.y - 11, 32, 18);
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            for (let gx = -16; gx <= 16; gx += 6) { ctx.moveTo(p.x + gx, p.y - 11); ctx.lineTo(p.x + gx, p.y + 7); }
            for (let gy = -11; gy <= 7; gy += 6) { ctx.moveTo(p.x - 16, p.y + gy); ctx.lineTo(p.x + 16, p.y + gy); }
            ctx.stroke();
          } else if (p.kind === 'umbrella') {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
            ctx.beginPath();
            ctx.ellipse(p.x + 5, p.y + 6, 14, 8, 0, 0, Math.PI * 2);
            ctx.fill();
            for (let i = 0; i < 6; i++) {
              ctx.fillStyle = i % 2 === 0 ? p.color : '#f8fafc';
              ctx.beginPath();
              ctx.moveTo(p.x, p.y - 4);
              ctx.arc(p.x, p.y - 4, 13, (i / 6) * Math.PI * 2, ((i + 1) / 6) * Math.PI * 2);
              ctx.closePath();
              ctx.fill();
            }
            ctx.fillStyle = '#334155';
            ctx.beginPath();
            ctx.arc(p.x, p.y - 4, 1.6, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === 'campfire') {
            ctx.fillStyle = 'rgba(251, 146, 60, ' + (0.16 + Math.sin(nowSec * 7) * 0.05).toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 2.2;
            for (let i = 0; i < 8; i++) {
              const a = (i / 8) * Math.PI * 2;
              ctx.beginPath();
              ctx.arc(p.x + Math.cos(a) * 9, p.y + Math.sin(a) * 6, 2.2, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(p.x - 7, p.y + 3); ctx.lineTo(p.x + 7, p.y - 3);
            ctx.moveTo(p.x - 7, p.y - 3); ctx.lineTo(p.x + 7, p.y + 3);
            ctx.stroke();
            const flick = Math.sin(nowSec * 11 + p.x) * 1.6;
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.ellipse(p.x, p.y - 4 + flick * 0.3, 5, 8 + flick, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.ellipse(p.x, p.y - 3, 2.6, 5 + flick * 0.5, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === 'driftwood') {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(((p.x * 0.017) % 1) * 1.6 - 0.8);
            ctx.fillStyle = '#a8a29e';
            ctx.fillRect(-12, -3, 24, 6);
            ctx.fillStyle = '#78716c';
            ctx.fillRect(-12, 0, 24, 3);
            ctx.restore();
          } else if (p.kind === 'beached_boat') {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(0.55);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
            ctx.beginPath();
            ctx.ellipse(2, 5, 26, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#9a3412';
            ctx.beginPath();
            ctx.moveTo(-22, -9); ctx.lineTo(14, -9);
            ctx.quadraticCurveTo(28, 0, 14, 9);
            ctx.lineTo(-22, 9);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#431407';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.fillStyle = '#fed7aa';
            ctx.fillRect(-18, -5, 30, 10);
            ctx.strokeStyle = '#7c2d12';
            ctx.beginPath();
            ctx.moveTo(-8, -5); ctx.lineTo(-8, 5);
            ctx.moveTo(2, -5); ctx.lineTo(2, 5);
            ctx.stroke();
            ctx.restore();
          } else if (p.kind === 'shell') {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 3.4, Math.PI, 0);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(120, 53, 15, 0.45)';
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 2, p.y - 3);
            ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 3.4);
            ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 2, p.y - 3);
            ctx.stroke();
          } else if (p.kind === 'altar') {
            const glow = 0.5 + 0.5 * Math.sin(nowSec * 1.8);
            ctx.fillStyle = `rgba(192, 132, 252, ${(0.16 + 0.12 * glow).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 36 + glow * 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            ctx.beginPath();
            ctx.ellipse(p.x + 3, p.y + 12, 22, 7, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#475569';
            ctx.fillRect(p.x - 19, p.y - 1, 38, 14);
            ctx.fillStyle = '#64748b';
            ctx.fillRect(p.x - 14, p.y - 8, 28, 9);
            ctx.strokeStyle = `rgba(216, 180, 254, ${(0.55 + 0.3 * glow).toFixed(3)})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(p.x - 11, p.y + 5); ctx.lineTo(p.x - 6, p.y + 9); ctx.lineTo(p.x - 1, p.y + 5);
            ctx.moveTo(p.x + 2, p.y + 9); ctx.lineTo(p.x + 7, p.y + 5); ctx.lineTo(p.x + 12, p.y + 9);
            ctx.stroke();
            const bob = Math.sin(nowSec * 1.6) * 2.5;
            ctx.fillStyle = '#e879f9';
            ctx.beginPath();
            ctx.moveTo(p.x, p.y - 28 + bob);
            ctx.lineTo(p.x + 7, p.y - 17 + bob);
            ctx.lineTo(p.x, p.y - 9 + bob);
            ctx.lineTo(p.x - 7, p.y - 17 + bob);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(245, 208, 254, 0.85)';
            ctx.beginPath();
            ctx.moveTo(p.x, p.y - 28 + bob);
            ctx.lineTo(p.x + 3, p.y - 18 + bob);
            ctx.lineTo(p.x, p.y - 16 + bob);
            ctx.closePath();
            ctx.fill();
            for (let i = 0; i < 8; i++) {
              const ph = (nowSec * 0.35 + i / 8) % 1;
              ctx.fillStyle = `rgba(233, 213, 255, ${(1 - ph).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(p.x + Math.sin(i * 2.1) * 20, p.y - 10 - ph * 42, 1.5, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (p.kind === 'standing_stone') {
            const pulse = 0.5 + 0.5 * Math.sin(nowSec * 1.5 + p.x * 0.07);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
            ctx.beginPath();
            ctx.ellipse(p.x + 3, p.y + 9, 8, 3, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#64748b';
            ctx.beginPath();
            ctx.moveTo(p.x - 6, p.y + 9);
            ctx.lineTo(p.x - 4, p.y - 17);
            ctx.lineTo(p.x + 1, p.y - 21);
            ctx.lineTo(p.x + 5, p.y - 16);
            ctx.lineTo(p.x + 6, p.y + 9);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = `rgba(103, 232, 249, ${(0.45 + 0.5 * pulse).toFixed(3)})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y - 14); ctx.lineTo(p.x, p.y - 4);
            ctx.moveTo(p.x - 2.5, p.y - 9); ctx.lineTo(p.x + 2.5, p.y - 9);
            ctx.stroke();
          } else if (p.kind === 'palm') {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
            ctx.beginPath();
            ctx.ellipse(p.x + 4, p.y + 5, 12, 4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y + 4);
            ctx.quadraticCurveTo(p.x + 5, p.y - 12, p.x + 2, p.y - 24);
            ctx.stroke();
            ctx.strokeStyle = '#16a34a';
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * Math.PI * 2 + Math.sin(nowSec * 0.9 + p.x * 0.05) * 0.08;
              ctx.beginPath();
              ctx.moveTo(p.x + 2, p.y - 24);
              ctx.lineTo(p.x + 2 + Math.cos(a) * 13, p.y - 24 + Math.sin(a) * 8 + 3);
              ctx.stroke();
            }
          } else if (p.kind === 'wreck') {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.beginPath();
            ctx.ellipse(p.x, p.y + 6, 40 + Math.sin(nowSec * 1.2) * 2, 15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(-0.22);
            ctx.fillStyle = '#5b3a22';
            ctx.beginPath();
            ctx.moveTo(-34, 6);
            ctx.quadraticCurveTo(-30, -14, -6, -12);
            ctx.lineTo(14, -6);
            ctx.lineTo(30, -16);
            ctx.lineTo(34, 8);
            ctx.quadraticCurveTo(0, 20, -34, 6);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#2b1b10';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            for (let rx = -26; rx <= 24; rx += 10) { ctx.moveTo(rx, -9); ctx.lineTo(rx + 2, 10); }
            ctx.stroke();
            ctx.strokeStyle = '#3f2a1a';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(4, -10); ctx.lineTo(11, -38);
            ctx.stroke();
            ctx.fillStyle = 'rgba(209, 213, 219, 0.5)';
            ctx.beginPath();
            ctx.moveTo(11, -36); ctx.lineTo(25, -30 + Math.sin(nowSec * 1.5) * 2); ctx.lineTo(10, -20);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
            if (nightFactor > 0.35) {
              ctx.fillStyle = `rgba(103, 232, 249, ${(0.1 + 0.08 * Math.sin(nowSec * 2)).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(p.x, p.y - 8, 30, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (p.kind === 'buoy') {
            const bob = Math.sin(nowSec * 1.6 + p.x * 0.05) * 1.8;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
            ctx.beginPath();
            ctx.ellipse(p.x, p.y + 6 + bob * 0.3, 9 + Math.sin(nowSec * 1.6) * 1.2, 3.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(p.x, p.y + bob, 5.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(p.x - 5, p.y + bob - 1, 10, 2.4);
            ctx.fillStyle = nightFactor > 0.3 ? '#fde047' : '#475569';
            ctx.beginPath();
            ctx.arc(p.x, p.y + bob - 6.4, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        for (const d of DECOR_HOUSES) {
          if (inView(d.x, d.y, 120)) drawHouse(d);
        }

        drawBoats(nowSec, nightFactor);
        drawPlayerBoats(nowSec, nightFactor);

        for (const npc of NPCS) {
          if (inView(npc.x, npc.y)) drawNpc(npc, nowSec);
        }

        for (const bRipple of bobberRipples) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, bRipple.life / bRipple.maxLife);
          ctx.strokeStyle = bRipple.color;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(bRipple.x, bRipple.y, bRipple.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        for (const [rpId, rp] of remotePlayers.entries()) {
          if (!rp || typeof rp.x !== 'number' || typeof rp.y !== 'number') continue;
          if (selfNetId && String(rpId) === selfNetId) continue;
          if (rp.isSelf) continue;
          if (Math.hypot(rp.x - player.x, rp.y - player.y) < 4 && (rp.nick || '') === state.nick) continue;
          if (!inView(rp.x, rp.y) && !(rp.fishing && inView(rp.fishing.bobberX, rp.fishing.bobberY))) continue;
          const fAng = rp.fishing
            ? Math.atan2(rp.fishing.bobberY - rp.y, rp.fishing.bobberX - rp.x)
            : (typeof rp.rodAngle === 'number' ? rp.rodAngle : (rp.facingAngle || 0));
          const rpRod = RODS[rp.rodId] || RODS.field;
          drawCharacterEntity(
            rp.x,
            rp.y,
            9,
            rp.nick || 'Gracz',
            rp.level || 1,
            rp.skin,
            rpRod,
            fAng,
            rp.fishing ? rp.fishing.bobberX : null,
            rp.fishing ? rp.fishing.bobberY : null,
            rp.fishing?.phase === 'bite',
            0,
            (state.lang === 'en' && rp.titleLabelEn) ? rp.titleLabelEn : (rp.titleLabel || getActiveTitleLabel(rp.activeTitle)),
            { moving: rp.moving === true, streak: rp.streak, fish: rp.heldFish || null }
          );
        }

        const movingNow = (keys.has('KeyW') || keys.has('KeyA') || keys.has('KeyS') || keys.has('KeyD') || keys.has('ArrowUp') || keys.has('ArrowDown') || keys.has('ArrowLeft') || keys.has('ArrowRight')) || Boolean(joy.x || joy.y);
        if (movingNow) walkPhase += 0.22;
        const walkBob = movingNow ? Math.sin(walkPhase) * 1.4 : 0;
        if (!Number.isFinite(player.x) || !Number.isFinite(player.y)) { player.x = 9.2 * TILE; player.y = 16.5 * TILE; }
        drawCharacterEntity(
          player.x,
          player.y + walkBob,
          player.radius,
          state.nick,
          state.level,
          state.skin,
          getRod(),
          getCurrentRodAngle(),
          fishing.phase !== 'idle' ? fishing.bobberX : null,
          fishing.phase !== 'idle' ? fishing.bobberY : null,
          fishing.phase === 'bite',
          fishing.castAnim,
          getActiveTitleLabel(state.activeTitle),
          { moving: !!movingNow, fish: getHeldFish(), streak: state.catchStreak }
        );

        drawTrees(nowSec, inView);
        drawDecor(nowSec, nightFactor, inView, true);
        drawFishJumps();
        drawCaveDark();
        drawGulls(nowSec, nightFactor);

        for (const ap of ambientParticles) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, ap.life / ap.maxLife) * 0.85;
          ctx.strokeStyle = ap.color;
          ctx.fillStyle = ap.color;
          if (ap.kind === 'star') {
            drawSparkle(ap.x, ap.y, ap.r);
          } else if (ap.kind === 'meteor' || ap.kind === 'rain') {
            ctx.lineWidth = ap.kind === 'meteor' ? 1.8 : 1.1;
            ctx.beginPath();
            ctx.moveTo(ap.x, ap.y);
            ctx.lineTo(ap.x - ap.vx * 0.045, ap.y - ap.vy * 0.045);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(ap.x, ap.y, ap.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        for (const pt of particles) {
          ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        for (const ft of floatingTexts) {
          const alpha = Math.max(0, Math.min(1, ft.life / (ft.maxLife || 1.5)));
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = ft.color;
          ctx.font = '700 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(ft.text, ft.x, ft.y);
          ctx.restore();
        }
        ctx.restore();

        if (nightFactor > 0.02) {
          ctx.fillStyle = `rgba(6, 13, 28, ${nightFactor.toFixed(3)})`;
          ctx.fillRect(0, 0, w, h);
        }
        const evOverlay = WEATHER_EVENTS[state.activeEvent];
        if (evOverlay && evOverlay.tint) {
          ctx.fillStyle = evOverlay.tint;
          ctx.fillRect(0, 0, w, h);
        }
        if (state.activeEvent === 'wrath') drawWrathAbyss(w, h, nowSec);
        if (state.activeEvent === 'shiny') drawShinySky(w, h, nowSec);
      }

