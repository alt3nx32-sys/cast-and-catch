      // ===== Drzewa i drobne animacje =====
      let treeCache = null;
      function getTrees() {
        if (treeCache) return treeCache;
        let seed = 91;
        const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const paths = [[[7.4, 12.6], [11.4, 12.6], [12.2, 16.5], [8.2, 21.4]], [[12, 14.5], [15.2, 9.2], [18, 5.8]], [[13.5, 20.2], [17.5, 25], [17.5, 29]]];
        const nearPath = (x, y) => paths.some((pts) => pts.slice(1).some(([bx, by], i) => {
          const [ax, ay] = pts[i];
          const dx = (bx - ax) * TILE, dy = (by - ay) * TILE;
          const k = Math.max(0, Math.min(1, ((x - ax * TILE) * dx + (y - ay * TILE) * dy) / (dx * dx + dy * dy)));
          return Math.hypot(x - ax * TILE - k * dx, y - ay * TILE - k * dy) < 46;
        }));
        const inRect = (x, y, r) => x > r.x - 30 && x < r.x + r.w + 30 && y > r.y - 20 && y < r.y + r.h + 50;
        const list = [];
        const free = (x, y) =>
          !PORTALS.some((q) => Math.hypot(q.col * TILE - x, q.row * TILE - y) < 70) &&
          !NPCS.some((n) => Math.hypot(n.x - x, n.y - y) < 72) &&
          !VILLAGE_PROPS.some((p) => Math.hypot(p.x - x, p.y - y) < 50) &&
          !DECOR_HOUSES.some((h) => Math.abs(h.x - x) < h.w * 0.6 + 30 && Math.abs(h.y - y) < h.h * 0.6 + 40) &&
          !list.some((o) => Math.hypot(o.x - x, o.y - y) < 48);
        const add = (x, y) => list.push({ x, y, k: rnd() });
        for (let i = 0; i < 900 && list.length < 35; i++) {
          const x = (1 + rnd() * (SEA_START_COL - 4)) * TILE;
          const y = (1.5 + rnd() * (ROWS - 3)) * TILE;
          if (nearPath(x, y) || inRect(x, y, SWAMP_ZONE) || inRect(x, y, CANYON_ZONE) || getWaterAt(x, y)) continue;
          if (Math.hypot(x / TILE - LAKE_CENTER.col, y / TILE - LAKE_CENTER.row) < LAKE_CENTER.sandRadius + 1) continue;
          if (Math.hypot(x - 9.2 * TILE, y - 16.5 * TILE) < 80 || !free(x, y)) continue;
          add(x, y);
        }
        for (const [c, r] of [[79.5, 16], [81.5, 12.8], [88, 11.5], [95, 19.5], [89.5, 20], [84, 24], [93, 23], [88, 16.5]]) {
          const tx = c * TILE + LAMP_DX, ty = r * TILE + LAMP_DY;
          if (free(tx, ty)) add(tx, ty);
        }
        treeCache = list.sort((a, b) => a.y - b.y);
        return treeCache;
      }

      // pień blokuje przejście, ale nie więzi kogoś, kto już w nim stoi (stary zapis)
      function hitsTree(x, y, radius) {
        return getTrees().some((tr) => Math.hypot(x - tr.x, y - tr.y) < radius + 3 && Math.hypot(player.x - tr.x, player.y - tr.y) >= radius + 3);
      }

      function drawTrees(nowSec, inView) {
        const heads = [player, ...remotePlayers.values()];
        const dot = (x, y, r, color) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        };
        for (const tr of getTrees()) {
          if (!inView(tr.x, tr.y, 70)) continue;
          const { x, y, k } = tr;
          const sway = Math.sin(nowSec * 1.3 + k * 12) * 2.2;
          ctx.fillStyle = 'rgba(0,0,0,0.2)';
          ctx.beginPath();
          ctx.ellipse(x, y + 3, 18, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#7c4a23';
          ctx.fillRect(x - 4, y - 22, 8, 25);
          // korona robi się przezroczysta, gdy ktoś stoi za drzewem
          ctx.globalAlpha = heads.some((p) => Math.abs(p.x - x) < 26 && p.y < y + 4 && p.y > y - 58) ? 0.4 : 1;
          dot(x - 11 + sway * 0.6, y - 27, 13, '#24763a');
          dot(x + 11 + sway * 0.6, y - 27, 13, '#2c8743');
          dot(x + sway, y - 39, 16, k > 0.5 ? '#3da64f' : '#349947');
          dot(x - 5 + sway, y - 44, 6, '#62c264');
          if (k > 0.75) for (const [ax, ay] of [[-9, -28], [8, -36], [3, -24]]) dot(x + ax + sway * 0.7, y + ay, 2.4, '#ef4444');
          ctx.globalAlpha = 1;
          // spadający liść
          const ph = (nowSec * 0.22 + k * 7) % 1;
          if (k < 0.3) dot(x + 12 + Math.sin(ph * 9) * 6, y - 34 + ph * 36, 1.8, '#a3d95d');
        }
      }

      // Złowiona ryba wyskakuje z wody i leci do gracza
      const fishJumps = [];
      function drawFishJumps() {
        const now = performance.now();
        for (let i = fishJumps.length - 1; i >= 0; i--) {
          const f = fishJumps[i];
          const k = (now - f.t) / 650;
          if (k >= 1) { fishJumps.splice(i, 1); continue; }
          const x = f.x + (player.x - f.x) * k;
          const y = f.y + (player.y - 10 - f.y) * k - Math.sin(k * Math.PI) * 55;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(Math.atan2(player.y - f.y, player.x - f.x) + Math.sin(k * 30) * 0.4);
          ctx.fillStyle = f.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
          ctx.moveTo(-7, 0);
          ctx.lineTo(-14, -6);
          ctx.lineTo(-14, 6);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(4, -2, 2, 2);
          ctx.restore();
        }
      }
