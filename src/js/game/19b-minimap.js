      // ===== Minimapa (M lub kliknięcie = powiększ) =====
      // Obejmuje świat w kafelkach: x -38..101, y -32..66. Wnętrze jaskini pokazujemy jako jej wejście.
      const MINI = { x: -38, y: -32, w: 139, h: 98 };
      const miniCanvas = document.getElementById('minimap');
      const miniCtx = miniCanvas.getContext('2d');
      let miniBig = false;
      let miniLast = 0;

      function toggleMinimap() { miniBig = !miniBig; miniLast = 0; miniCanvas.classList.toggle('big', miniBig); }
      miniCanvas.addEventListener('click', toggleMinimap);
      window.addEventListener('keydown', (e) => {
        if (e.code !== 'KeyM' || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
        toggleMinimap();
      });

      function drawMinimap(nowSec) {
        if (nowSec - miniLast < 0.1) return; // 10 razy na sekundę wystarczy
        miniLast = nowSec;
        const c = miniCtx;
        const s = miniCanvas.width / MINI.w; // piksele na kafelek
        const px = (col) => (col - MINI.x) * s;
        const py = (row) => (row - MINI.y) * s;
        const oval = (col, row, rx, ry, color) => {
          c.fillStyle = color;
          c.beginPath();
          c.ellipse(px(col), py(row), rx * s, ry * s, 0, 0, Math.PI * 2);
          c.fill();
        };
        const rect = (col, row, w, h, color) => { c.fillStyle = color; c.fillRect(px(col), py(row), w * s, h * s); };
        const label = (text, col, row) => {
          c.font = `700 ${miniBig ? 17 : 22}px "JetBrains Mono", monospace`;
          c.textAlign = 'center';
          c.lineWidth = 4;
          c.strokeStyle = 'rgba(2, 6, 23, 0.85)';
          c.strokeText(text, px(col), py(row));
          c.fillStyle = '#f8fafc';
          c.fillText(text, px(col), py(row));
        };
        const [sx, sy, srx, sry] = blobOf(SWAMP_ZONE).map((v) => v / TILE);
        const [cx, cy, crx, cry] = blobOf(CAVE_ISLE).map((v) => v / TILE);

        rect(MINI.x, MINI.y, MINI.w, MINI.h, '#0f6fa8');
        rect(0, 0, SEA_START_COL, ROWS, '#4d8b4a'); // startowa wyspa
        rect(SEA_PIER.colStart, SEA_PIER.row - 0.7, SEA_PIER.colEnd - SEA_PIER.colStart + 0.9, 1.4, '#c08a52');
        oval(sx, sy, srx, sry, '#2f6b4f');
        oval(cx, cy, crx, cry, '#94a3b8');
        oval(ENCHANT_ISLE.col, ENCHANT_ISLE.row, ENCHANT_ISLE.rx, ENCHANT_ISLE.ry, '#a78bfa');
        oval(ISLET.col, ISLET.row, ISLET.rx, ISLET.ry, '#d6b878');

        const en = state.lang === 'en';
        label(en ? 'Village' : 'Osada', 19, 17);
        label(en ? 'Swamp' : 'Bagna', sx, sy);
        label(en ? 'Mine' : 'Kopalnia', cx, cy + 7);
        label(en ? 'Rune Isle' : 'Wyspa Run', ENCHANT_ISLE.col, ENCHANT_ISLE.row - 5);
        label(en ? 'Lighthouse' : 'Latarnia', ISLET.col, ISLET.row);

        // w jaskini (osobny obszar po prawej) kropka stoi przy wejściu
        const dot = (x, y, color, r) => {
          const inCave = inBox(CANYON_ZONE, x, y);
          const col = inCave ? cx : x / TILE, row = inCave ? cy : y / TILE;
          c.fillStyle = '#020617';
          c.beginPath(); c.arc(px(col), py(row), r + 2, 0, Math.PI * 2); c.fill();
          c.fillStyle = color;
          c.beginPath(); c.arc(px(col), py(row), r, 0, Math.PI * 2); c.fill();
        };
        if (state.boat && !state.boat.aboard) dot(state.boat.x, state.boat.y, '#fb923c', 4);
        for (const rp of remotePlayers.values()) {
          if (Number.isFinite(rp.x) && Number.isFinite(rp.y)) dot(rp.x, rp.y, '#38bdf8', 4);
        }
        dot(player.x, player.y, '#fde047', 6);
      }

