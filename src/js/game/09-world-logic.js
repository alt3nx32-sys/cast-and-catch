      function grantXp(amount, shouldSave = true) {
        const gained = Math.max(0, Math.round(amount));
        if (!gained) return 0;
        state.xp = (Number(state.xp) || 0) + gained;
        state.level = Math.max(1, Number(state.level) || 1);
        let leveledUp = false;
        while (state.xp >= xpForNextLevel(state.level) && state.level < 999) {
          state.xp -= xpForNextLevel(state.level);
          state.level += 1;
          leveledUp = true;
        }
        if (leveledUp) {
          const bonusPct = Math.round(getLevelSweetBonus() * 1000) / 10;
          showToast(t('levelUp', { lvl: state.level, bonus: bonusPct }), 3200);
          playTone(880, 0.18, 'triangle', 0.08);
          spawnParticles(player.x, player.y - 10, '#e879f9', 18, 56);
        }
        if (shouldSave) saveState();
        renderHud();
        return gained;
      }

      function getCurrentZoneKey() {
        if (player.y < 10.6 * TILE && player.x > 13.5 * TILE && player.x < 35 * TILE) return 'zoneSwamp';
        if (player.y > 23.4 * TILE && player.x > 13.5 * TILE && player.x < 35 * TILE) return 'zoneCanyon';
        if (isOnIsle(player.x, player.y, 1.08)) return 'zoneIsle';
        if (isOnIslet(player.x, player.y, 1.08)) return 'zoneIslet';
        if (isOnPier(player.x, player.y, SEA_PIER)) return 'zoneSeaPier';
        if (isDeepWater(player.x, player.y)) return 'zoneDeep';
        if (player.x > SEA_START_COL * TILE - 80) return 'zoneSea';
        return 'zoneVillage';
      }

      // The audio add-on lives outside this closure, so expose only the current music zone.
      // Track selection uses the actual shifted island geometry, not display labels.
      window.__ccGetMusicTrack = function getMusicTrackForCurrentPosition() {
        const wx = player.x;
        const wy = player.y;
        if (inBox(CANYON_ZONE, wx, wy)) return 'glass-deeps';
        if (onBlob(SWAMP_ZONE, wx, wy)) return 'whispering-swamp';
        if (isOnIsle(wx, wy, 1.08)) return 'rune-isle';
        if (isOnIslet(wx, wy, 1.08)) return 'dimlight-isle';
        if (inBox(CAVE_ISLE, wx, wy)) return 'glass-deeps';
        if (isDeepWater(wx, wy) || isOnPier(wx, wy, SEA_PIER) || wx > SEA_START_COL * TILE - 80) return 'open-sea';
        return 'home-island';
      };
      window.__ccGetLanguage = () => state.lang || 'en';

      // Odległość (w kaflach) od najbliższego lądu: brzeg, pomost morski albo Wyspa Run.
      function distToLand(wx, wy) {
        const col = wx / TILE;
        const row = wy / TILE;
        let d = Math.max(0, col - SEA_START_COL);
        const px = Math.max(SEA_PIER.colStart, Math.min(SEA_PIER.colEnd + 0.9, col));
        d = Math.min(d, Math.hypot(col - px, row - SEA_PIER.row));
        const I = ENCHANT_ISLE;
        const nd = Math.hypot((col - I.col) / I.rx, (row - I.row) / I.ry);
        d = Math.min(d, Math.max(0, nd - 1) * Math.min(I.rx, I.ry));
        const nd2 = Math.hypot((col - ISLET.col) / ISLET.rx, (row - ISLET.row) / ISLET.ry);
        d = Math.min(d, Math.max(0, nd2 - 1) * Math.min(ISLET.rx, ISLET.ry));
        return d;
      }

      function isDeepWater(wx, wy) {
        return wx / TILE >= SEA_START_COL && distToLand(wx, wy) >= DEEP_MIN_TILES;
      }

      function isOnPier(wx, wy, pier) {
        const col = wx / TILE;
        const row = wy / TILE;
        return col >= pier.colStart && col <= pier.colEnd + 0.9 && Math.abs(row - pier.row) <= 0.52;
      }

      function getWaterAt(wx, wy) {
        const col = wx / TILE;
        const row = wy / TILE;
        if (isOnIsle(wx, wy) || isOnIslet(wx, wy)) return null;
        const sw = onBlob(SWAMP_ZONE, wx, wy), cv = inBox(CANYON_ZONE, wx, wy);
        if (onBlob(CAVE_ISLE, wx, wy) || (col > 101 && row > 20 && !cv)) return null;
        if ((col >= SEA_START_COL || col < -2.5 || row < -2.5 || row > ROWS + 2.5) && !sw && !cv) return 'sea';
        if (Math.hypot(col - LAKE_CENTER.col, row - LAKE_CENTER.row) <= LAKE_CENTER.waterRadius) return 'lake';
        if (Math.hypot((col - SWAMP_POOL.col) / SWAMP_POOL.rx, (row - SWAMP_POOL.row) / SWAMP_POOL.ry) <= 0.9) return 'swamp';
        if (Math.hypot((col - CANYON_POOL.col) / CANYON_POOL.rx, (row - CANYON_POOL.row) / CANYON_POOL.ry) <= 0.92) return 'canyon';
        return null;
      }

      function isBlockedAt(wx, wy, radius = 9) {
        const worldW = COLS * TILE;
        const worldH = ROWS * TILE;
        if (wx - radius < -W_PAD || wx + radius > worldW || wy - radius < -NS_PAD || wy + radius > worldH + NS_PAD) return true;
        const areaId = getAreaIdForPoint(wx, wy);
        if (areaId && !checkAreaAccess(areaId).allowed) {
          notifyAreaLocked(areaId, wx, wy);
          return true;
        }
        if (isOnPier(wx, wy, SEA_PIER) || isOnPier(wx, wy, SWAMP_PIER) || isOnPier(wx, wy, CANYON_PIER)) return false;
        if (getWaterAt(wx, wy)) return true;
        if (inCoastCorner(wx, wy)) return true;
        if (wx > 101 * TILE && wy > 20 * TILE && !inBox(CANYON_ZONE, wx, wy)) return true;
        if (hitsTree(wx, wy, radius)) return true;
        for (const h of DECOR_HOUSES) {
          if (
            wx + radius > h.x - h.w * 0.44 &&
            wx - radius < h.x + h.w * 0.44 &&
            wy + radius > h.y - h.h * 0.25 &&
            wy - radius < h.y + h.h * 0.45
          ) {
            return true;
          }
        }
        for (const p of VILLAGE_PROPS) {
          if (!p.solid) continue;
          const pr = p.r || 10;
          if (Math.hypot(wx - p.x, wy - p.y) < radius + pr * 0.78) return true;
        }
        return false;
      }

      function isCastPathBlocked(x1, y1, x2, y2) {
        const steps = 10;
        for (let i = 1; i < steps; i++) {
          const frac = i / steps;
          const sx = x1 + (x2 - x1) * frac;
          const sy = y1 + (y2 - y1) * frac;
          if (getWaterAt(sx, sy)) break;
          for (const h of DECOR_HOUSES) {
            if (sx > h.x - h.w * 0.42 && sx < h.x + h.w * 0.42 && sy > h.y - h.h * 0.25 && sy < h.y + h.h * 0.42) {
              return true;
            }
          }
          for (const p of VILLAGE_PROPS) {
            if (!p.solid) continue;
            if (Math.hypot(sx - p.x, sy - p.y) < (p.r || 10) * 0.72) return true;
          }
        }
        return false;
      }

      function getNearbyNpc() {
        let best = null;
        let bestDist = 56;
        for (const npc of NPCS) {
          const d = Math.hypot(player.x - npc.x, player.y - npc.y);
          if (d <= bestDist) {
            best = npc;
            bestDist = d;
          }
        }
        return best;
      }

      function getClickedRemotePlayer(wx, wy) {
        for (const rp of remotePlayers.values()) {
          if (Math.hypot(wx - rp.x, wy - rp.y) <= 15) return rp;
        }
        return null;
      }

