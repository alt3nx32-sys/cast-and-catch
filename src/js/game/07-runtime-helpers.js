      function t(key, params = {}) {
        const dict = I18N[state.lang] || I18N.pl;
        let text = dict[key] || I18N.pl[key] || key;
        for (const [k, v] of Object.entries(params)) {
          text = text.replace(`{${k}}`, String(v));
        }
        return text;
      }

      function getRod() { return RODS[state.rodId] || RODS.field; }
      function getCargoCapacity() { return 12 + (state.levels.cargo - 1) * 6 + getBoatCargoBonus(); }
      function getCargoCount() { return Object.values(state.cargo).reduce((acc, n) => acc + (Number(n) || 0), 0); }
      function getMoveSpeed() { return 118 + (state.levels.speed - 1) * SPEED_UPGRADE_STEP; }
      function hasTool(id) { return state.ownedTools.includes(id); }
      function hasLicense(id) { return Array.isArray(state.ownedLicenses) && state.ownedLicenses.includes(id); }

      function getAreaIdForPoint(wx, wy) {
        const col = wx / TILE;
        const row = wy / TILE;
        if (onBlob(SWAMP_ZONE, wx, wy)) return 'swamp';
        if (inBox(CANYON_ZONE, wx, wy) || onBlob(CAVE_ISLE, wx, wy)) return 'canyon';
        if (isOnIslet(wx, wy, 1.0)) return 'islet';
        if (col >= SEA_START_COL - 2.6 || isOnPier(wx, wy, SEA_PIER)) return 'sea';
        return null;
      }

      function getAreaDef(areaId) {
        return AREA_ACCESS[areaId] || (areaId === 'islet' ? ISLET_ACCESS : null);
      }

      function checkAreaAccess(areaId) {
        const req = getAreaDef(areaId);
        if (!req) return { allowed: true, reasons: [], missingLicense: null, missingLevel: 0 };
        const reasons = [];
        let missingLicense = null;
        let missingLevel = 0;

        if (state.level < req.minLevel) {
          missingLevel = req.minLevel;
          reasons.push(t('reasonNeedLvl', { lvl: req.minLevel, cur: state.level }));
        }
        if (typeof req.requiredQuestIndex === 'number' && state.questIndex < req.requiredQuestIndex) {
          reasons.push(t('reasonNeedQuest', { quest: getQuestReqTitle(req.requiredQuestIndex) }));
        }
        if (areaId === 'islet' && (Number(state.isleQuest) || 0) < 2) {
          reasons.push(t('reasonNeedIsleQuest', { quest: state.lang === 'en' ? ISLE_QUEST.titleEn : ISLE_QUEST.title }));
        }
        if (req.licenseId && !hasLicense(req.licenseId)) {
          const lic = LICENSES[req.licenseId];
          missingLicense = lic || null;
          reasons.push(t('reasonNeedLic', { lic: lic ? licenseName(lic) : req.licenseId }));
        }
        return {
          allowed: reasons.length === 0,
          reasons,
          missingLicense,
          missingLevel
        };
      }

      function notifyAreaLocked(areaId, wx, wy) {
        const area = getAreaDef(areaId);
        const check = checkAreaAccess(areaId);
        if (!area || check.allowed) return;
        const now = performance.now();
        if (now - lastGateToastAt > 1200) {
          lastGateToastAt = now;
          showToast(t('areaLockedToast', { area: areaName(area), reasons: check.reasons.join(' · ') }), 2800);
          playTone(190, 0.12, 'sawtooth', 0.05);
          if (typeof wx === 'number' && typeof wy === 'number') {
            spawnParticles(wx, wy, '#f87171', 7, 26);
          }
        }
      }

      function getLevelSweetBonus() {
        return Math.min(0.08, Math.max(0, (state.level - 1) * 0.006));
      }

      function getNightFactor(dt) {
        const sun = -Math.cos(dt * Math.PI * 2);
        return Math.max(0, Math.min(1, (0.35 - sun) / 0.85)) * 0.72;
      }

      function getDayPhaseLabel(dt) {
        if (dt >= 0.2 && dt < 0.35) return t('dawn');
        if (dt >= 0.35 && dt < 0.68) return t('day');
        if (dt >= 0.68 && dt < 0.82) return t('dusk');
        return t('night');
      }

