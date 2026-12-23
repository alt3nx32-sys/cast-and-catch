      // ===== Ryby: waga, modele i trzymanie w rękach =====
      const FISH_KG = { boot: [0.4, 1.2], roach: [0.1, 1.2], bream: [0.5, 5], pikeperch: [1, 9], cod: [1, 18], salmon: [2, 24], tuna: [40, 320], marlin: [60, 420], hammerhead: [90, 450], oarfish: [40, 250], giant_squid: [80, 275], ray: [5, 60], mud_carp: [1, 14], bog_eel: [0.4, 6], moss_catfish: [8, 90], will_o_fish: [0.1, 0.9], quartz_perch: [0.3, 3], glass_trout: [0.5, 8], prism_sturgeon: [15, 180], abyss_leviathan: [150, 900], vanilla_perch: [0.2, 2], vanilla_mackerel: [0.3, 3], vanilla_carp: [1, 12], vanilla_minnow: [0.2, 2.5] };
      let heldKey = null;

      function rollKg(itemId) {
        const [a, b] = FISH_KG[itemId] || [0.3, 4];
        return Math.round((a + (b - a) * Math.pow(Math.random(), 2.2)) * 100) / 100; // duże okazy są rzadkie
      }
      // lista wag zawsze ma tyle pozycji, ile sztuk w ładowni (stare ryby dostają wagę przy pierwszym odczycie)
      function getKgList(key) {
        if (!state.cargoKg) state.cargoKg = {};
        const n = state.cargo[key] || 0;
        const list = (state.cargoKg[key] || []).slice(0, n);
        while (list.length < n) list.push(rollKg(parseCargoKey(key).itemId));
        if (n) state.cargoKg[key] = list; else delete state.cargoKg[key];
        return list;
      }
      const lastKg = (key) => getKgList(key).slice(-1)[0] || 0;
      function addKg(key, kg) { // wołane PRZED zwiększeniem state.cargo
        const list = getKgList(key);
        list.push(kg);
        state.cargoKg[key] = list;
      }

      // model ryby: środek w (0,0), głowa w prawo, długość ok. 40
      function drawFishModel(g, id, color) {
        const P = (c, pts) => { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
        const E = (c, x, y, rx, ry) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
        const L = (c, w, pts) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 4) g.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]); g.stroke(); };
        const eye = (x, y) => { E('#fff', x, y, 2.2, 2.2); E('#0f172a', x + 0.5, y, 1.2, 1.2); };
        if (id === 'boot') { P('#78716c', [-10, -14, 2, -14, 3, 0, 16, 3, 16, 10, -11, 10]); P('#44403c', [-11, 8, 16, 8, 16, 12, -11, 12]); L('#e7e5e4', 1, [-2, -10, 0, -8, 3, -9]); return; }
        if (id === 'giant_squid') { for (let i = -3; i <= 3; i++) L(color, 2, [-2, i * 1.5, -12, i * 5, -22, i * 3.5]); P(color, [-4, -8, 14, -6, 24, 0, 14, 6, -4, 8]); P(color, [12, -5, 20, -12, 22, 0, 20, 12, 12, 5]); eye(1, -2); return; }
        if (id === 'ray') { P(color, [20, 0, 2, -17, -10, 0, 2, 17]); L(color, 2, [-9, 0, -18, 3, -26, -2]); eye(10, -4); eye(10, 4); return; }
        if (id === 'bog_eel' || id === 'oarfish') { L('#0f172a', 9, [-22, 2, -12, -9, 0, 0, 10, 8, 18, 0]); L(color, 7, [-22, 2, -12, -9, 0, 0, 10, 8, 18, 0]); if (id === 'oarfish') L('#ef4444', 2, [-20, -3, -10, -12, 2, -4, 12, 3, 20, -10]); E(color, 18, 0, 6, 4.5); eye(20, -1); return; }
        const slim = ['marlin', 'tuna', 'salmon', 'hammerhead', 'cod', 'glass_trout', 'vanilla_mackerel', 'vanilla_minnow', 'prism_sturgeon'].includes(id);
        const h = id === 'bream' ? 12 : slim ? 7 : 9.5;
        P(color, [-13, 0, -23, -9, -19, 0, -23, 9]);
        P(color, [-5, -h + 2, 3, -h - (id === 'marlin' ? 10 : 6), 8, -h + 1]);
        E('#0f172a', 2, 0, 18, h + 1);
        E(color, 2, 0, 17, h);
        E('rgba(255,255,255,0.45)', 3, h * 0.42, 13, h * 0.45);
        P('rgba(15,23,42,0.35)', [2, 2, -5, 9, 6, 4]);
        L('rgba(15,23,42,0.45)', 1, [9, -h * 0.6, 5, 0, 9, h * 0.6]);
        if (id === 'marlin') L(color, 2.5, [18, -1, 25, -2, 34, -3]);
        if (id === 'hammerhead') { P(color, [15, -11, 22, -11, 20, 11, 15, 11]); eye(19, -9); return; }
        if (id === 'moss_catfish') for (const s of [-1, 1]) { L('#14532d', 1.2, [17, 2, 26, 2 + s * 6, 24, 2 + s * 11]); E('#4d7c0f', -4 + s * 6, -h + 2, 4, 2); }
        if (id === 'pikeperch' || id.includes('perch')) for (const x of [-7, -1, 5]) L('rgba(15,23,42,0.35)', 2, [x, -h + 2, x + 2, -1, x, 3]);
        if (id === 'abyss_leviathan') for (const x of [-8, 0]) P('#4c1d95', [x, -h + 1, x + 2, -h - 9, x + 6, -h]);
        if (id === 'prism_sturgeon') for (let x = -9; x < 12; x += 5) E('#fff', x, -2, 1.5, 1.5);
        eye(12, -2);
      }

      const fishIcons = {};
      function fishIcon(id, color, w = 44) {
        if (!fishIcons[id + color]) {
          const c = document.createElement('canvas');
          c.width = 128; c.height = 72;
          const g = c.getContext('2d');
          g.translate(60, 36); g.scale(2, 2);
          drawFishModel(g, id, color);
          fishIcons[id + color] = c.toDataURL();
        }
        return `<img src="${fishIcons[id + color]}" alt="" style="width:${w}px;display:block;margin:auto">`;
      }

      // dane trzymanej ryby albo null (chowa się sama po sprzedaży i przy zarzucaniu)
      function getHeldFish() {
        if (!heldKey) return null;
        const { itemId, mutId } = parseCargoKey(heldKey);
        const item = CATCH_ITEMS[itemId];
        if (!item || !(state.cargo[heldKey] > 0) || fishing.phase !== 'idle') { heldKey = null; return null; }
        const mut = getMutation(mutId);
        return { id: itemId, color: mut.id !== 'none' ? mut.color : item.color, kg: lastKg(heldKey) };
      }
      function toggleHeld(key) {
        if (fishing.phase !== 'idle') return showToast(state.lang === 'en' ? 'Reel in first' : 'Najpierw zwiń wędkę', 1500);
        heldKey = heldKey === key ? null : key;
      }
      function drawHeldFish(x, y, fish) {
        const s = Math.min(1.4, 0.45 + Math.log10(1 + fish.kg) * 0.34);
        ctx.save();
        ctx.translate(x, y + 12);
        ctx.scale(s, s);
        drawFishModel(ctx, fish.id, fish.color);
        ctx.restore();
        ctx.font = '700 8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef08a';
        ctx.fillText(`${fish.kg} kg`, x, y + 36);
      }

