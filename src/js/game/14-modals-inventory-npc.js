      function openBestiaryModal() {
        gearOpen = false;
        gearMenu.classList.add('hidden');
        const all = Object.values(CATCH_ITEMS);
        const discovered = all.filter((it) => (state.bestiary[it.id] || 0) > 0).length;
        modalRole.textContent = t('catalogRole');
        modalTitle.textContent = t('bestiaryTitle', { seen: discovered, total: all.length });
        modalBody.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">${all.map((it) => {
          const count = state.bestiary[it.id] || 0;
          const seen = count > 0;
          return `<div class="rounded-xl p-3 border ${seen ? 'bg-slate-800/80 border-slate-600/70' : 'bg-slate-900/60 border-slate-800 opacity-65'}">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold" style="color:${seen ? it.color : '#64748b'}">${seen ? itemName(it) : '???'}</span>
              <span class="mono text-[10px] text-amber-300">${seen ? `x${count} · $${it.value}` : it.zone.toUpperCase()}</span>
            </div>
            <div class="text-[11px] text-slate-400 mt-1">${seen ? itemLore(it) : t('unseenLore')}</div>
          </div>`;
        }).join('')}</div>`;
        modalEl.classList.remove('hidden');
      }

      function openInventoryModal() {
        gearOpen = false;
        gearMenu.classList.add('hidden');
        modalRole.textContent = t('invRole');
        modalTitle.textContent = t('inventoryTitle');
        const entries = Object.entries(state.cargo).filter(([key, n]) => {
          const { itemId } = parseCargoKey(key);
          return n > 0 && CATCH_ITEMS[itemId];
        });
        const baitRows = Object.values(BAITS).map((b) => {
          const cnt = state.baits?.[b.id] || 0;
          const active = state.activeBait === b.id && cnt > 0;
          return `<div class="flex items-center justify-between gap-2 rounded-xl px-3.5 py-2 border ${active ? 'bg-amber-500/15 border-amber-400/60' : 'bg-slate-800/75 border-slate-700/75'}">
            <div>
              <span class="font-bold" style="color:${b.color}">${state.lang === 'en' ? b.nameEn : b.name}</span>
              <span class="mono text-slate-300 ml-2">x${cnt}</span>
            </div>
            <button data-eq-bait="${b.id}" ${cnt <= 0 ? 'disabled' : ''} type="button" class="btn-pill px-2.5 py-1 rounded-lg mono text-[10px] font-bold ${active ? 'bg-emerald-500/25 border border-emerald-400/60 text-emerald-200' : (cnt > 0 ? 'bg-sky-500/20 border border-sky-400/50 text-sky-200' : 'bg-slate-900 border border-slate-800 text-slate-500')}">
              ${active ? bi('AKTYWNA', 'ACTIVE') : (cnt > 0 ? bi('ZAŁÓŻ', 'EQUIP') : bi('BRAK', 'NONE'))}
            </button>
          </div>`;
        }).join('');

        const cargoRows = entries.length
          ? entries.map(([key, n]) => {
              const { itemId, mutId } = parseCargoKey(key);
              const it = CATCH_ITEMS[itemId];
              const mut = getMutation(mutId);
              const unitVal = getCatchValue(it, mutId);
              const col = mut.id !== 'none' ? mut.color : it.color;
              return `<div class="flex justify-between rounded-xl bg-slate-800/75 border border-slate-700/75 px-3.5 py-2">
                <span class="font-semibold" style="color:${col}">${fishIcon(itemId, col)}${formatCatchLabel(it, mutId)} <span class="mono text-slate-400">x${n}</span><br><span class="mono text-[10px] text-slate-300">${getKgList(key).map((k) => k + ' kg').join(', ')}</span><br><button data-hold="${key}" type="button" class="btn-pill px-2.5 py-1 rounded-lg mono text-[10px] font-bold bg-sky-500/20 border border-sky-400/60 text-sky-200">${state.lang === 'en' ? 'HOLD' : 'WEŹ DO RĄK'}</button></span>
                <span class="mono text-amber-300">$${n * unitVal} <span class="text-[10px] text-emerald-300">(${mut.mult}x)</span></span>
              </div>`;
            }).join('')
          : `<div class="text-center text-slate-400 py-4">${t('cargoEmptyModal')}</div>`;

        const ownedToolList = Object.values(TOOLS).filter((tl) => hasTool(tl.id));
        const toolRows = ownedToolList.length
          ? ownedToolList.map((tl) => `<div class="rounded-xl bg-slate-800/75 border border-lime-400/30 px-3.5 py-2"><div class="font-bold text-lime-300">${escapeHtml(toolName(tl))} <span class="mono text-[10px] text-emerald-300">✓ ${escapeHtml(bi('AKTYWNE', 'ACTIVE'))}</span></div><div class="text-slate-400">${escapeHtml(toolDesc(tl))}</div></div>`).join('')
          : `<div class="text-slate-500 text-[11px]">${escapeHtml(bi('Brak. Narzędzia kupisz u Zielarki Miri (bagna) i Kowala Szkła (kopalnia).', 'None yet. Buy tools from Herbalist Miri (swamp) and the Glass Smith (mine).'))}</div>`;

        modalBody.innerHTML = `
          <div class="space-y-4">
            <div class="space-y-2">
              <div class="mono text-[10px] font-bold text-emerald-300">${escapeHtml(bi('TOTEMY', 'TOTEMS'))}</div>
              ${Object.values(TOTEMS).map((tt) => totemCardHtml(tt, false)).join('')}
            </div>
            <div class="space-y-2">
              <div class="mono text-[10px] font-bold text-lime-300">${escapeHtml(bi('NARZĘDZIA', 'TOOLS'))}</div>
              ${toolRows}
            </div>
            <div class="space-y-2">
              <div class="mono text-[10px] font-bold text-amber-300">${escapeHtml(bi('PRZYNĘTY (AKTYWNA:', 'BAIT (ACTIVE:'))} ${escapeHtml(getActiveBait() ? (state.lang === 'en' ? getActiveBait().nameEn : getActiveBait().name) : bi('BRAK', 'NONE'))})</div>
              ${baitRows}
            </div>
            <div class="space-y-2">
              <div class="mono text-[10px] font-bold text-sky-300">${bi('ŁADOWNIA', 'CARGO')}</div>
              ${cargoRows}
            </div>
          </div>
        `;
        bindTotemButtons(openInventoryModal);
        modalBody.querySelectorAll('[data-hold]').forEach((btn) => btn.addEventListener('click', () => { heldKey = null; toggleHeld(btn.dataset.hold); btn.textContent = '✓'; }));
        modalBody.querySelectorAll('[data-eq-bait]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const bid = btn.getAttribute('data-eq-bait');
            if (!bid || (state.baits?.[bid] || 0) <= 0) return;
            state.activeBait = bid;
            saveState();
            openInventoryModal();
          });
        });
        modalEl.classList.remove('hidden');
      }

      function openNpcModal(npc) {
        gearOpen = false;
        gearMenu.classList.add('hidden');
        if (npc.kind === 'merchant') {
          const mult = hasTool('deep_magnet') ? 1.15 : 1;
          const val = Object.entries(state.cargo).reduce((s, [key, n]) => { const { itemId, mutId } = parseCargoKey(key); return s + (CATCH_ITEMS[itemId] ? Math.round(n * getCatchValue(CATCH_ITEMS[itemId], mutId) * mult) : 0); }, 0);
          modalRole.textContent = t('roleMerchant');
          modalTitle.textContent = npcName(npc);
          modalBody.innerHTML = `<div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-4 flex items-center justify-between">
            <div><div class="mono text-[11px] text-slate-400">${t('cargoValueLbl')}</div><div class="text-lg font-bold mono text-amber-300">$${val}</div></div>
            <button id="sell-all-btn" type="button" class="btn-pill px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 mono font-semibold">${t('sellAllBtn')}</button>
          </div>`;
          modalEl.classList.remove('hidden');
          document.getElementById('sell-all-btn')?.addEventListener('click', () => sellAll(npc));
        } else if (npc.kind === 'angler') {
          const shopRods = Object.values(RODS).filter((r) => r.shop === npc.shop);
          const licSectionHtml = npc.shop === 'village'
            ? `<div class="pt-3 mt-3 border-t border-slate-700/70 space-y-2">
                <div class="mono text-[10px] font-bold text-amber-300">${t('licensesTitle', { lvl: state.level })}</div>
                ${Object.values(AREA_ACCESS).map((area) => {
                  const lic = LICENSES[area.licenseId];
                  const owned = hasLicense(lic.id);
                  const lvlOk = state.level >= area.minLevel;
                  const btnHtml = owned
                    ? `<span class="px-2.5 py-1 rounded-lg mono text-[10px] font-bold bg-emerald-500/20 border border-emerald-400/50 text-emerald-200">${t('licenseOwnedBadge')}</span>`
                    : `<button data-npc-lic="${lic.id}" type="button" class="btn-pill shrink-0 px-2.5 py-1.5 rounded-lg mono text-[10px] font-semibold ${lvlOk ? 'bg-amber-500/20 border border-amber-400/50 text-amber-200' : 'bg-rose-950/70 border border-rose-500/45 text-rose-200'}">${lvlOk ? t('buyLicenseBtn', { price: lic.price }) : t('needHigherLvlBtn', { lvl: area.minLevel })}</button>`;
                  return `<div class="rounded-xl bg-slate-900/75 border border-slate-700/70 p-3 flex items-center justify-between gap-2">
                    <div>
                      <div class="font-bold text-white">${areaName(area)} · <span class="text-amber-300">${licenseName(lic)}</span></div>
                      <div class="text-[11px] text-slate-400">${licenseDesc(lic)} <span class="mono text-sky-300">[${t('reqLevelBadge', { lvl: area.minLevel })}]</span></div>
                    </div>
                    ${btnHtml}
                  </div>`;
                }).join('')}
              </div>`
            : '';

          modalRole.textContent = t('roleAngler');
          modalTitle.textContent = npcName(npc);
          modalBody.innerHTML = `<div class="space-y-2.5">${shopRods.map((r) => {
            const owned = state.ownedRods.includes(r.id);
            const eq = state.rodId === r.id;
            const lvlLock = !owned && r.minLevel && state.level < r.minLevel;
            const label = eq ? t('equipped') : owned ? t('select') : lvlLock ? `🔒 LV.${r.minLevel}` : t('buyPrice', { price: r.price });
            return `<div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-3.5 flex items-center justify-between gap-3">
              <div><div class="font-bold" style="color:${r.color}">${rodName(r)}</div><div class="text-slate-400">${rodDesc(r)}</div>
              <div class="mono text-[10px] text-sky-300 mt-1">${t('statsLine', { ...r, xpPct: Math.round((r.xpBonus || 0) * 100) })}</div>
              <div class="mono text-[10px] text-emerald-300/80 mt-0.5">${t('rodGroundsLine', { list: rodGroundsList(r) })}</div></div>
              <button data-rod="${r.id}" type="button" class="btn-pill shrink-0 px-3 py-2 rounded-xl mono font-semibold bg-sky-500/20 border border-sky-400/50 text-sky-200">${label}</button>
            </div>`;
          }).join('')}</div>${licSectionHtml}`;
          modalEl.classList.remove('hidden');
          modalBody.querySelectorAll('[data-rod]').forEach((btn) => btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-rod');
            const r = RODS[id];
            if (state.ownedRods.includes(id)) {
              state.rodId = id;
              saveState();
              renderHud();
              sendPlayerStateNow();
              openNpcModal(npc);
              return;
            }
            if (r.minLevel && state.level < r.minLevel) {
              showToast(state.lang === 'en' ? `Requires level ${r.minLevel}.` : `Wymagany poziom ${r.minLevel}.`);
              return;
            }
            if (state.cash < r.price) {
              showToast(t('notEnoughCash'));
              return;
            }
            state.cash -= r.price;
            state.ownedRods.push(id);
            state.rodId = id;
            saveState();
            renderHud();
            sendPlayerStateNow();
            showToast(t('boughtRod', { name: rodName(r) }));
            openNpcModal(npc);
          }));
          modalBody.querySelectorAll('[data-npc-lic]').forEach((btn) => btn.addEventListener('click', () => {
            const licId = btn.getAttribute('data-npc-lic');
            buyLicenseById(licId, () => openNpcModal(npc));
          }));
        } else if (npc.kind === 'tools') {
          const shopTools = Object.values(TOOLS).filter((tl) => tl.shop === npc.shop);
          modalRole.textContent = t('roleTools');
          modalTitle.textContent = npcName(npc);
          modalBody.innerHTML = `<div class="space-y-2.5">${shopTools.map((tl) => {
            const owned = hasTool(tl.id);
            return `<div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-3.5 flex items-center justify-between gap-3">
              <div><div class="font-bold text-lime-300">${toolName(tl)}</div><div class="text-slate-400">${toolDesc(tl)}</div></div>
              <button data-tool="${tl.id}" type="button" class="btn-pill shrink-0 px-3 py-2 rounded-xl mono font-semibold ${owned ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200' : 'bg-amber-500/20 border border-amber-400/50 text-amber-200'}">${owned ? t('owned') : t('buyPrice', { price: tl.price })}</button>
            </div>`;
          }).join('')}</div>`;
          modalEl.classList.remove('hidden');
          modalBody.querySelectorAll('[data-tool]').forEach((btn) => btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-tool');
            const tl = TOOLS[id];
            if (hasTool(id)) return;
            if (state.cash < tl.price) {
              showToast(t('notEnoughCash'));
              return;
            }
            state.cash -= tl.price;
            state.ownedTools.push(id);
            saveState();
            renderHud();
            showToast(t('boughtTool', { name: toolName(tl) }));
            openNpcModal(npc);
          }));
        } else if (npc.kind === 'mechanic') {
          const cCost = state.levels.cargo * 180;
          const sCost = state.levels.speed * 180;
          modalRole.textContent = t('roleMechanic');
          modalTitle.textContent = npcName(npc);
          modalBody.innerHTML = `<div class="space-y-2.5">
            <div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-3.5 flex justify-between items-center">
              <div><div class="font-bold text-white">${t('cargoUpgradeTitle', { cap: getCargoCapacity() })}</div><div class="text-slate-400">${t('cargoUpgradeDesc')}</div></div>
              <button id="upg-cargo" type="button" class="btn-pill px-3 py-2 rounded-xl mono bg-purple-500/20 border border-purple-400/50 text-purple-200">${t('upgradeBtn', { cost: cCost })}</button>
            </div>
            <div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-3.5 flex justify-between items-center">
              <div><div class="font-bold text-white">${t('speedUpgradeTitle', { lvl: state.levels.speed })}</div><div class="text-slate-400">${t('speedUpgradeDesc', { step: SPEED_UPGRADE_STEP })}</div></div>
              <button id="upg-speed" type="button" class="btn-pill px-3 py-2 rounded-xl mono bg-purple-500/20 border border-purple-400/50 text-purple-200">${t('upgradeBtn', { cost: sCost })}</button>
            </div>
          </div>`;
          modalEl.classList.remove('hidden');
          document.getElementById('upg-cargo')?.addEventListener('click', () => {
            if (state.cash < cCost) return showToast(t('notEnoughCash'));
            state.cash -= cCost;
            state.levels.cargo += 1;
            saveState();
            renderHud();
            openNpcModal(npc);
          });
          document.getElementById('upg-speed')?.addEventListener('click', () => {
            if (state.cash < sCost) return showToast(t('notEnoughCash'));
            state.cash -= sCost;
            state.levels.speed += 1;
            saveState();
            renderHud();
            openNpcModal(npc);
          });
        } else if (npc.kind === 'bait') {
          modalRole.textContent = bi('SKLEP Z PRZYNĘTAMI', 'BAIT SHOP');
          modalTitle.textContent = npcName(npc);
          modalBody.innerHTML = `<div class="space-y-2.5">${Object.values(BAITS).filter((b) => (b.shop || 'village') === (npc.shop || 'village')).map((b) => {
            const cnt = state.baits?.[b.id] || 0;
            const active = state.activeBait === b.id && cnt > 0;
            return `<div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-3.5 flex items-center justify-between gap-3">
              <div>
                <div class="font-bold" style="color:${b.color}">${state.lang === 'en' ? b.nameEn : b.name} <span class="mono text-xs text-slate-300">(masz: ${cnt})</span></div>
                <div class="text-slate-400">${state.lang === 'en' ? b.descEn : b.desc}</div>
              </div>
              <div class="flex gap-1.5 shrink-0">
                <button data-buy-bait="${b.id}" type="button" class="btn-pill px-3 py-2 rounded-xl mono font-semibold bg-amber-500/20 border border-amber-400/50 text-amber-200">KUP x${b.pack} $${b.price}</button>
                <button data-use-bait="${b.id}" ${cnt <= 0 ? 'disabled' : ''} type="button" class="btn-pill px-2.5 py-2 rounded-xl mono text-[10px] font-bold ${active ? 'bg-emerald-500/25 border border-emerald-400/60 text-emerald-200' : 'bg-sky-500/20 border border-sky-400/50 text-sky-200'}">${active ? 'AKTYWNA' : 'ZAŁÓŻ'}</button>
              </div>
            </div>`;
          }).join('')}</div>`;
          modalEl.classList.remove('hidden');
          modalBody.querySelectorAll('[data-buy-bait]').forEach((btn) => btn.addEventListener('click', () => {
            const bid = btn.getAttribute('data-buy-bait');
            const b = BAITS[bid];
            if (!b) return;
            if (state.cash < b.price) return showToast(t('notEnoughCash'));
            state.cash -= b.price;
            state.baits[bid] = (state.baits[bid] || 0) + b.pack;
            state.activeBait = bid;
            saveState();
            renderHud();
            showToast(`Kupiono ${state.lang === 'en' ? b.nameEn : b.name} x${b.pack}!`);
            openNpcModal(npc);
          }));
          modalBody.querySelectorAll('[data-use-bait]').forEach((btn) => btn.addEventListener('click', () => {
            const bid = btn.getAttribute('data-use-bait');
            if ((state.baits?.[bid] || 0) <= 0) return;
            state.activeBait = bid;
            saveState();
            openNpcModal(npc);
          }));
        } else if (npc.kind === 'totem') {
          openTotemShop(npc);
        } else if (npc.kind === 'npcquest') {
          openNpcQuestModal(npc);
        } else if (npc.kind === 'shipwright') {
          openShipwrightModal(npc);
        } else if (npc.kind === 'enchanter') {
          altarTab = 'enchant';
          openAltarModal(npc);
        } else if (npc.kind === 'lore' && Array.isArray(npc.loreKeys) && npc.loreKeys.length) {
          const total = npc.loreKeys.length;
          const ferryList = Array.isArray(npc.ferries) ? npc.ferries : (npc.ferry ? [npc.ferry] : []);
          const idx = (loreStoryIndex[npc.id] || 0) % total;
          loreStoryIndex[npc.id] = (idx + 1) % total; // następna rozmowa = następna opowieść
          modalRole.textContent = npcRole(npc);
          modalTitle.textContent = npcName(npc);
          modalBody.innerHTML = `<p class="text-slate-300 leading-relaxed mb-3">${escapeHtml(t(npc.loreKeys[idx]))}</p>
            <div class="flex items-center justify-between gap-2">
              <div class="mono text-[10px] text-slate-400">${escapeHtml(t('loreCounter', { n: idx + 1, total }))}</div>
              <button id="lore-next-btn" type="button" class="btn-pill px-3 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-200 mono text-[10px] font-semibold">${escapeHtml(t('loreNext'))}</button>
