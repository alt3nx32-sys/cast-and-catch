      function escapeHtml(val) {
        return String(val ?? '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function escapeAttr(val) {
        return escapeHtml(val);
      }

      let SERVER_TITLES = [
        { id: 'novice', label: 'Nowicjusz', labelEn: 'Novice', minLevel: 1, minEarned: 0 },
        { id: 'angler', label: 'Wędkarz', labelEn: 'Angler', minLevel: 5, minEarned: 250 },
        { id: 'sea_wolf', label: 'Wilk Morski', labelEn: 'Sea Wolf', minLevel: 12, minEarned: 1200 },
        { id: 'bog_sage', label: 'Mędrzec Bagien', labelEn: 'Bog Sage', minLevel: 20, minEarned: 3500 },
        { id: 'abyss_lord', label: 'Władca Głębin', labelEn: 'Abyss Lord', minLevel: 30, minEarned: 8000 },
        { id: 'streak_100', label: 'Łowca Serii', labelEn: 'Streak Hunter', minLevel: 1, minEarned: 0, minStreak: 100 },
        { id: 'streak_500', label: 'Mistrz Haczyka', labelEn: 'Hook Master', minLevel: 1, minEarned: 0, minStreak: 500 },
        { id: 'streak_1000', label: 'Legenda Oceanu', labelEn: 'Ocean Legend', minLevel: 1, minEarned: 0, minStreak: 1000 },
        { id: 'og', label: 'OG', labelEn: 'OG', minLevel: 1, minEarned: 0, adminOnly: true },
        { id: 'admin', label: 'ADMIN', labelEn: 'ADMIN', minLevel: 1, minEarned: 0, adminOnly: true }
      ];
      let sharedWorldTime = false;

      function getActiveTitleLabel(titleId = state.activeTitle) {
        const meta = SERVER_TITLES.find((x) => x.id === titleId) || SERVER_TITLES[0];
        return state.lang === 'en' && meta.labelEn ? meta.labelEn : meta.label;
      }

      function getCurrentRodAngle() {
        if (fishing.phase !== 'idle') {
          return Math.atan2(fishing.bobberY - player.y, fishing.bobberX - player.x);
        }
        const dx = pointerWorld.x - player.x;
        const dy = pointerWorld.y - player.y;
        if (Math.hypot(dx, dy) > 4) return Math.atan2(dy, dx);
        return player.facingAngle || 0;
      }

      function getMutation(mutId) {
        return MUTATIONS[mutId] || MUTATIONS.none;
      }

      function mutationName(mut) {
        return state.lang === 'en' && mut.nameEn ? mut.nameEn : mut.name;
      }

      function getActiveBait() {
        const id = state.activeBait;
        if (!id || !BAITS[id] || (state.baits?.[id] || 0) <= 0) return null;
        return BAITS[id];
      }

      function rollMutation() {
        // Mutacje pogodowe (Wrath) mają stałą szansę = chance, niezależnie od bonusów.
        const special = Object.values(MUTATIONS).find((m) => m.eventOnly && m.eventOnly === state.activeEvent);
        if (special && Math.random() < special.chance) return special;
        const rod = getRod();
        const bait = getActiveBait();
        const evObj = WEATHER_EVENTS[state.activeEvent] || WEATHER_EVENTS.clear;
        const baitBoost = (bait ? bait.rarityBoost * 0.35 : 0) + (evObj.mutBoost || 0) * 0.4;
        const lureBoost = (hasTool('herb_lure') ? 0.05 : 0) + baitBoost;
        const lvlBoost = Math.min(0.12, Math.max(0, (state.level - 1) * 0.004));
        const mutBoost = Math.min(0.75, lureBoost + lvlBoost + rod.rarityBonus * 0.08 + getEnchantLevel('mutagen') * 0.06);
        const entries = Object.values(MUTATIONS).filter((m) => m.id !== 'none' && !m.eventOnly).map((m) => ({
          mut: m,
          w: m.chance * (1 + mutBoost) * (evObj.luck || 1)
        }));
        const mutTotalW = entries.reduce((s, e) => s + e.w, 0);
        const normalW = Math.max(0.82, MUTATIONS.none.chance);
        let r = Math.random() * (normalW + mutTotalW);
        r -= normalW;
        if (r <= 0) return MUTATIONS.none;
        for (const e of entries) {
          r -= e.w;
          if (r <= 0) return e.mut;
        }
        return entries[entries.length - 1].mut;
      }

      function cargoKey(itemId, mutId = 'none') {
        return `${itemId}__${mutId || 'none'}`;
      }

      function parseCargoKey(key) {
        if (!key.includes('__')) return { itemId: key, mutId: 'none' };
        const [itemId, mutId] = key.split('__');
        return { itemId, mutId: MUTATIONS[mutId] ? mutId : 'none' };
      }

      function getCatchValue(item, mutId = 'none') {
        const base = Number(item?.value) || 0;
        const m = getMutation(mutId);
        const evMult = (WEATHER_EVENTS[state.activeEvent] || WEATHER_EVENTS.clear).mult || 1;
        const midas = 1 + getEnchantLevel('midas') * 0.06;
        return Math.max(1, Math.round(base * m.mult * evMult * midas));
      }

      function formatCatchLabel(item, mutId = 'none') {
        const m = getMutation(mutId);
        const baseLabel = itemName(item);
        return m.id !== 'none' ? `[${mutationName(m)}] ${baseLabel}` : baseLabel;
      }

      function getQuestReqTitle(reqQuestIndex) {
        const q = QUESTS[Math.max(0, (Number(reqQuestIndex) || 1) - 1)];
        return q ? questTitle(q) : `Quest #${reqQuestIndex}`;
      }

      const QUESTS = [
        { id: 'q1', title: 'Pierwsze Branie', titleEn: 'First Bite', desc: 'Złów 3 dowolne ryby lub przedmioty.', descEn: 'Catch any 3 fish or items.', target: 3, type: 'catch_any', rewardCash: 25, rewardXp: 35 },
        { id: 'q2', title: 'Wyprawa nad Jezioro', titleEn: 'Lake Trip', desc: 'Złów 4 sztuki w jeziorku.', descEn: 'Catch 4 items in the lake.', target: 4, type: 'catch_lake', rewardCash: 50, rewardXp: 65 },
        { id: 'q3', title: 'Morski Połów', titleEn: 'Sea Haul', desc: 'Złów 4 okazy z morza lub pomostu morskiego.', descEn: 'Catch 4 items from the sea or sea pier.', target: 4, type: 'catch_sea', rewardCash: 85, rewardXp: 110 },
        { id: 'q4', title: 'Sekret Szepczących Bagien', titleEn: 'Whispering Swamp Secret', desc: 'Złów 3 okazy w Szepczących Bagnach (północ).', descEn: 'Catch 3 items in Whispering Swamp (north).', target: 3, type: 'catch_swamp', rewardCash: 135, rewardXp: 165 },
        { id: 'q5', title: 'Skarby Szklanych Głębin', titleEn: 'Glass Deeps Treasures', desc: 'Złów 3 okazy w Kopalni Szklanych Głębin (południe).', descEn: 'Catch 3 items in Glass Deeps Mine (south).', target: 3, type: 'catch_canyon', rewardCash: 220, rewardXp: 240 }
      ];

      function itemName(it) { return state.lang === 'en' && it.nameEn ? it.nameEn : it.name; }
      function itemLore(it) { return state.lang === 'en' && it.loreEn ? it.loreEn : it.lore; }
      function rodName(r) { return state.lang === 'en' && r.nameEn ? r.nameEn : r.name; }
      function rodShort(r) { return state.lang === 'en' && r.shortEn ? r.shortEn : r.short; }
      function rodDesc(r) { return state.lang === 'en' && r.descEn ? r.descEn : r.desc; }
      function toolName(tl) { return state.lang === 'en' && tl.nameEn ? tl.nameEn : tl.name; }
      function toolDesc(tl) { return state.lang === 'en' && tl.descEn ? tl.descEn : tl.desc; }
      function licenseName(lic) { return state.lang === 'en' && lic.nameEn ? lic.nameEn : lic.name; }
      function licenseDesc(lic) { return state.lang === 'en' && lic.descEn ? lic.descEn : lic.desc; }
      function areaName(area) { return state.lang === 'en' && area.nameEn ? area.nameEn : area.name; }
      function questTitle(q) { return state.lang === 'en' && q.titleEn ? q.titleEn : q.title; }
      function questDesc(q) { return state.lang === 'en' && q.descEn ? q.descEn : q.desc; }

