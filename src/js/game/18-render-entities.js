      // Wygląd wędek: dodatki zależne od modelu (id z RODS) i kolor spławika
      const ROD_STYLE = {
        field: { grip: '#92400e' },
        steel: { grip: '#334155' },
        titan: { grip: '#1e293b', ring: true },
        peat: { grip: '#3f6212', moss: true },
        bogfang: { grip: '#365314', fang: true },
        quartz: { grip: '#164e63', crystal: true },
        abyss: { grip: '#0f172a', abyss: true },
        runic: { grip: '#4c1d95', runes: true },
        stormcaller: { grip: '#0c4a6e', storm: true },
        leviathan: { grip: '#4c0519', spiral: true, hook: true }
      };
      const ROD_BOBBER = { peat: '#84cc16', bogfang: '#a3e635', quartz: '#67e8f9', abyss: '#c084fc', runic: '#a78bfa', stormcaller: '#38bdf8', leviathan: '#f43f5e' };

      function drawRodVisual(baseX, baseY, angle, rodObj, bobberX = null, bobberY = null, isBite = false, castLift = 0) {
        const rod = rodObj || RODS.field;
        const st = ROD_STYLE[rod.id] || ROD_STYLE.field;
        const tt = performance.now();
        const pwr = rod.power || 1;
        const len = 22 + pwr * 0.75;
        const tipA = angle - castLift * 0.65;
        const bend = isBite ? 7 + Math.sin(tt * 0.03) * 2 : 0; // blank gnie się przy braniu
        const tipX = baseX + Math.cos(tipA) * len;
        const tipY = baseY + Math.sin(tipA) * len - castLift * 9 + bend;
        const midX = (baseX + tipX) * 0.5 + Math.cos(angle - Math.PI * 0.5) * 2.2;
        const midY = (baseY + tipY) * 0.5 + Math.sin(angle - Math.PI * 0.5) * 2.2 - 1.6 - bend * 0.7;
        const gripX = baseX + Math.cos(angle) * 7.5;
        const gripY = baseY + Math.sin(angle) * 7.5;
        const px = -Math.sin(angle);
        const py = Math.cos(angle);
        const along = (f) => {
          const u = 1 - f;
          return { x: u * u * gripX + 2 * u * f * midX + f * f * tipX, y: u * u * gripY + 2 * u * f * midY + f * f * tipY };
        };
        const seg = (c, w, x1, y1, x2, y2) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
        const circ = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
        const color = rod.color || '#cbd5e1';
        const trim = pwr >= 11 ? '#fde68a' : pwr >= 5 ? '#e2e8f0' : '#b08968';

        ctx.save();
        ctx.lineCap = 'round';
        seg('rgba(2, 6, 23, 0.3)', 3.6, baseX + 1.5, baseY + 3, tipX + 1.5, tipY + 3);
        if (pwr >= 6) {
          ctx.save();
          ctx.globalAlpha *= 0.25;
          ctx.strokeStyle = color;
          ctx.lineWidth = 7 + (st.abyss || st.runes || st.spiral ? Math.sin(tt * 0.005) * 1.5 : 0);
          ctx.beginPath();
          ctx.moveTo(gripX, gripY);
          ctx.quadraticCurveTo(midX, midY, tipX, tipY);
          ctx.stroke();
          ctx.restore();
        }
        // blank zwężający się ku szczytówce: ciemny obrys, kolor, połysk
        const base = pwr >= 8 ? 3.4 : 2.8;
        for (const [c, extra, off] of [['#0f172a', 1.3, 0], [color, 0, 0], ['rgba(255,255,255,0.55)', -10, -0.6]]) {
          for (let i = 0; i < 8; i++) {
            const q = along(i / 8), r = along((i + 1) / 8);
            const w = base * (1 - i * 0.085);
            seg(c, extra < -1 ? 0.6 : w + extra, q.x, q.y + off, r.x, r.y + off);
          }
        }
        // rękojeść: korek z prążkami, pierścienie i stopka
        seg('#0f172a', 5.6, baseX, baseY, gripX, gripY);
        seg(st.grip, 4.2, baseX, baseY, gripX, gripY);
        for (const f of [0.2, 0.4, 0.8]) {
          const x = baseX + (gripX - baseX) * f, y = baseY + (gripY - baseY) * f;
          seg(f === 0.8 ? trim : 'rgba(0,0,0,0.35)', 0.9, x + px * 2, y + py * 2, x - px * 2, y - py * 2);
        }
        circ(baseX, baseY, 2.8, trim);
        circ(gripX, gripY, 2.2, trim);
        // przelotki z omotkami
        for (const f of [0.22, 0.45, 0.67, 0.86]) {
          const q = along(f);
          circ(q.x, q.y, 1.3 - f * 0.4, trim);
          ctx.strokeStyle = trim;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.arc(q.x + px * 2, q.y + py * 2, 1.7 - f, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Dodatki zależne od modelu
        if (st.ring) {
          const q = along(0.55);
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(q.x, q.y, 2, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (st.moss) {
          [0.25, 0.5, 0.75].forEach((f, i) => {
            const q = along(f);
            ctx.fillStyle = i % 2 ? '#65a30d' : '#4d7c0f';
            ctx.beginPath();
            ctx.arc(q.x + px * (i % 2 ? 1.5 : -1.5), q.y + py * (i % 2 ? 1.5 : -1.5), 1.4, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        if (st.runes) {
          [0.3, 0.5, 0.7].forEach((f, i) => {
            const q = along(f);
            const glow = 0.45 + 0.55 * Math.sin(tt * 0.004 + i * 1.3);
            ctx.save();
            ctx.translate(q.x + px * 1.8, q.y + py * 1.8);
            ctx.rotate(Math.PI / 4);
            ctx.fillStyle = `rgba(221, 214, 254, ${glow.toFixed(2)})`;
            ctx.shadowColor = '#a78bfa';
            ctx.shadowBlur = 5;
            ctx.fillRect(-1.1, -1.1, 2.2, 2.2);
            ctx.restore();
          });
        }
        if (st.spiral) {
          for (let i = 0; i < 6; i++) {
            const f = 0.2 + i * 0.13;
            const q = along(f);
            const sgn = Math.sin(i * 1.9 + tt * 0.006);
            ctx.fillStyle = i % 2 ? '#fecdd3' : '#fb7185';
            ctx.beginPath();
            ctx.arc(q.x + px * sgn * 1.7, q.y + py * sgn * 1.7, 0.95, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Szczytówka + ozdoby końcówki
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(tipX, tipY, 1.8, 0, Math.PI * 2);
        ctx.fill();
        if (st.fang) {
          ctx.fillStyle = '#ecfccb';
          ctx.beginPath();
          ctx.moveTo(tipX + Math.cos(angle) * 4.2, tipY + Math.sin(angle) * 4.2);
          ctx.lineTo(tipX + px * 1.5, tipY + py * 1.5);
          ctx.lineTo(tipX - px * 1.5, tipY - py * 1.5);
          ctx.closePath();
          ctx.fill();
        }
        if (st.crystal) {
          const sh = 0.7 + 0.3 * Math.sin(tt * 0.006);
          ctx.fillStyle = `rgba(165, 243, 252, ${sh.toFixed(2)})`;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY - 3.4);
          ctx.lineTo(tipX + 2.4, tipY);
          ctx.lineTo(tipX, tipY + 3.4);
          ctx.lineTo(tipX - 2.4, tipY);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        if (st.abyss) {
          const r = 5 + Math.sin(tt * 0.005) * 1.5;
          const g = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, r);
          g.addColorStop(0, 'rgba(192, 132, 252, 0.85)');
          g.addColorStop(1, 'rgba(88, 28, 135, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(tipX, tipY, r, 0, Math.PI * 2);
          ctx.fill();
        }
        if (st.storm && Math.sin(tt * 0.021) > -0.2) {
          const seed = Math.floor(tt / 80);
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 1;
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          let cx2 = tipX;
          let cy2 = tipY;
          for (let i = 1; i <= 3; i++) {
            const rnd = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
            const off = (rnd - Math.floor(rnd) - 0.5) * 6;
            cx2 += Math.cos(angle) * 2.6 + px * off * 0.5;
            cy2 += Math.sin(angle) * 2.6 + py * off * 0.5 - 1;
            ctx.lineTo(cx2, cy2);
          }
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
        if (st.hook) {
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(tipX + Math.cos(angle) * 1.5 + px * 1.8, tipY + Math.sin(angle) * 1.5 + py * 1.8, 2, angle - 1.2, angle + 2.6);
          ctx.stroke();
        }

        // kołowrotek: stopka, szpula z żyłką i korbka (kręci się przy braniu)
        const rx = baseX + Math.cos(angle) * 8.5 + px * 4.5, ry = baseY + Math.sin(angle) * 8.5 + py * 4.5;
        const rr = 3 + Math.min(pwr, 15) * 0.11;
        seg('#334155', 1.8, rx - px * 4, ry - py * 4, rx, ry);
        circ(rx, ry, rr + 0.8, '#0f172a');
        circ(rx, ry, rr, trim);
        circ(rx, ry, rr * 0.65, color);
        const spin = isBite ? tt * 0.03 : 0.8;
        const hx = rx + Math.cos(spin) * (rr + 2), hy = ry + Math.sin(spin) * (rr + 2);
        seg('#e2e8f0', 1, rx, ry, hx, hy);
        circ(hx, hy, 1.3, '#1e293b');
        circ(rx, ry, 0.9, '#ffffff');

        if (bobberX !== null && bobberY !== null) {
          const bobCol = isBite ? '#ef4444' : (ROD_BOBBER[rod.id] || '#f97316');
          ctx.strokeStyle = st.runes || st.storm || st.spiral ? `${rod.color}cc` : 'rgba(248, 250, 252, 0.82)';
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          ctx.quadraticCurveTo((tipX + bobberX) / 2, (tipY + bobberY) / 2 + (isBite ? 0 : 12), bobberX, bobberY - 6);
          ctx.stroke();

          // Pierścień fali na wodzie
          ctx.strokeStyle = isBite ? 'rgba(239, 68, 68, 0.75)' : 'rgba(125, 211, 252, 0.55)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(bobberX, bobberY, isBite ? 8.5 : 6.2, 0, Math.PI * 2);
          ctx.stroke();

          const by = bobberY + Math.sin(tt * (isBite ? 0.04 : 0.004)) * (isBite ? 2.5 : 1);
          circ(bobberX, by, 4.8, '#0f172a');
          circ(bobberX, by, 4, '#f8fafc');
          ctx.fillStyle = bobCol;
          ctx.beginPath();
          ctx.arc(bobberX, by, 4, Math.PI, Math.PI * 2);
          ctx.fill();
          seg('#0f172a', 1.2, bobberX, by - 4, bobberX, by - 9);
          circ(bobberX, by - 9, 1.4, bobCol);
          circ(bobberX - 1.4, by - 2, 1, '#fef08a');
        }
        ctx.restore();
      }

      function skinOutfitPalette(outfit, col) {
        switch (outfit) {
          case 'vest': return { body: '#e2e8f0', accent: '#f97316', trim: '#9a3412' };
          case 'raincoat': return { body: '#facc15', accent: '#ca8a04', trim: '#854d0e' };
          case 'hoodie': return { body: col, accent: '#0f172a', trim: '#f8fafc' };
          default: return { body: '#1e293b', accent: col, trim: '#0f172a' };
        }
      }

      const gripBlends = new Map();
      function getGripBlend(key, fishingNow) {
        const now = performance.now();
        const prev = gripBlends.get(key) || { v: 0, t: now };
        const k = 1 - Math.exp(-Math.min(100, now - prev.t) / 110);
        const v = prev.v + ((fishingNow ? 1 : 0) - prev.v) * k;
        gripBlends.set(key, { v, t: now });
        return v;
      }

      function drawCharacterEntity(x, y, radius, nick, levelVal, skin, rodObj = RODS.field, rodAngle = null, bobberX = null, bobberY = null, isBite = false, castLift = 0, titleLabel = '', opts = {}) {
        const col = skin?.color || '#38bdf8';
        const outfit = SKIN_OUTFITS.includes(skin?.outfit) ? skin.outfit : 'jacket';
        const pal = skinOutfitPalette(outfit, col);
        const tt = performance.now();
        const seed = (Math.abs(Math.floor(x * 7 + (nick || '').length * 131)) % 1000) / 1000;
        const moving = !!opts.moving;
        ctx.save();

        // Cień pod postacią
        ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
        ctx.beginPath();
        ctx.ellipse(x, y + radius * 1.6, radius * 1.05, radius * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();

        // Aury
        if (skin?.aura === 'glow') {
          const grad = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius + 9);
          grad.addColorStop(0, `${col}55`);
          grad.addColorStop(1, `${col}00`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, radius + 9, 0, Math.PI * 2);
          ctx.fill();
        } else if (skin?.aura === 'ring') {
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 3]);
          ctx.lineDashOffset = -tt * 0.01;
          ctx.beginPath();
          ctx.arc(x, y, radius + 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (skin?.aura === 'bubbles') {
          for (let i = 0; i < 6; i++) {
            const ph = (tt * 0.0005 + i / 6 + seed) % 1;
            const bx = x + Math.sin(i * 2.3 + tt * 0.002) * (radius + 3);
            const by = y + radius - ph * (radius * 2 + 16);
            ctx.strokeStyle = `rgba(186, 230, 253, ${(0.9 - ph * 0.85).toFixed(2)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.arc(bx, by, 1.2 + (i % 3) * 0.7, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        const activeAngle = rodAngle !== null ? rodAngle : (player.facingAngle || 0);
        const showLine = rodAngle !== null && bobberX !== null && bobberY !== null;
        // Wędka siedzi w łapce przy boku; przy łowieniu druga łapka płynnie dochodzi na rękojeść
        const sgn = Math.cos(activeAngle) >= 0 ? 1 : -1;
        const upAim = Math.max(0, -Math.sin(activeAngle)); // celując w górę odsuwamy wędkę od głowy
        const grip = getGripBlend(opts.hideLabel ? '#preview' : (nick || ''), showLine);
        // Przy łowieniu chwyt przesuwa się przed brzuch, więc obie ręce schodzą się do środka jak na żywo
        const toFront = grip * (1 - upAim);
        const sideX = x + sgn * (radius * 0.75 + upAim * 4) + Math.cos(activeAngle) * 1.5;
        const rodBaseX = sideX + (x + Math.cos(activeAngle) * 1.5 - sideX) * toFront;
        const rodBaseY = y + 10.5 + Math.sin(activeAngle) * 1.5 + toFront * 2.5;

        // Nogi i buty (krok przy chodzeniu)
        const step = moving ? Math.sin(tt * 0.018) * 1.8 : 0;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x - 6, y + 10, 5, 5.5 + step);
        ctx.fillRect(x + 1, y + 10, 5, 5.5 - step);
        const who = [...(nick || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
        const skinTone = ['#fcd5b0', '#e0ac7e', '#b97f56'][who % 3];
        const hairColor = ['#3f2a1a', '#d97706', '#e5e7eb', '#111827'][Math.floor(who / 3) % 4];
        const shirt = outfit === 'raincoat' || outfit === 'vest' ? pal.body : col;

        // Kaptur płaszcza (za głową)
        if (outfit === 'raincoat') {
          ctx.fillStyle = pal.accent;
          ctx.beginPath();
          ctx.ellipse(x, y + 1.2, radius * 0.9, radius * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Tułów
        const breathe = moving ? 0 : Math.sin(tt * 0.003 + seed * 6) * 0.35;
        ctx.fillStyle = shirt;
        ctx.fillRect(x - 8, y + 2 + breathe, 16, 12);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fillRect(x - 8, y + 11 + breathe, 16, 3);
        if (outfit === 'jacket') {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
          ctx.fillRect(x - 0.9, y + 7.2 + breathe, 1.8, 5.4);
          ctx.fillRect(x - 5.2, y + 8.4 + breathe, 10.4, 1.2);
        } else if (outfit === 'vest') {
          ctx.fillStyle = pal.accent;
          ctx.beginPath();
          ctx.ellipse(x - 4.2, y + 10.4, 3.4, 4.2, 0.15, 0, Math.PI * 2);
          ctx.ellipse(x + 4.2, y + 10.4, 3.4, 4.2, -0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = pal.trim;
          ctx.fillRect(x - 5.6, y + 11.6, 2.6, 2);
          ctx.fillRect(x + 3, y + 11.6, 2.6, 2);
        } else if (outfit === 'suit') {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(x - 8, y + 6 + breathe, 16, 8);
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath(); ctx.moveTo(x - 4, y + 6); ctx.lineTo(x + 4, y + 6); ctx.lineTo(x, y + 12); ctx.fill();
          ctx.fillStyle = col;
          ctx.fillRect(x - 0.9, y + 6, 1.8, 6);
        } else if (outfit === 'stripes') {
          ctx.fillStyle = '#f8fafc';
          for (const dy of [6.5, 9.5, 12.5]) ctx.fillRect(x - 8, y + dy + breathe, 16, 1.5);
        } else if (outfit === 'raincoat') {
          ctx.fillStyle = pal.accent;
          ctx.fillRect(x - 0.7, y + 7, 1.4, 5.6);
          ctx.fillStyle = pal.trim;
          [9.2, 11.6].forEach((dy) => { ctx.beginPath(); ctx.arc(x + 2, y + dy, 0.7, 0, Math.PI * 2); ctx.fill(); });
        } else {
          ctx.fillStyle = 'rgba(248, 250, 252, 0.22)';
          ctx.fillRect(x - 4.2, y + 10.6, 8.4, 3);
          ctx.strokeStyle = pal.trim;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(x - 1.6, y + 7);
          ctx.lineTo(x - 1.6, y + 9.6);
          ctx.moveTo(x + 1.6, y + 7);
          ctx.lineTo(x + 1.6, y + 9.6);
          ctx.stroke();
        }

        // Głowa i włosy jak u NPC (przesunięte w górę razem z nakryciem)
        ctx.save();
        ctx.translate(0, -6);
        const female = skin?.body === 'female';
        if (female) { // długie włosy za głową
          ctx.fillStyle = hairColor;
          ctx.beginPath();
          ctx.ellipse(x, y + 1.5, radius + 2.8, radius + 2.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = skinTone;
        ctx.beginPath();
        ctx.arc(x, y - 1, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hairColor;
        ctx.beginPath();
        ctx.ellipse(x, y - 6, radius + 0.5, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        const lookX = Math.cos(activeAngle) * 1.6;
        const lookY = Math.sin(activeAngle);
        const blink = ((tt + who) % 3600) < 130;
        ctx.fillStyle = '#0f172a';
        for (const ex of [-4, 2]) ctx.fillRect(x + ex + lookX, y - 1.5 + lookY, 2, blink ? 1 : 3);
        if (female) { // rzęsy i rumieńce
          ctx.fillRect(x - 5 + lookX, y - 2 + lookY, 1.5, 1);
          ctx.fillRect(x + 3.5 + lookX, y - 2 + lookY, 1.5, 1);
          ctx.fillStyle = 'rgba(244, 63, 94, 0.4)';
          for (const ex of [-6, 3.5]) ctx.fillRect(x + ex + lookX * 0.5, y + 2.5, 2.5, 1.5);
          ctx.fillStyle = '#0f172a';
        }
        if (isBite) ctx.fillRect(x - 1.5 + lookX * 0.5, y + 3, 3, 3);
        else ctx.fillRect(x - 2 + lookX * 0.5, y + 4, 4, 1);

        // Nakrycia głowy
        ctx.translate(0, -2.5); // wyżej, żeby czapki nie zasłaniały oczu
        const headTop = y - radius - 1;
        if (skin?.hat === 'cap') {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(x, y - 2.5, radius * 0.78, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = col;
          ctx.fillRect(x + Math.cos(activeAngle) * 3 - 4, y - 4.5, 8, 2.4);
        } else if (skin?.hat === 'crown') {
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#854d0e';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(x - 6.5, y - radius + 0.5);
          ctx.lineTo(x - 4.5, y - radius - 6);
          ctx.lineTo(x, y - radius - 1.5);
          ctx.lineTo(x + 4.5, y - radius - 6);
          ctx.lineTo(x + 6.5, y - radius + 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (skin?.hat === 'bucket') {
          ctx.fillStyle = '#d6c28a';
          ctx.strokeStyle = '#8a7440';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(x - 6.6, headTop + 3.4);
          ctx.lineTo(x - 5.2, headTop - 3.2);
          ctx.lineTo(x + 5.2, headTop - 3.2);
          ctx.lineTo(x + 6.6, headTop + 3.4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#7c5c2a';
          ctx.fillRect(x - 6.1, headTop + 0.6, 12.2, 1.7);
          ctx.fillStyle = '#c9b27a';
          ctx.beginPath();
          ctx.ellipse(x, headTop + 3.6, radius * 1.2, 2.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (skin?.hat === 'straw') {
          ctx.fillStyle = '#f3d98b';
          ctx.strokeStyle = '#b8913c';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.ellipse(x, headTop + 3.6, radius * 1.55, 3.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#f6e3a1';
          ctx.beginPath();
          ctx.arc(x, headTop + 3, 6.4, Math.PI, 0);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(x - 6.3, headTop + 1.7, 12.6, 1.6);
        } else if (skin?.hat === 'beanie') {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(x, y - 2.4, radius * 0.95, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = '#fca5a5';
          ctx.fillRect(x - radius * 0.95, y - 4.4, radius * 1.9, 2.8);
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(x, headTop - 1.2, 2.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (skin?.hat === 'pirate') {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath(); ctx.moveTo(x - 11, headTop + 4); ctx.quadraticCurveTo(x, headTop - 11, x + 11, headTop + 4); ctx.quadraticCurveTo(x, headTop, x - 11, headTop + 4); ctx.fill();
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath(); ctx.arc(x, headTop - 1, 1.8, 0, Math.PI * 2); ctx.fill();
        } else if (skin?.hat === 'wizard') {
          ctx.fillStyle = '#6d28d9';
          ctx.beginPath(); ctx.moveTo(x - 8, headTop + 3); ctx.lineTo(x + 2, headTop - 14); ctx.lineTo(x + 8, headTop + 3); ctx.fill();
          ctx.beginPath(); ctx.ellipse(x, headTop + 3, radius * 1.3, 2.4, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.fillRect(x - 1, headTop - 4, 2.4, 2.4);
        } else if (skin?.hat === 'cowboy') {
          ctx.fillStyle = '#92400e';
          ctx.beginPath(); ctx.ellipse(x, headTop + 3.4, radius * 1.6, 3, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(x - 5.5, headTop - 4, 11, 7);
          ctx.fillStyle = '#451a03';
          ctx.fillRect(x - 5.5, headTop + 0.6, 11, 1.6);
        } else if (skin?.hat === 'headphones') {
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x, y - 1, radius + 1, Math.PI, 0); ctx.stroke();
          ctx.fillStyle = col;
          ctx.fillRect(x - radius - 2.5, y - 3, 4, 7);
          ctx.fillRect(x + radius - 1.5, y - 3, 4, 7);
        } else if (skin?.hat === 'catears') {
          for (const d of [-1, 1]) {
            for (const [fill, k] of [[hairColor, 1], ['#f9a8d4', 0.55]]) {
              ctx.fillStyle = fill;
              ctx.beginPath(); ctx.moveTo(x + d * (5 - 3.5 * k), headTop + 1); ctx.lineTo(x + d * 6.5, headTop + 1 - 8 * k); ctx.lineTo(x + d * (5 + 3.5 * k), headTop + 2); ctx.fill();
            }
          }
        } else if (skin?.hat === 'captain') {
          ctx.fillStyle = '#f8fafc';
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.arc(x, y - 2.6, radius * 0.92, Math.PI, 0);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(x - 7, y - 4.6, 14, 2.4);
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(x, y - 7.3, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();

        // Iskry (nad postacią, żeby były widoczne)
        if (skin?.aura === 'sparkle') {
          for (let i = 0; i < 4; i++) {
            const ang = tt * 0.002 + i * (Math.PI / 2) + seed * 6;
            const sx = x + Math.cos(ang) * (radius + 8);
            const sy = y - 1 + Math.sin(ang) * (radius + 5) * 0.8;
            const sz = 1.6 + Math.sin(tt * 0.01 + i) * 0.8;
            ctx.fillStyle = i % 2 ? '#fef9c3' : col;
            ctx.beginPath();
            ctx.moveTo(sx, sy - sz * 1.6);
            ctx.lineTo(sx + sz * 0.5, sy - sz * 0.5);
            ctx.lineTo(sx + sz * 1.6, sy);
            ctx.lineTo(sx + sz * 0.5, sy + sz * 0.5);
            ctx.lineTo(sx, sy + sz * 1.6);
            ctx.lineTo(sx - sz * 0.5, sy + sz * 0.5);
            ctx.lineTo(sx - sz * 1.6, sy);
            ctx.lineTo(sx - sz * 0.5, sy - sz * 0.5);
            ctx.closePath();
            ctx.fill();
          }
        }

        // Cząsteczki aur: serca, ogień, śnieg
        if (['hearts', 'fire', 'snow'].includes(skin?.aura)) {
          for (let i = 0; i < 6; i++) {
            const ph = (tt * 0.0004 + i / 6 + seed) % 1;
            const ax = x + Math.sin(i * 2.4 + tt * 0.0015) * (radius + 6);
            const ay = skin.aura === 'snow' ? y - radius - 12 + ph * 34 : y + 10 - ph * 32;
            ctx.globalAlpha = 1 - ph * 0.8;
            ctx.fillStyle = skin.aura === 'hearts' ? '#fb7185' : (skin.aura === 'fire' ? (i % 2 ? '#f97316' : '#facc15') : '#f8fafc');
            ctx.beginPath();
            if (skin.aura === 'hearts') {
              ctx.arc(ax - 1.2, ay, 1.5, 0, Math.PI * 2);
              ctx.arc(ax + 1.2, ay, 1.5, 0, Math.PI * 2);
              ctx.moveTo(ax - 2.6, ay + 0.5); ctx.lineTo(ax + 2.6, ay + 0.5); ctx.lineTo(ax, ay + 3.6);
            } else {
              ctx.arc(ax, ay, skin.aura === 'fire' ? 2.6 * (1 - ph * 0.6) : 1.4, 0, Math.PI * 2);
            }
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }

        // Wędka i ręce na wierzchu, żeby było widać chwyt
        if (!opts.fish) drawRodVisual(rodBaseX, rodBaseY, activeAngle, rodObj, showLine ? bobberX : null, showLine ? bobberY : null, isBite, castLift);

        const swing = moving ? Math.sin(tt * 0.018) * 1.8 : 0;
        // Druga łapka: od luźnej przy boku (grip = 0) do chwytu na rękojeści (grip = 1)
        const idleX = x - sgn * (radius + 1.6) - swing * 0.3;
        const idleY = y + 15.4 + Math.abs(swing) * 0.4;
        const rodA = activeAngle - castLift * 0.65;
        const offHX = idleX + (rodBaseX + Math.cos(rodA) * 4.8 - idleX) * grip;
        const offHY = idleY + (rodBaseY + Math.sin(rodA) * 4.8 - castLift * 2 - idleY) * grip;
        const drawArm = (sx, hx, hy) => {
          ctx.lineCap = 'round';
          for (const [color, width] of [[pal.trim, 4.4], [shirt, 3]]) {
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.beginPath();
            ctx.moveTo(sx, y + 4.5);
            ctx.lineTo(hx, hy);
            ctx.stroke();
          }
          ctx.fillStyle = skinTone;
          ctx.strokeStyle = 'rgba(120, 53, 15, 0.45)';
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.arc(hx, hy, 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        };
        if (opts.fish) {
          drawHeldFish(x, y, opts.fish);
          drawArm(x + radius * 0.72, x + 7, y + 14);
          drawArm(x - radius * 0.72, x - 7, y + 14);
        } else {
          drawArm(x + sgn * radius * 0.72, rodBaseX, rodBaseY);
          drawArm(x - sgn * radius * 0.72, offHX, offHY);
        }

        if (!opts.hideLabel) {
          // Tabliczka nad avatarem
          ctx.textAlign = 'center';
          if (opts.streak > 0) {
            ctx.fillStyle = '#fb923c';
            ctx.font = '700 8px "JetBrains Mono", monospace';
            ctx.fillText(`🔥 ${opts.streak}`, x, y - radius - (titleLabel ? 37 : 27));
          }
          if (titleLabel) {
            ctx.fillStyle = titleLabel === 'ADMIN' ? '#fb7185' : (titleLabel === 'OG' ? '#38bdf8' : '#fbbf24');
            ctx.font = '700 8px "JetBrains Mono", monospace';
            ctx.fillText(titleLabel, x, y - radius - 27);
          }

          const labelText = `${nick} · LV.${Math.max(1, Number(levelVal) || 1)}`;
          ctx.font = '700 8.5px "JetBrains Mono", monospace';
          const tw = Math.min(92, Math.max(36, ctx.measureText(labelText).width + 8));
          ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
          ctx.fillRect(x - tw * 0.5, y - radius - 23, tw, 11.5);
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(labelText, x, y - radius - 14.5);
        }
        ctx.restore();
      }

      function drawGateBarrier(x, y, w, h, areaId) {
        const check = checkAreaAccess(areaId);
        if (check.allowed) return;
        const area = AREA_ACCESS[areaId];
        ctx.save();
        ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(x + 0.5, y + 0.5, Math.max(2, w - 1), Math.max(2, h - 1));
        ctx.setLineDash([]);
        ctx.fillStyle = '#fecaca';
        ctx.font = '700 8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        const qTag = typeof area.requiredQuestIndex === 'number' && state.questIndex < area.requiredQuestIndex ? ` · Q${area.requiredQuestIndex}` : ''; ctx.fillText(`LV.${area.minLevel}${qTag} · 🔒`, x + w * 0.5, y + h * 0.5 + 3);
        ctx.restore();
      }


      // ---------------------------------------------------------------- ŁODZIE I MEWY

      function boatSmooth(x) {
        const c = Math.max(0, Math.min(1, x));
        return c * c * (3 - 2 * c);
      }

      // Pozycja łodzi w chwili nowSec (deterministyczna, bez stanu – każdy gracz widzi to samo).
      function getBoatPose(b, nowSec) {
        if (b.mode === 'moor') {
          const ph = b.x * 0.013;
          return {
            x: b.x + Math.sin(nowSec * 0.7 + ph) * 2.2,
            y: b.y + Math.sin(nowSec * 0.9 + ph * 1.7) * 1.6,
            heading: b.heading + Math.sin(nowSec * 0.8 + ph) * 0.05,
            moving: false
          };
        }
        const p = (((nowSec / b.period) + (b.phase || 0)) % 1 + 1) % 1;
        const tri = p < 0.5 ? p * 2 : 2 - p * 2;
        const s = boatSmooth(tri);
        const dx = b.bx - b.ax;
        const dy = b.by - b.ay;
        let f;
        if (p < 0.04) f = 0.5 - p / 0.08;
        else if (p <= 0.46) f = 0;
        else if (p < 0.54) f = (p - 0.46) / 0.08;
        else if (p <= 0.96) f = 1;
        else f = 0.5 + (1 - p) / 0.08;
        return {
          x: b.ax + dx * s + Math.sin(nowSec * 0.9 + b.ax) * 1.2,
          y: b.ay + dy * s + Math.sin(nowSec * 1.1 + b.ay) * 1.2,
          heading: Math.atan2(dy, dx) + Math.PI * boatSmooth(f),
          moving: true
        };
      }

      function drawBoat(b, pose, nowSec, nightFactor) {
        const L = b.len;
        const W = L * (b.type === 'trawler' ? 0.34 : b.type === 'rowboat' ? 0.42 : 0.36);
        const ghost = b.type === 'ghost';
        let alpha = 1;
        if (ghost) {
          const ev = state.activeEvent;
          const eerie = Math.max(nightFactor, (ev === 'eclipse' || ev === 'blood_moon') ? 0.9 : 0);
          alpha = Math.max(0, (eerie - 0.45) / 0.55) * 0.55;
          if (alpha <= 0.01) return;
          alpha *= 0.85 + Math.sin(nowSec * 2.3 + 1) * 0.15;
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(pose.x, pose.y);
        ctx.rotate(pose.heading);

        // piana za rufą
        if (pose.moving) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
          ctx.lineWidth = 1.3;
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(-L * 0.5, side * W * 0.42);
            ctx.lineTo(-L * 0.5 - 20 - Math.sin(nowSec * 3 + side) * 3, side * W * 1.0);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.arc(-L * 0.5 - 6 - i * 7, Math.sin(nowSec * 4 + i * 2) * 2.2, 1.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // cień
        ctx.fillStyle = 'rgba(2, 20, 40, 0.28)';
        ctx.beginPath();
        ctx.ellipse(1, 3.5, L * 0.52, W * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();

        // kadłub
        const hullPath = () => {
          ctx.beginPath();
          ctx.moveTo(-L * 0.5, -W * 0.5);
          ctx.lineTo(L * 0.3, -W * 0.5);
          ctx.quadraticCurveTo(L * 0.6, 0, L * 0.3, W * 0.5);
          ctx.lineTo(-L * 0.5, W * 0.5);
          ctx.closePath();
        };
        hullPath();
        ctx.fillStyle = b.hull;
        ctx.fill();
        ctx.strokeStyle = ghost ? 'rgba(226, 232, 240, 0.6)' : '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // pokład
        ctx.save();
        hullPath();
        ctx.clip();
        ctx.fillStyle = ghost ? 'rgba(15, 23, 42, 0.55)' : 'rgba(120, 70, 30, 0.55)';
        ctx.fillRect(-L * 0.44, -W * 0.34, L * 0.8, W * 0.68);
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let i = -3; i <= 3; i++) {
          ctx.moveTo(-L * 0.44, i * W * 0.09);
          ctx.lineTo(L * 0.36, i * W * 0.09);
        }
        ctx.stroke();
        ctx.fillStyle = b.trim;
        ctx.fillRect(-L * 0.5, -W * 0.5, L * 0.86, W * 0.1);
        ctx.fillRect(-L * 0.5, W * 0.4, L * 0.86, W * 0.1);
        ctx.restore();

        if (b.type === 'fishing') {
          ctx.fillStyle = b.trim;
          ctx.fillRect(-L * 0.38, -W * 0.26, L * 0.22, W * 0.52);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.5)';
          ctx.fillRect(-L * 0.38, -W * 0.26, L * 0.22, W * 0.12);
          // rybak z wędką (ukryty, gdy łódź prowadzi gracz)
          if (!pose.hideCrew) {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(L * 0.08, W * 0.05, W * 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fcd9b0';
          ctx.beginPath();
          ctx.arc(L * 0.08, W * 0.05, W * 0.12, 0, Math.PI * 2);
          ctx.fill();
          const sw = Math.sin(nowSec * 1.3 + b.id.length) * 0.18;
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(L * 0.1, W * 0.1);
          ctx.lineTo(L * 0.1 + Math.cos(1.1 + sw) * 18, W * 0.1 + Math.sin(1.1 + sw) * 18);
          ctx.stroke();
          }
        } else if (b.type === 'rowboat') {
          const row = Math.sin(nowSec * 1.1) * 0.25;
          ctx.strokeStyle = '#d6c08f';
          ctx.lineWidth = 1.6;
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(0, side * W * 0.3);
            ctx.lineTo(-5 + row * 8, side * W * 0.95);
            ctx.stroke();
          }
          if (!pose.hideCrew) {
            ctx.fillStyle = '#fb7185';
            ctx.beginPath();
            ctx.arc(-L * 0.06, 0, W * 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fcd9b0';
            ctx.beginPath();
            ctx.arc(-L * 0.06, 0, W * 0.11, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (b.type === 'sloop') {
          // żagiel z góry: grot i fok
          ctx.fillStyle = 'rgba(248, 250, 252, 0.95)';
          ctx.strokeStyle = 'rgba(71, 85, 105, 0.8)';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(L * 0.04, 0);
          ctx.quadraticCurveTo(-L * 0.18, W * 1.15, -L * 0.46, W * 0.3);
          ctx.lineTo(-L * 0.42, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(L * 0.08, 0);
          ctx.quadraticCurveTo(L * 0.28, -W * 0.7, L * 0.44, -W * 0.08);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = b.trim;
          ctx.fillRect(-L * 0.3, W * 0.02, L * 0.18, W * 0.08);
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.arc(L * 0.04, 0, 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (b.type === 'trawler') {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(-L * 0.36, -W * 0.34, L * 0.3, W * 0.68);
          ctx.fillStyle = b.trim;
          ctx.fillRect(-L * 0.36, -W * 0.34, L * 0.3, W * 0.12);
          ctx.fillStyle = '#334155';
          ctx.fillRect(-L * 0.3, -W * 0.14, L * 0.18, W * 0.28);
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.arc(-L * 0.4, 0, W * 0.1, 0, Math.PI * 2);
          ctx.fill();
          // wysięgnik i sieć
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(L * 0.02, 0);
          ctx.lineTo(L * 0.3, -W * 0.46);
          ctx.stroke();
          ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
          ctx.beginPath();
          ctx.ellipse(L * 0.16, W * 0.1, L * 0.1, W * 0.2, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (ghost) {
          ctx.strokeStyle = 'rgba(203, 213, 225, 0.7)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(L * 0.04, -W * 0.5);
          ctx.lineTo(L * 0.04, W * 0.5);
          ctx.stroke();
          ctx.fillStyle = 'rgba(203, 213, 225, 0.4)';
          ctx.beginPath();
          ctx.moveTo(L * 0.04, -W * 0.45);
          ctx.quadraticCurveTo(-L * 0.12, 0, L * 0.04, W * 0.2);
          ctx.lineTo(-L * 0.06, W * 0.4);
          ctx.lineTo(L * 0.04, W * 0.45);
          ctx.closePath();
          ctx.fill();
        }

        // latarnia na dziobie (nocą świeci)
        const lampX = L * 0.36;
        ctx.fillStyle = ghost ? '#a5f3fc' : '#fde047';
        ctx.beginPath();
        ctx.arc(lampX, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (ghost || nightFactor > 0.2) {
          ctx.globalAlpha = alpha * (ghost ? 0.5 : Math.min(1, nightFactor) * 0.38);
          ctx.fillStyle = ghost ? '#67e8f9' : '#fde047';
          ctx.beginPath();
          ctx.arc(lampX, 0, ghost ? 15 : 12, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // nazwa łodzi, gdy gracz jest blisko
        if (!ghost && !pose.noLabel) {
          const d = Math.hypot(player.x - pose.x, player.y - pose.y);
          if (d < 150) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, (150 - d) / 60) * 0.95;
            ctx.fillStyle = '#f8fafc';
            ctx.font = '600 8px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(b.name, pose.x, pose.y - W - 7);
            ctx.restore();
          }
        }
      }

      function drawBoats(nowSec, nightFactor) {
        // cumy do pomostu (pod kadłubami)
        for (const b of BOATS) {
          if (!b.rope) continue;
          const pose = getBoatPose(b, nowSec);
          const bowX = pose.x + Math.cos(pose.heading) * b.len * 0.32;
          const bowY = pose.y + Math.sin(pose.heading) * b.len * 0.32;
          ctx.strokeStyle = 'rgba(214, 201, 168, 0.9)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(b.rope.x, b.rope.y);
          ctx.quadraticCurveTo((b.rope.x + bowX) / 2, (b.rope.y + bowY) / 2 + 4 + Math.sin(nowSec * 1.2) * 1.2, bowX, bowY);
          ctx.stroke();
        }
        for (const b of BOATS) {
          if (b.type !== 'ghost') drawBoat(b, getBoatPose(b, nowSec), nowSec, nightFactor);
        }
        for (const b of BOATS) {
          if (b.type === 'ghost') drawBoat(b, getBoatPose(b, nowSec), nowSec, nightFactor);
        }
      }

      function drawGulls(nowSec, nightFactor) {
        const vis = Math.max(0, 1 - nightFactor * 1.4);
        if (vis <= 0.02) return;
        for (const g of GULLS) {
          const a = nowSec * g.sp + g.ph;
          const x = g.cx + Math.cos(a) * g.rx;
          const y = g.cy + Math.sin(a) * g.ry;
          const dir = Math.atan2(Math.cos(a) * g.ry * Math.sign(g.sp), -Math.sin(a) * g.rx * Math.sign(g.sp));
          const flap = Math.sin(nowSec * 8 + g.ph * 3) * 3.2;
          ctx.save();
          ctx.globalAlpha = vis * 0.16;
          ctx.fillStyle = '#000000';
          ctx.beginPath();
          ctx.ellipse(x + 7, y + 13, 5, 2, dir, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = vis;
          ctx.translate(x, y);
          ctx.rotate(dir);
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-1, -7 - flap * 0.4);
          ctx.quadraticCurveTo(-2, -3, 0, 0);
          ctx.quadraticCurveTo(-2, 3, -1, 7 + flap * 0.4);
          ctx.stroke();
          ctx.restore();
        }
      }
