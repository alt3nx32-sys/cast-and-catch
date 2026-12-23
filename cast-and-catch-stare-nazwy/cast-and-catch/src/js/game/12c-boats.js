      // ---------------------------------------------------------------- ŁODZIE GRACZA (kup, pływaj, łów)

      const BOARD_RADIUS = 78;
      const BOAT_RADIUS = 13;
      let deepTipShown = false;

      function boatName(def) { return state.lang === 'en' && def.nameEn ? def.nameEn : def.name; }
      function boatDesc(def) { return state.lang === 'en' && def.descEn ? def.descEn : def.desc; }

      function isAboard() {
        return Boolean(state.boat && state.boat.aboard && PLAYER_BOATS[state.boat.id]);
      }
      function getActiveBoatDef() { return isAboard() ? PLAYER_BOATS[state.boat.id] : null; }
      function getBoatCargoBonus() { const b = getActiveBoatDef(); return b ? b.cargoBonus : 0; }
      function getBoatSeaRarity() { const b = getActiveBoatDef(); return b ? b.seaRarity : 0; }

      // Łódź może stać tylko na morzu: nie na brzegu, pomoście, wyspie ani w skałach/wraku.
      function isBoatBlockedAt(wx, wy, radius = BOAT_RADIUS) {
        if (wx - radius < -W_PAD || wx + radius > COLS * TILE || wy - radius < -NS_PAD || wy + radius > ROWS * TILE + NS_PAD) return true;
        const pts = [[0, 0], [radius, 0], [-radius, 0], [0, radius], [0, -radius]];
        for (const [ox, oy] of pts) {
          const x = wx + ox;
          const y = wy + oy;
          if (getWaterAt(x, y) !== 'sea') return true;
          if (isOnPier(x, y, SEA_PIER)) return true;
        }
        for (const p of VILLAGE_PROPS) {
          if (!p.solid) continue;
          if (Math.hypot(wx - p.x, wy - p.y) < radius + (p.r || 10) * 0.78) return true;
        }
        return false;
      }

      function findDisembarkPoint() {
        if (!isAboard()) return null;
        for (let r = 22; r <= 84; r += 12) {
          let best = null;
          let bestScore = Infinity;
          for (let k = 0; k < 24; k++) {
            const a = (k / 24) * Math.PI * 2;
            const x = player.x + Math.cos(a) * r;
            const y = player.y + Math.sin(a) * r;
            if (isBlockedAt(x, y, 9)) continue;
            // wolimy punkt najbliżej kierunku, w którym płynie łódź
            const score = Math.abs(Math.atan2(Math.sin(a - state.boat.heading), Math.cos(a - state.boat.heading)));
            if (score < bestScore) { bestScore = score; best = { x, y }; }
          }
          if (best) return best;
        }
        return null;
      }

      function getNearbyMooredBoat() {
        const b = state.boat;
        if (!b || b.aboard || !PLAYER_BOATS[b.id]) return null;
        return Math.hypot(player.x - b.x, player.y - b.y) <= BOARD_RADIUS ? b : null;
      }

      // Co zrobi klawisz E w tym miejscu: zejście na ląd, wejście na łódź albo rozmowa z NPC.
      function getInteractTarget() {
        if (isAboard()) return findDisembarkPoint() ? { kind: 'disembark' } : null;
        const npc = getNearbyNpc();
        const boat = getNearbyMooredBoat();
        if (npc && boat) {
          const dn = Math.hypot(player.x - npc.x, player.y - npc.y);
          const db = Math.hypot(player.x - boat.x, player.y - boat.y);
          return dn <= db ? { kind: 'npc', npc } : { kind: 'board', boat };
        }
        if (npc) return { kind: 'npc', npc };
        if (boat) return { kind: 'board', boat };
        return null;
      }

      function getInteractPrompt() {
        const tg = getInteractTarget();
        if (!tg) return '';
        if (tg.kind === 'disembark') return t('boatDisembarkPrompt');
        if (tg.kind === 'board') return t('boatBoardPrompt', { name: boatName(PLAYER_BOATS[tg.boat.id]) });
        return t('talkPrompt', { name: npcName(tg.npc), role: npcRole(tg.npc) });
      }

      function handleInteract() {
        const tg = getInteractTarget();
        if (!tg) {
          if (isAboard()) showToast(t('boatNoDock'), 2200);
          return;
        }
        if (tg.kind === 'disembark') disembark();
        else if (tg.kind === 'board') boardBoat();
        else startTalk(tg.npc);
      }

      function boardBoat() {
        const b = getNearbyMooredBoat();
        if (!b) return false;
        if (fishing.phase !== 'idle') cancelFishing();
        b.aboard = true;
        player.x = b.x;
        player.y = b.y;
        player.facingAngle = b.heading;
        spawnParticles(player.x, player.y, '#7dd3fc', 12, 40);
        playTone(300, 0.14, 'sine', 0.06);
        showToast(t('boatBoarded', { name: boatName(PLAYER_BOATS[b.id]) }), 2800);
        saveState();
        sendPlayerStateNow();
        return true;
      }

      function disembark() {
        const pt = findDisembarkPoint();
        if (!pt) { showToast(t('boatNoDock'), 2200); return false; }
        if (fishing.phase !== 'idle') cancelFishing();
        const b = state.boat;
        b.aboard = false;
        b.x = player.x;
        b.y = player.y;
        player.x = pt.x;
        player.y = pt.y;
        spawnParticles(player.x, player.y, '#7dd3fc', 10, 36);
        playTone(260, 0.12, 'sine', 0.05);
        showToast(t('boatLanded'), 2400);
        saveState();
        sendPlayerStateNow();
        return true;
      }

      function parkBoatAtBerth(id) {
        state.boat = { id, x: BOAT_BERTH.x, y: BOAT_BERTH.y, heading: BOAT_BERTH.heading, aboard: false };
      }

      function summonBoat(id) {
        if (!state.ownedBoats.includes(id) || !PLAYER_BOATS[id]) return;
        if (isAboard()) { showToast(t('boatAboardNote')); return; }
        boatSellArmed = null;
        parkBoatAtBerth(id);
        saveState();
        showToast(t('boatSummoned', { name: boatName(PLAYER_BOATS[id]) }), 2400);
        if (shipwrightNpcRef) openShipwrightModal(shipwrightNpcRef);
      }

      function buyBoat(id) {
        const def = PLAYER_BOATS[id];
        if (!def || state.ownedBoats.includes(id)) return;
        if (state.level < def.minLevel) { showToast(t('boatNeedLvl', { lvl: def.minLevel })); return; }
        if (state.cash < def.price) { showToast(t('boatNoCash')); return; }
        state.cash -= def.price;
        state.ownedBoats.push(id);
        if (!state.boat && !isAboard()) parkBoatAtBerth(id);
        saveState();
        renderHud();
        playTone(700, 0.16, 'triangle', 0.08);
        showToast(t('boatBought', { name: boatName(def) }), 2800);
        if (shipwrightNpcRef) openShipwrightModal(shipwrightNpcRef);
      }

      let shipwrightNpcRef = null;
      let boatSellArmed = null; // { id, until } – pierwsze kliknięcie „SPRZEDAJ” prosi o potwierdzenie

      function boatSellPrice(def) { return Math.floor(def.price * BOAT_SELL_RATE); }
      function refreshShipwrightModal() { if (shipwrightNpcRef) openShipwrightModal(shipwrightNpcRef); }

      function sellBoat(id) {
        const def = PLAYER_BOATS[id];
        if (!def || !state.ownedBoats.includes(id)) return;
        if (isAboard()) { showToast(t('boatAboardNote')); return; }
        const armed = boatSellArmed && boatSellArmed.id === id && Date.now() < boatSellArmed.until;
        if (!armed) {
          boatSellArmed = { id, until: Date.now() + 4000 };
          setTimeout(() => {
            if (boatSellArmed && boatSellArmed.id === id && Date.now() >= boatSellArmed.until) {
              boatSellArmed = null;
              if (shipwrightNpcRef && !modalEl.classList.contains('hidden') && modalTitle.textContent === npcName(shipwrightNpcRef)) refreshShipwrightModal();
            }
          }, 4100);
          refreshShipwrightModal();
          return;
        }
        boatSellArmed = null;
        const refund = boatSellPrice(def);
        state.ownedBoats = state.ownedBoats.filter((x) => x !== id);
        if (state.boat && state.boat.id === id) state.boat = null;
        state.cash += refund;
        saveState();
        renderHud();
        playTone(520, 0.14, 'triangle', 0.07);
        showToast(t('boatSold', { name: boatName(def), price: refund }), 2800);
        refreshShipwrightModal();
      }

      function openShipwrightModal(npc) {
        shipwrightNpcRef = npc;
        modalRole.textContent = npcRole(npc);
        modalTitle.textContent = npcName(npc);
        const aboard = isAboard();
        let html = `<p class="text-slate-300 text-[12px] leading-relaxed mb-2">${escapeHtml(t('shipwrightIntro'))}</p>
          <div class="mono text-[11px] font-bold text-emerald-300 mb-2">$${Math.floor(state.cash)}</div>
          <div class="space-y-2 max-h-80 overflow-auto pr-1">`;
        for (const b of Object.values(PLAYER_BOATS)) {
          const owned = state.ownedBoats.includes(b.id);
          const lvlOk = state.level >= b.minLevel;
          const afford = state.cash >= b.price;
          const current = state.boat && state.boat.id === b.id;
          let action;
          if (owned) {
            action = aboard
              ? `<span class="mono text-[10px] text-slate-400">${escapeHtml(t('boatAboardNote'))}</span>`
              : `<div class="flex flex-col items-end gap-1.5">
                  <button type="button" data-boat-summon="${b.id}" class="btn-pill px-2.5 py-1.5 rounded-lg mono text-[10px] font-semibold bg-sky-500/20 border border-sky-400/50 text-sky-200">${escapeHtml(t('boatSummon'))}</button>
                  <button type="button" data-boat-sell="${b.id}" class="btn-pill px-2.5 py-1.5 rounded-lg mono text-[10px] font-semibold ${boatSellArmed && boatSellArmed.id === b.id && Date.now() < boatSellArmed.until ? 'bg-rose-500/35 border border-rose-300/70 text-rose-100' : 'bg-rose-500/15 border border-rose-400/40 text-rose-200'}">${escapeHtml(t(boatSellArmed && boatSellArmed.id === b.id && Date.now() < boatSellArmed.until ? 'boatSellConfirm' : 'boatSell', { price: boatSellPrice(b) }))}</button>
                </div>`;
          } else if (!lvlOk) {
            action = `<span class="mono text-[10px] text-rose-300">${escapeHtml(t('boatNeedLvl', { lvl: b.minLevel }))}</span>`;
          } else {
            action = `<button type="button" data-boat-buy="${b.id}" ${afford ? '' : 'disabled'} class="btn-pill px-2.5 py-1.5 rounded-lg mono text-[10px] font-semibold ${afford ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200' : 'bg-slate-800/70 border border-slate-600/60 text-slate-500 opacity-60 cursor-not-allowed'}">${escapeHtml(t('boatBuy', { price: b.price }))}</button>`;
          }
          html += `<div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-3">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="font-bold text-white text-[13px]"><span class="inline-block w-2.5 h-2.5 rounded-full mr-1.5 align-middle" style="background:${b.hull};border:1px solid ${b.trim}"></span>${escapeHtml(boatName(b))}${owned ? ` <span class="mono text-[9px] text-emerald-300">${escapeHtml(t(current ? 'boatCurrent' : 'boatOwned'))}</span>` : ''}</div>
                <div class="text-slate-400 text-[11px] mt-0.5">${escapeHtml(boatDesc(b))}</div>
                <div class="mono text-[10px] text-sky-300 mt-1">${escapeHtml(t('boatStats', { speed: b.speed, cargo: b.cargoBonus, rare: Math.round(b.seaRarity * 100) }))}</div>
              </div>
              <div class="shrink-0 text-right">${action}</div>
            </div>
          </div>`;
        }
        html += '</div>';
        modalBody.innerHTML = html;
        modalEl.classList.remove('hidden');
        modalBody.querySelectorAll('[data-boat-buy]').forEach((el) => el.addEventListener('click', () => buyBoat(el.getAttribute('data-boat-buy'))));
        modalBody.querySelectorAll('[data-boat-sell]').forEach((el) => el.addEventListener('click', () => sellBoat(el.getAttribute('data-boat-sell'))));
        modalBody.querySelectorAll('[data-boat-summon]').forEach((el) => el.addEventListener('click', () => summonBoat(el.getAttribute('data-boat-summon'))));
      }

      // Sterowanie łodzią (wywoływane z pętli gry, gdy gracz jest na pokładzie).
      function updateBoatMovement(ix, iy, dt) {
        const def = getActiveBoatDef();
        const b = state.boat;
        if (!def || !b) return;
        if (ix || iy) {
          const nx = player.x + ix * def.speed * dt;
          const ny = player.y + iy * def.speed * dt;
          if (!isBoatBlockedAt(nx, player.y)) player.x = nx;
          if (!isBoatBlockedAt(player.x, ny)) player.y = ny;
          const target = Math.atan2(iy, ix);
          let diff = target - b.heading;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          b.heading += diff * Math.min(1, dt * 5);
          player.facingAngle = target;
        }
        b.x = player.x;
        b.y = player.y;
      }

      // Zabezpieczenie: jeśli gracz „na pokładzie” stoi na lądzie (np. po teleporcie lub wczytaniu konta), łódź wraca do przystani.
      function guardBoatPosition() {
        const b = state.boat;
        if (!b) return;
        if (b.aboard && isBoatBlockedAt(player.x, player.y, 4)) {
          parkBoatAtBerth(b.id);
          if (isBlockedAt(player.x, player.y, 9)) { player.x = PIER_ARRIVE.x; player.y = PIER_ARRIVE.y; }
        } else if (!b.aboard && isBoatBlockedAt(b.x, b.y, 4)) {
          parkBoatAtBerth(b.id);
        }
      }

      function maybeDeepTip() {
        if (deepTipShown || fishing.zone !== 'deep') return;
        deepTipShown = true;
        showToast(t('deepWaterToast'), 3600);
      }

      function drawPlayerBoats(nowSec, nightFactor) {
        const b = state.boat;
        if (b && PLAYER_BOATS[b.id]) {
          const def = PLAYER_BOATS[b.id];
          if (b.aboard) {
            const moving = keys.has('KeyW') || keys.has('KeyA') || keys.has('KeyS') || keys.has('KeyD') || keys.has('ArrowUp') || keys.has('ArrowDown') || keys.has('ArrowLeft') || keys.has('ArrowRight');
            drawBoat(def, { x: player.x, y: player.y, heading: b.heading, moving, hideCrew: true, noLabel: true }, nowSec, nightFactor);
          } else {
            const pose = getBoatPose({ mode: 'moor', x: b.x, y: b.y, heading: b.heading }, nowSec);
            drawBoat(def, { ...pose, hideCrew: true }, nowSec, nightFactor);
          }
        }
        for (const [rpId, rp] of remotePlayers.entries()) {
          if (!rp || !rp.boat || !PLAYER_BOATS[rp.boat.id] || typeof rp.x !== 'number' || typeof rp.y !== 'number') continue;
          if (selfNetId && String(rpId) === selfNetId) continue;
          if (rp.isSelf) continue;
          drawBoat(PLAYER_BOATS[rp.boat.id], { x: rp.x, y: rp.y, heading: Number(rp.boat.heading) || 0, moving: false, hideCrew: true }, nowSec, nightFactor);
        }
      }