</div>${npc.sideQuest === 'isle' ? isleQuestBlockHtml() : ''}${ferryList.map((f, i2) => {
              const locked = Boolean(f.needsIsleQuest) && (Number(state.isleQuest) || 0) < 2;
              const cls = locked
                ? 'bg-slate-800/70 border border-slate-600/60 text-slate-500 opacity-60 cursor-not-allowed'
                : 'bg-fuchsia-500/20 border border-fuchsia-400/50 text-fuchsia-200';
              return `<button data-ferry="${i2}" ${locked ? 'disabled' : ''} type="button" class="btn-pill w-full mt-3 px-3 py-2 rounded-lg ${cls} mono text-[11px] font-semibold">${escapeHtml(t(f.labelKey))}${locked ? ' 🔒' : ''}</button>`;
            }).join('')}`;
          modalEl.classList.remove('hidden');
          document.getElementById('lore-next-btn')?.addEventListener('click', () => openNpcModal(npc));
          document.getElementById('isle-quest-accept')?.addEventListener('click', () => {
            state.isleQuest = 1;
            state.isleQuestProgress = 0;
            saveState();
            showToast(t('isleQuestAccepted'), 2600);
            openNpcModal(npc);
          });
          modalBody.querySelectorAll('[data-ferry]').forEach((btn) => btn.addEventListener('click', () => {
            const f = ferryList[Number(btn.getAttribute('data-ferry'))];
            if (!f) return;
            if (f.needsIsleQuest && (Number(state.isleQuest) || 0) < 2) { showToast(t('ferryIsletLocked'), 2400); return; }
            ferryTo(f.toX, f.toY, f.msgKey);
          }));
        } else {
          const loreText = npc.kind === 'lore_swamp'
            ? t('swampLore')
            : npc.kind === 'lore_canyon'
              ? t('canyonLore')
              : t('villageLore');
          const q = QUESTS[state.questIndex];
          modalRole.textContent = npcRole(npc);
          modalTitle.textContent = npcName(npc);
          modalBody.innerHTML = `<p class="text-slate-300 leading-relaxed mb-3">${loreText}</p>${q ? `<div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-3.5"><div class="font-bold text-white">${questTitle(q)}</div><div class="text-slate-300 mt-0.5">${questDesc(q)}</div><div class="mono text-sky-300 mt-1">${t('progressLine', { cur: state.questProgress, target: q.target, reward: q.rewardCash, xp: q.rewardXp || 40 })}</div></div>` : ''}`;
          modalEl.classList.remove('hidden');
        }
      }

