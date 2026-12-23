      function closeModal() { modalEl.classList.add('hidden'); }

      function buyLicenseById(licId, onSuccessRefresh) {
        const lic = LICENSES[licId];
        if (!lic) return false;
        if (hasLicense(licId)) return true;
        const areaEntry = Object.values(AREA_ACCESS).find((a) => a.licenseId === licId);
        if (areaEntry) {
          if (state.level < areaEntry.minLevel) {
            showToast(t('reasonNeedLvl', { lvl: areaEntry.minLevel, cur: state.level }), 2400);
            playTone(190, 0.12, 'sawtooth', 0.05);
            return false;
          }
          if (typeof areaEntry.requiredQuestIndex === 'number' && state.questIndex < areaEntry.requiredQuestIndex) {
            showToast(t('reasonNeedQuest', { quest: getQuestReqTitle(areaEntry.requiredQuestIndex) }), 2400);
            playTone(190, 0.12, 'sawtooth', 0.05);
            return false;
          }
        }
        if (state.cash < lic.price) {
          showToast(t('notEnoughCash'));
          playTone(190, 0.12, 'sawtooth', 0.05);
          return false;
        }
        state.cash -= lic.price;
        state.ownedLicenses.push(licId);
        saveState();
        renderHud();
        playTone(760, 0.15, 'triangle', 0.07);
        spawnParticles(player.x, player.y - 8, '#fbbf24', 14, 44);
        showToast(t('boughtLicense', { name: licenseName(lic) }));
        if (typeof onSuccessRefresh === 'function') onSuccessRefresh();
        return true;
      }

      function openLicensesModal() {
        gearOpen = false;
        gearMenu.classList.add('hidden');
        modalRole.textContent = t('licensesRole');
        modalTitle.textContent = t('licensesTitle', { lvl: state.level });

        const rows = Object.values(AREA_ACCESS).map((area) => {
          const lic = LICENSES[area.licenseId];
          const owned = hasLicense(lic.id);
          const lvlOk = state.level >= area.minLevel;
          const questOk = typeof area.requiredQuestIndex !== 'number' || state.questIndex >= area.requiredQuestIndex;
          const reqQuestName = getQuestReqTitle(area.requiredQuestIndex);
          const canBuy = !owned && lvlOk && questOk && state.cash >= lic.price;

          let actionHtml = '';
          if (owned) {
            actionHtml = `<span class="px-3 py-1.5 rounded-xl mono text-[10px] font-bold bg-emerald-500/20 border border-emerald-400/50 text-emerald-200">${t('licenseOwnedBadge')}</span>`;
          } else if (!lvlOk) {
            actionHtml = `<button data-buy-lic="${lic.id}" type="button" class="btn-pill shrink-0 px-3 py-2 rounded-xl mono text-[10px] font-semibold bg-rose-950/70 border border-rose-500/45 text-rose-200">${t('needHigherLvlBtn', { lvl: area.minLevel })}</button>`;
          } else if (!questOk) {
            actionHtml = `<button data-buy-lic="${lic.id}" type="button" class="btn-pill shrink-0 px-3 py-2 rounded-xl mono text-[10px] font-semibold bg-amber-950/70 border border-amber-500/45 text-amber-200">${t('needQuestBtn', { quest: reqQuestName })}</button>`;
          } else {
            actionHtml = `<button data-buy-lic="${lic.id}" type="button" class="btn-pill shrink-0 px-3 py-2 rounded-xl mono text-[10px] font-bold ${canBuy ? 'bg-amber-500/25 border border-amber-400/60 text-amber-200' : 'bg-slate-800/80 border border-slate-700 text-slate-400'}">${t('buyLicenseBtn', { price: lic.price })}</button>`;
          }

          return `<div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-3.5 flex items-center justify-between gap-3">
            <div class="space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-bold text-sm text-white">${areaName(area)}</span>
                <span class="mono text-[10px] px-2 py-0.5 rounded bg-slate-900 ${lvlOk ? 'text-emerald-300' : 'text-rose-300'}">${t('reqLevelBadge', { lvl: area.minLevel })}</span>
                <span class="mono text-[10px] px-2 py-0.5 rounded bg-slate-900 ${questOk ? 'text-emerald-300' : 'text-amber-300'}">${t('reqQuestBadge', { quest: reqQuestName })}</span>
                <span class="mono text-[10px] px-2 py-0.5 rounded bg-slate-900 text-amber-300">${licenseName(lic)}</span>
              </div>
              <div class="text-slate-300">${licenseDesc(lic)}</div>
            </div>
            ${actionHtml}
          </div>`;
        }).join('');

        modalBody.innerHTML = `<div class="space-y-2.5">${rows}</div>`;
        modalEl.classList.remove('hidden');

        modalBody.querySelectorAll('[data-buy-lic]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const licId = btn.getAttribute('data-buy-lic');
            buyLicenseById(licId, openLicensesModal);
          });
        });
      }

      function sellAll(npc) {
        let total = 0;
        let count = 0;
        const mult = hasTool('deep_magnet') ? 1.15 : 1;
        for (const [key, n] of Object.entries(state.cargo)) {
          const { itemId, mutId } = parseCargoKey(key);
          if (CATCH_ITEMS[itemId] && n > 0) {
            total += Math.round(n * getCatchValue(CATCH_ITEMS[itemId], mutId) * mult);
            count += n;
          }
        }
        if (!count) {
          showToast(t('emptyCargo'));
          return;
        }
        state.cargo = {};
        state.cash += total;
        state.totalEarned += total;
        saveState();
        playTone(720, 0.14, 'triangle', 0.07);
        showToast(t('soldAll', { count, total }));
        openNpcModal(npc || { kind: 'merchant', name: 'Merchant' });
      }

