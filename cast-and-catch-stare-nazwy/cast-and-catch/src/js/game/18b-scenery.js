      // ===== Sceneria: kępy trawy, kwiaty, fale i nowe postacie NPC =====
      let sceneryCache = null;
      function getScenery() {
        if (sceneryCache) return sceneryCache;
        let seed = 7;
        const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const land = [];
        const isles = [];
        const waves = [];
        for (let i = 0; i < 450; i++) land.push({ x: rnd() * SEA_START_COL * TILE, y: rnd() * ROWS * TILE, k: rnd() });
        for (const I of [ISLET, ENCHANT_ISLE]) {
          for (let i = 0; i < I.rx * I.ry * 2.5; i++) {
            const a = rnd() * Math.PI * 2;
            const r = Math.sqrt(rnd()) * 0.78;
            isles.push({ x: (I.col + Math.cos(a) * r * I.rx) * TILE, y: (I.row + Math.sin(a) * r * I.ry) * TILE, k: rnd() });
          }
        }
        for (let i = 0; i < 500; i++) {
          const x = (SEA_START_COL + 0.5 + rnd() * (COLS - SEA_START_COL - 1)) * TILE;
          const y = rnd() * ROWS * TILE;
          if (getWaterAt(x, y) && !isOnIsle(x, y, 1.3) && !isOnIslet(x, y, 1.15)) waves.push({ x, y, k: rnd() });
        }
        sceneryCache = { land, isles, waves };
        return sceneryCache;
      }

      function drawTufts(list, inView) {
        const flowers = ['#fde047', '#f9a8d4', '#ffffff', '#c4b5fd'];
        for (const p of list) {
          if (!inView(p.x, p.y, 10)) continue;
          if (p.k > 0.82) {
            ctx.fillStyle = flowers[Math.floor(p.k * 97) % 4];
            ctx.fillRect(p.x - 3, p.y - 1, 6, 2);
            ctx.fillRect(p.x - 1, p.y - 3, 2, 6);
          } else {
            ctx.fillStyle = p.k > 0.4 ? '#62bd5c' : '#2f7f43';
            ctx.fillRect(p.x - 4, p.y - 3, 2, 4);
            ctx.fillRect(p.x - 1, p.y - 6, 2, 7);
            ctx.fillRect(p.x + 2, p.y - 4, 2, 5);
          }
        }
      }

      function drawWaves(nowSec, inView) {
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (const w of getScenery().waves) {
          if (!inView(w.x, w.y, 20)) continue;
          const x = w.x + Math.sin(nowSec * 0.8 + w.k * 9) * 7;
          ctx.moveTo(x - 7, w.y);
          ctx.quadraticCurveTo(x, w.y - 4, x + 7, w.y);
        }
        ctx.stroke();
      }

      function drawHouse(d) {
        const top = d.y - d.h * 0.5;
        const bottom = d.y + d.h * 0.5;
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.fillRect(d.x - d.w * 0.46, bottom - 4, d.w, 9);
        ctx.fillStyle = d.wall;
        ctx.fillRect(d.x - d.w * 0.5, top + 14, d.w, d.h - 14);
        ctx.fillStyle = d.roof;
        ctx.beginPath();
        ctx.moveTo(d.x - d.w * 0.6, top + 18);
        ctx.lineTo(d.x, top - 12);
        ctx.lineTo(d.x + d.w * 0.6, top + 18);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(d.x - 6, bottom - 18, 12, 18);
        ctx.fillStyle = '#fde68a';
        for (const s of [-1, 1]) ctx.fillRect(d.x + s * d.w * 0.3 - 5, bottom - 20, 10, 9);
      }

      function drawNpc(npc, nowSec) {
        const x = npc.x;
        const y = npc.y;
        const n = npc.id.length;
        const bob = Math.sin(nowSec * 2 + x) * 0.8;
        const oval = (cx, cy, rx, ry, color) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        };
        oval(x, y + 14, 11, 4, 'rgba(0,0,0,0.25)');
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x - 6, y + 6, 5, 8);
        ctx.fillRect(x + 1, y + 6, 5, 8);
        ctx.fillStyle = npc.color;
        ctx.fillRect(x - 8, y - 4 + bob, 16, 13);
        ctx.fillRect(x - 11, y - 3 + bob, 3, 10);
        const near = Math.hypot(player.x - x, player.y - y) < 85;
        if (near) {
          // machanie ręką na powitanie
          ctx.save();
          ctx.translate(x + 9, y - 1 + bob);
          ctx.rotate(-2.4 + Math.sin(nowSec * 9) * 0.35);
          ctx.fillRect(-1.5, 0, 3, 11);
          ctx.restore();
        } else {
          ctx.fillRect(x + 8, y - 3 + bob, 3, 10);
        }
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(x - 8, y + 5 + bob, 16, 3);
        const hy = y - 12 + bob;
        oval(x, hy, 9, 9, ['#fcd5b0', '#e0ac7e', '#b97f56'][n % 3]);
        oval(x, hy - 5, 9.5, 5, ['#3f2a1a', '#d97706', '#e5e7eb', '#111827'][(n + npc.name.length) % 4]);
        ctx.fillStyle = '#0f172a';
        const look = Math.max(-1.6, Math.min(1.6, (player.x - x) / 40));
        const eyeH = (nowSec + n * 0.7) % 3.4 < 0.12 ? 1 : 3;
        ctx.fillRect(x - 4 + look, hy - 1, 2, eyeH);
        ctx.fillRect(x + 2 + look, hy - 1, 2, eyeH);
        ctx.fillRect(x - 2, hy + 4, 4, 1);
        if (npc.kind === 'enchanter') {
          ctx.fillStyle = '#6d28d9';
          ctx.beginPath();
          ctx.moveTo(x - 12, hy - 5);
          ctx.lineTo(x + 2, hy - 24);
          ctx.lineTo(x + 12, hy - 5);
          ctx.fill();
        } else if (['merchant', 'angler', 'bait', 'shipwright'].includes(npc.kind)) {
          oval(x, hy - 6, 13, 3, '#ca8a04');
          oval(x, hy - 9, 7, 4, '#eab308');
        }
        if (npc.kind === 'totem') {
          // słup totemu obok sprzedawcy
          const tx = x - 20;
          ctx.fillStyle = '#4a2f1b';
          ctx.fillRect(tx - 5, y - 18, 10, 32);
          ctx.fillStyle = '#6b4423';
          ctx.fillRect(tx - 9, y - 14, 18, 3);
          oval(tx, y - 21, 7, 6, '#14532d');
          const glow = 0.6 + Math.sin(nowSec * 3) * 0.4;
          ctx.fillStyle = `rgba(74, 222, 128, ${glow.toFixed(2)})`;
          ctx.fillRect(tx - 4, y - 23, 3, 3);
          ctx.fillRect(tx + 1, y - 23, 3, 3);
          ctx.fillRect(tx - 1, y - 6, 2, 9);
        }
        ctx.font = '700 9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#0f172a';
        ctx.strokeText(npcName(npc), x, y - 29);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(npcName(npc), x, y - 29);
        // znacznik "da się pogadać"
        const my = y - 46 + Math.sin(nowSec * 3 + x) * 2;
        oval(x, my, 7, 7, '#ffffff');
        ctx.fillStyle = '#0f172a';
        ctx.fillText(['quest', 'npcquest'].includes(npc.kind) ? '!' : '…', x, my + 3);
      }
