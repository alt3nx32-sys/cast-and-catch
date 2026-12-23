      // ---------------------------------------------------------------- ENCHANTY NA WĘDKI (Wyspa Run)

      function getRodEnchants(rodId = state.rodId) {
        const list = state.rodEnchants && state.rodEnchants[rodId];
        return Array.isArray(list) ? list : [];
      }

      function getEnchantLevel(id, rodId = state.rodId) {
        const e = getRodEnchants(rodId).find((x) => x.id === id);
        return e ? Math.min(ENCHANT_MAX_LVL, Math.max(0, Math.floor(e.lvl) || 0)) : 0;
      }

      function getEnchantTotalLevels(rodId = state.rodId) {
        return getRodEnchants(rodId).reduce((s, e) => s + (Number(e.lvl) || 0), 0);
      }

      function enchantName(en) { return state.lang === 'en' && en.nameEn ? en.nameEn : en.name; }

      function enchantDescText(en, lvl) {
        const tpl = state.lang === 'en' && en.descEn ? en.descEn : en.desc;
        return tpl.replace('{v}', String(en.per * lvl));
      }

      function essenceForCatch(item, mutId, count = 1) {
        const evMult = (WEATHER_EVENTS[state.activeEvent] || WEATHER_EVENTS.clear).mult || 1;
        const unit = Math.max(1, Math.round((Number(item.value) || 0) * getMutation(mutId).mult * evMult * ESSENCE_PER_VALUE));
        return unit * count;
      }

      function essenceRefund(lvl) {
        let spent = 0;
        for (let i = 0; i < lvl; i++) spent += ENCHANT_COSTS.essence[i];
        return Math.floor(spent * 0.5);
      }

      function canPayEnchant(lvl) {
        return (state.essence || 0) >= ENCHANT_COSTS.essence[lvl - 1] && state.cash >= ENCHANT_COSTS.cash[lvl - 1];
      }

      function payEnchant(lvl) {
        state.essence = (state.essence || 0) - ENCHANT_COSTS.essence[lvl - 1];
        state.cash -= ENCHANT_COSTS.cash[lvl - 1];
      }

      let altarNpcRef = null;
      let altarTab = 'enchant';
      let altarRodId = null;

      function afterEnchantChange(toastKey, params, color) {
        saveState();
        renderHud();
        playTone(740, 0.16, 'triangle', 0.08);
        spawnParticles(player.x, player.y - 10, color || '#c084fc', 20, 60);
        showToast(t(toastKey, params), 2400);
        if (altarNpcRef) openAltarModal(altarNpcRef);
      }

      function applyEnchant(rodId, enchantId) {
        const en = ENCHANTS[enchantId];
        if (!RODS[rodId] || !en || !state.ownedRods.includes(rodId)) return;
        if (!state.rodEnchants || typeof state.rodEnchants !== 'object') state.rodEnchants = {};
        const list = Array.isArray(state.rodEnchants[rodId]) ? state.rodEnchants[rodId] : (state.rodEnchants[rodId] = []);
        if (list.some((e) => e.id === enchantId)) return;
        if (list.length >= (ENCHANT_SLOTS[rodId] || 1)) { showToast(t('altarNoSlots')); return; }
        if (!canPayEnchant(1)) { showToast(t('altarNeedMore')); return; }
        payEnchant(1);
        list.push({ id: enchantId, lvl: 1 });
        afterEnchantChange('enchantApplied', { name: enchantName(en), lvl: 1 }, en.color);
      }

      function upgradeEnchant(rodId, enchantId) {
        const en = ENCHANTS[enchantId];
        const e = getRodEnchants(rodId).find((x) => x.id === enchantId);
        if (!en || !e || e.lvl >= ENCHANT_MAX_LVL) return;
        const next = e.lvl + 1;
        if (!canPayEnchant(next)) { showToast(t('altarNeedMore')); return; }
        payEnchant(next);
        e.lvl = next;
        afterEnchantChange('enchantUpgraded', { name: enchantName(en), lvl: next }, en.color);
      }

      function removeEnchant(rodId, enchantId) {
        const en = ENCHANTS[enchantId];
        const list = getRodEnchants(rodId);
        const idx = list.findIndex((x) => x.id === enchantId);
        if (!en || idx < 0) return;
        const refund = essenceRefund(list[idx].lvl);
        list.splice(idx, 1);
        if (!list.length) delete state.rodEnchants[rodId];
        state.essence = (state.essence || 0) + refund;
        afterEnchantChange('enchantRemoved', { name: enchantName(en), essence: refund }, '#94a3b8');
      }

      function sacrificeCargo(key) {
        const entries = key ? [[key, state.cargo[key] || 0]] : Object.entries(state.cargo);
        let gained = 0;
        let count = 0;
        for (const [k, n] of entries) {
          const { itemId, mutId } = parseCargoKey(k);
          const item = CATCH_ITEMS[itemId];
          if (!item || !(n > 0)) continue;
          gained += essenceForCatch(item, mutId, n);
          count += n;
          delete state.cargo[k];
        }
        if (!count) { showToast(t('emptyCargo')); return; }
        state.essence = (state.essence || 0) + gained;
        afterEnchantChange('altarOffered', { count, essence: gained }, '#e879f9');
      }

      // Prom: teleport między pomostem a Wyspą Run.
      function ferryTo(tx, ty, msgKey) {
        if (fishing.phase !== 'idle') cancelFishing();
        if (isAboard()) parkBoatAtBerth(state.boat.id); // prom zabiera tylko pieszych; łódź wraca do przystani
        spawnParticles(player.x, player.y - 6, '#7dd3fc', 14, 48);
        player.x = tx;
        player.y = ty;
        spawnParticles(player.x, player.y - 6, '#7dd3fc', 14, 48);
        modalEl.classList.add('hidden');
        playTone(360, 0.2, 'sine', 0.06);
        showToast(t(msgKey), 2400);
        saveState();
        sendPlayerStateNow();
      }

      const ALTAR_BTN = 'btn-pill shrink-0 px-2.5 py-1.5 rounded-lg mono text-[10px] font-semibold';
      const ALTAR_BTN_ON = `${ALTAR_BTN} bg-fuchsia-500/20 border border-fuchsia-400/50 text-fuchsia-200`;
      const ALTAR_BTN_OFF = `${ALTAR_BTN} bg-slate-800/70 border border-slate-600/60 text-slate-500 opacity-60 cursor-not-allowed`;

      function openAltarModal(npc) {
        altarNpcRef = npc;
        const owned = state.ownedRods.filter((id) => RODS[id]);
        if (!altarRodId || !owned.includes(altarRodId)) altarRodId = owned.includes(state.rodId) ? state.rodId : owned[0];
        const rodId = altarRodId;
        const rod = RODS[rodId];
        const slots = ENCHANT_SLOTS[rodId] || 1;
        const list = getRodEnchants(rodId);

        modalRole.textContent = npcRole(npc);
        modalTitle.textContent = npcName(npc);

        const tabBtn = (id, label) => `<button type="button" data-alt-tab="${id}" class="btn-pill px-3 py-1.5 rounded-lg mono text-[10px] font-semibold ${altarTab === id ? 'bg-fuchsia-500/25 border border-fuchsia-400/60 text-fuchsia-100' : 'bg-slate-800/70 border border-slate-600/60 text-slate-300'}">${escapeHtml(label)}</button>`;
        let html = `<div class="flex items-center justify-between gap-2 mb-2">
            <div class="mono text-[11px] font-bold text-fuchsia-300">✦ ${escapeHtml(t('essenceLabel'))}: ${Math.floor(state.essence || 0)}</div>
            <div class="mono text-[11px] font-bold text-emerald-300">$${Math.floor(state.cash)}</div>
          </div>
          <div class="flex gap-2 mb-3">${tabBtn('enchant', t('altarTabEnchant'))}${tabBtn('offer', t('altarTabOffer'))}</div>`;

        if (altarTab === 'offer') {
          const rows = Object.entries(state.cargo).filter(([k, n]) => n > 0 && CATCH_ITEMS[parseCargoKey(k).itemId]);
          const total = rows.reduce((s, [k, n]) => { const p = parseCargoKey(k); return s + essenceForCatch(CATCH_ITEMS[p.itemId], p.mutId, n); }, 0);
          html += `<p class="text-slate-400 text-[12px] leading-relaxed mb-3">${escapeHtml(t('altarHint'))}</p>`;
          if (!rows.length) {
            html += `<div class="text-slate-400 text-sm">${escapeHtml(t('emptyCargo'))}</div>`;
          } else {
            html += `<button id="alt-offer-all" type="button" class="${ALTAR_BTN_ON} w-full mb-2">${escapeHtml(t('altarOfferAll', { essence: total }))}</button><div class="space-y-1.5 max-h-56 overflow-auto pr-1">`;
            for (const [k, n] of rows) {
              const p = parseCargoKey(k);
              const item = CATCH_ITEMS[p.itemId];
              const per = essenceForCatch(item, p.mutId, 1);
              html += `<div class="flex items-center justify-between gap-2 rounded-lg bg-slate-800/75 border border-slate-700/75 px-2.5 py-1.5">
                <div class="min-w-0"><div class="text-white text-[12px] font-semibold truncate">${escapeHtml(formatCatchLabel(item, p.mutId))} ×${n}</div><div class="mono text-[10px] text-fuchsia-300">+${per} ✦ / ${escapeHtml(t('altarPerFish'))}</div></div>
                <button type="button" data-alt-offer="${escapeAttr(k)}" class="${ALTAR_BTN_ON}">${escapeHtml(t('altarOfferStack', { essence: per * n }))}</button>
              </div>`;
            }
            html += '</div>';
          }
        } else {
          html += `<div class="flex flex-wrap gap-1.5 mb-3">${owned.map((id) => {
            const r = RODS[id];
            const cnt = getRodEnchants(id).length;
            const on = id === rodId;
            return `<button type="button" data-alt-rod="${id}" class="btn-pill px-2 py-1 rounded-lg mono text-[10px] font-semibold ${on ? 'bg-sky-500/25 border border-sky-400/60 text-sky-100' : 'bg-slate-800/70 border border-slate-600/60 text-slate-300'}">${escapeHtml(rodShort(r))} ${cnt}/${ENCHANT_SLOTS[id] || 1}</button>`;
          }).join('')}</div>
          <div class="mono text-[11px] text-slate-300 mb-2">${escapeHtml(rodName(rod))} · ${escapeHtml(t('altarSlots', { used: list.length, total: slots }))}</div>`;

          if (list.length) {
            html += '<div class="space-y-1.5 mb-3">';
            for (const e of list) {
              const en = ENCHANTS[e.id];
              const maxed = e.lvl >= ENCHANT_MAX_LVL;
              const next = e.lvl + 1;
              const afford = !maxed && canPayEnchant(next);
              html += `<div class="rounded-lg bg-slate-800/75 border border-slate-700/75 px-2.5 py-2">
                <div class="flex items-center justify-between gap-2">
                  <div class="font-bold text-[12px]" style="color:${en.color}">${escapeHtml(enchantName(en))} <span class="mono text-[10px] text-slate-300">${e.lvl}/${ENCHANT_MAX_LVL}</span></div>
                  <div class="flex gap-1.5">
                    ${maxed ? `<span class="mono text-[10px] text-amber-300 self-center">MAX</span>` : `<button type="button" data-alt-up="${e.id}" ${afford ? '' : 'disabled'} class="${afford ? ALTAR_BTN_ON : ALTAR_BTN_OFF}">${escapeHtml(t('altarUpgrade'))} ${ENCHANT_COSTS.essence[next - 1]}✦ · $${ENCHANT_COSTS.cash[next - 1]}</button>`}
                    <button type="button" data-alt-rm="${e.id}" class="${ALTAR_BTN} bg-rose-950/60 border border-rose-500/40 text-rose-200">${escapeHtml(t('altarRemove', { essence: essenceRefund(e.lvl) }))}</button>
                  </div>
                </div>
                <div class="text-slate-400 text-[11px] mt-0.5">${escapeHtml(enchantDescText(en, e.lvl))}</div>
              </div>`;
            }
            html += '</div>';
          }

          if (list.length < slots) {
            const free = Object.values(ENCHANTS).filter((en) => !list.some((e) => e.id === en.id));
            const afford = canPayEnchant(1);
            html += `<div class="mono text-[10px] text-fuchsia-300 mb-1.5">${escapeHtml(t('altarFreeSlot'))}</div><div class="space-y-1.5 max-h-44 overflow-auto pr-1">`;
            for (const en of free) {
              html += `<div class="flex items-center justify-between gap-2 rounded-lg bg-slate-800/60 border border-slate-700/60 px-2.5 py-1.5">
                <div class="min-w-0"><div class="font-semibold text-[12px]" style="color:${en.color}">${escapeHtml(enchantName(en))}</div><div class="text-slate-400 text-[10px]">${escapeHtml(enchantDescText(en, 1))}</div></div>
                <button type="button" data-alt-apply="${en.id}" ${afford ? '' : 'disabled'} class="${afford ? ALTAR_BTN_ON : ALTAR_BTN_OFF}">${escapeHtml(t('altarApply'))} ${ENCHANT_COSTS.essence[0]}✦ · $${ENCHANT_COSTS.cash[0]}</button>
              </div>`;
            }
            html += '</div>';
          } else {
            html += `<div class="text-amber-200/90 text-[12px]">${escapeHtml(t('altarNoSlots'))}</div>`;
          }
        }

        if (npc.ferry) html += `<button id="alt-ferry-back" type="button" class="${ALTAR_BTN_ON} w-full mt-3">${escapeHtml(t(npc.ferry.labelKey))}</button>`;
        modalBody.innerHTML = html;
        modalEl.classList.remove('hidden');
        modalBody.querySelectorAll('[data-alt-tab]').forEach((b) => b.addEventListener('click', () => { altarTab = b.getAttribute('data-alt-tab'); openAltarModal(npc); }));
        modalBody.querySelectorAll('[data-alt-rod]').forEach((b) => b.addEventListener('click', () => { altarRodId = b.getAttribute('data-alt-rod'); openAltarModal(npc); }));
        modalBody.querySelectorAll('[data-alt-apply]').forEach((b) => b.addEventListener('click', () => applyEnchant(altarRodId, b.getAttribute('data-alt-apply'))));
        modalBody.querySelectorAll('[data-alt-up]').forEach((b) => b.addEventListener('click', () => upgradeEnchant(altarRodId, b.getAttribute('data-alt-up'))));
        modalBody.querySelectorAll('[data-alt-rm]').forEach((b) => b.addEventListener('click', () => removeEnchant(altarRodId, b.getAttribute('data-alt-rm'))));
        modalBody.querySelectorAll('[data-alt-offer]').forEach((b) => b.addEventListener('click', () => sacrificeCargo(b.getAttribute('data-alt-offer'))));
        document.getElementById('alt-ferry-back')?.addEventListener('click', () => ferryTo(npc.ferry.toX, npc.ferry.toY, npc.ferry.msgKey));
        document.getElementById('alt-offer-all')?.addEventListener('click', () => sacrificeCargo(null));
      }
