      // Uprawnienia admina nadaje WYŁĄCZNIE serwer po poprawnym tokenie (admin_ok).
      let adminAuthed = false;
      let adminPanelAllowed = false; // ustawia wyłącznie serwer

      function isAdminAccount() {
        return adminAuthed;
      }

      function openAdminModal() {
        if (!adminAuthed) {
          if (wsStatus !== 'online') {
            showToast(bi('Panel admina wymaga połączenia z serwerem.', 'The admin panel requires a server connection.'), 2400);
            return;
          }
          const token = window.prompt(bi('Token administratora:', 'Administrator token:'));
          if (token) sendNetPayload({ type: 'admin_auth', token });
          return;
        }
        gearOpen = false;
        gearMenu.classList.add('hidden');
        modalRole.textContent = 'ADMIN PANEL · HALT3N';
        modalTitle.textContent = bi('Panel Administracyjny', 'Administration Panel');

        modalBody.innerHTML = `
          <div class="space-y-4">
            <div class="rounded-xl bg-rose-950/40 border border-rose-500/40 p-3.5 flex flex-wrap items-center justify-between gap-2 mono text-xs">
              <div>
                <div class="text-[10px] text-rose-300">${bi('ZALOGOWANY ADMIN', 'ADMIN LOGGED IN')}</div>
                <div class="font-bold text-white">@${escapeHtml(state.accountName || state.nick)} · LV.${state.level} · $${state.cash}</div>
              </div>
              <div class="flex flex-wrap gap-1.5">
                <button data-adm="cash10k" type="button" class="btn-pill px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200">+$10,000</button>
                <button data-adm="lvl5" type="button" class="btn-pill px-2.5 py-1.5 rounded-lg bg-fuchsia-500/20 border border-fuchsia-400/50 text-fuchsia-200">+5 LV</button>
                <button data-adm="all_lic" type="button" class="btn-pill px-2.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200">ALL LICENSES</button>
                <button data-adm="all_rods" type="button" class="btn-pill px-2.5 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-200">ALL RODS</button>
              </div>
            </div>

            <div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-3.5 space-y-2.5">
              <div class="mono text-[10px] font-bold text-sky-300">${bi('SPAWN RYBY (VANILLA / MUTACJA)', 'SPAWN FISH (VANILLA / MUTATION)')}</div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select id="adm-fish-id" class="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs mono text-white">
                  ${Object.values(CATCH_ITEMS).map((it) => `<option value="${it.id}">${escapeHtml(itemName(it))}</option>`).join('')}
                </select>
                <select id="adm-mut-id" class="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs mono text-white">
                  ${Object.values(MUTATIONS).map((m) => `<option value="${m.id}">${escapeHtml(mutationName(m))} (${m.mult}x)</option>`).join('')}
                </select>
                <button id="adm-spawn-btn" type="button" class="btn-pill px-3 py-2 rounded-xl bg-emerald-500/25 border border-emerald-400/60 text-emerald-200 mono font-bold">${bi('DODAJ x3', 'ADD x3')}</button>
              </div>
            </div>

            <div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-3.5 space-y-2.5">
              <div class="mono text-[10px] font-bold text-amber-300">${bi('CZAS ŚWIATA &amp; BROADCAST', 'WORLD TIME &amp; BROADCAST')}</div>
              <div class="flex flex-wrap gap-2">
                <button data-adm="time_day" type="button" class="btn-pill px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 mono text-amber-300">${bi('☀ DZIEŃ', '☀ DAY')}</button>
                <button data-adm="time_night" type="button" class="btn-pill px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 mono text-indigo-300">${bi('🌙 NOC', '🌙 NIGHT')}</button>
                <button data-adm="unlock_titles" type="button" class="btn-pill px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 mono text-fuchsia-300">ALL TITLES</button>
                <button id="adm-restart-btn" type="button" class="btn-pill px-3 py-1.5 rounded-lg bg-rose-950/70 border border-rose-500/50 mono text-rose-200">RESTART SERWERA</button>
              </div>
            </div>
          </div>
        `;
        modalEl.classList.remove('hidden');

        const restartBtn = document.getElementById('adm-restart-btn');
        restartBtn?.addEventListener('click', () => {
          if (!restartBtn.dataset.sure) { // drugie kliknięcie potwierdza
            restartBtn.dataset.sure = '1';
            restartBtn.textContent = 'NA PEWNO? KLIKNIJ JESZCZE RAZ';
            return;
          }
          saveState();
          sendNetPayload({ type: 'admin_restart' });
          restartBtn.disabled = true;
          showToast('Restart serwera. Strona odświeży się za chwilę.', 6000);
          setTimeout(() => window.location.reload(), 6000);
        });

        modalBody.querySelectorAll('[data-adm]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const act = btn.getAttribute('data-adm');
            if (act === 'cash10k') {
              state.cash += 10000;
              state.totalEarned += 10000;
            } else if (act === 'lvl5') {
              state.level = Math.min(999, state.level + 5);
            } else if (act === 'all_lic') {
              state.ownedLicenses = Object.keys(LICENSES);
            } else if (act === 'all_rods') {
              state.ownedRods = Object.keys(RODS);
              state.rodId = 'abyss';
            } else if (act === 'time_day') {
              state.dayTime = 0.5;
              sendNetPayload({ type: 'admin_set_time', dayTime: 0.5 });
            } else if (act === 'time_night') {
              state.dayTime = 0.05;
              sendNetPayload({ type: 'admin_set_time', dayTime: 0.05 });
            } else if (act === 'unlock_titles') {
              state.unlockedTitles = SERVER_TITLES.map((ti) => ti.id);
              state.activeTitle = 'abyss_lord';
            }
            saveState();
            renderHud();
            openAdminModal();
          });
        });

        document.getElementById('adm-spawn-btn')?.addEventListener('click', () => {
          const fishId = document.getElementById('adm-fish-id')?.value || 'vanilla_perch';
          const mutId = document.getElementById('adm-mut-id')?.value || 'none';
          const key = cargoKey(fishId, mutId);
          state.cargo[key] = (state.cargo[key] || 0) + 3;
          state.bestiary[fishId] = (state.bestiary[fishId] || 0) + 3;
          saveState();
          renderHud();
          showToast(`Admin spawn: +3 ${formatCatchLabel(CATCH_ITEMS[fishId] || CATCH_ITEMS.vanilla_perch, mutId)}`, 2200);
        });

        const extraBox = document.createElement('div');
        extraBox.className = 'space-y-3 pt-2 border-t border-slate-700/70';
        extraBox.innerHTML = `
          <div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-3.5 space-y-2.5">
            <div class="mono text-[10px] font-bold text-fuchsia-300">${bi('NADAJ TYTUŁ GRACZOWI (OG / ADMIN)', 'GRANT PLAYER TITLE (OG / ADMIN)')}</div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input id="adm-target-nick" type="text" maxlength="16" placeholder="Nick gracza (np. alt3n)" value="${escapeAttr(state.nick)}" class="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs mono text-white" />
              <select id="adm-grant-title" class="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs mono text-white">
                <option value="og">OG</option>
                <option value="admin">ADMIN</option>
              </select>
              <button id="adm-grant-btn" type="button" class="btn-pill px-3 py-2 rounded-xl bg-fuchsia-500/25 border border-fuchsia-400/60 text-fuchsia-200 mono font-bold">NADaj</button>
            </div>
          </div>
          <div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-3.5 space-y-2">
            <div class="mono text-[10px] font-bold text-cyan-300">EVENTY POGODOWE (FISCH STYLE)</div>
            <div class="flex flex-wrap gap-1.5">
              ${Object.values(WEATHER_EVENTS).filter((ev) => !ev.totemOnly).map((ev) => {
                const active = state.activeEvent === ev.id;
                return `<button data-adm-ev="${ev.id}" type="button" class="btn-pill px-2.5 py-1.5 rounded-lg mono text-[10px] font-bold ${active ? 'bg-cyan-500/30 border border-cyan-300 text-white' : 'bg-slate-900 border border-slate-700 text-cyan-200'}">${escapeHtml(state.lang === 'en' ? ev.nameEn : ev.name)} (${ev.mult}x)</button>`;
              }).join('')}
            </div>
          </div>
        `;
        modalBody.firstElementChild?.appendChild(extraBox);

        document.getElementById('adm-grant-btn')?.addEventListener('click', () => {
          const targetNick = (document.getElementById('adm-target-nick')?.value || '').trim().slice(0, 16);
          const titleId = document.getElementById('adm-grant-title')?.value || 'og';
          if (!targetNick) return;
          state.grantedTitles = state.grantedTitles || {};
          const arr = new Set(state.grantedTitles[targetNick] || []);
          arr.add(titleId);
          state.grantedTitles[targetNick] = Array.from(arr);
          if (targetNick.toLowerCase() === String(state.nick || '').toLowerCase()) {
            if (!state.unlockedTitles.includes(titleId)) state.unlockedTitles.push(titleId);
            state.activeTitle = titleId;
          }
          sendNetPayload({ type: 'admin_grant_title', targetNick, titleId });
          saveState();
          renderHud();
        });
        const giftTargetEl = document.getElementById('adm-grant-btn')?.closest('.space-y-3');
        if (giftTargetEl && !document.getElementById('adm-gift-btn')) {
          const wrap = document.createElement('div');
          wrap.innerHTML = `<div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-3.5 space-y-2.5">
            <div class="mono text-[10px] font-bold text-emerald-300">${bi('WYŚLIJ GRACZOWI: KASA / LV / WĘDKA', 'SEND TO PLAYER: CASH / LV / ROD')}</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input id="adm-gift-target" type="text" maxlength="16" placeholder="Nick lub konto (np. alt3n)" value="${escapeAttr(state.nick)}" class="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs mono text-white" />
              <select id="adm-gift-rod" class="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs mono text-white">
                <option value="">${bi('(bez zmiany wędki)', '(keep current rod)')}</option>
                ${Object.values(RODS).map((r) => `<option value="${r.id}">${escapeHtml(rodName(r))}</option>`).join('')}
              </select>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input id="adm-gift-cash" type="number" min="0" step="100" value="1000" placeholder="Kasa ($)" class="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs mono text-white" />
              <input id="adm-gift-lvl" type="number" min="0" max="500" step="1" value="1" placeholder="+LV" class="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs mono text-white" />
              <button id="adm-gift-btn" type="button" class="btn-pill px-3 py-2 rounded-xl bg-emerald-500/25 border border-emerald-400/60 text-emerald-200 mono font-bold">${bi('WYŚLIJ GIFT', 'SEND GIFT')}</button>
            </div>
          </div>`;
          giftTargetEl.prepend(wrap.firstElementChild);
        }
        document.getElementById('adm-gift-btn')?.addEventListener('click', () => {
          const targetNick = (document.getElementById('adm-gift-target')?.value || '').trim().slice(0, 16);
          const rodId = (document.getElementById('adm-gift-rod')?.value || '').trim();
          const cashAdd = Math.max(0, Number(document.getElementById('adm-gift-cash')?.value) || 0);
          const lvlAdd = Math.max(0, Number(document.getElementById('adm-gift-lvl')?.value) || 0);
          if (!targetNick) return;
          if (targetNick.toLowerCase() === String(state.nick || '').toLowerCase() || targetNick.toLowerCase() === String(state.accountName || '').toLowerCase()) {
            if (cashAdd > 0) {
              state.cash = (Number(state.cash) || 0) + cashAdd;
              state.totalEarned = (Number(state.totalEarned) || 0) + cashAdd;
            }
            if (lvlAdd > 0) state.level = Math.min(999, (Number(state.level) || 1) + lvlAdd);
            if (rodId && RODS[rodId]) {
              state.ownedRods = Array.from(new Set([...(state.ownedRods || ['field']), rodId]));
              state.rodId = rodId;
            }
          }
          sendNetPayload({ type: 'admin_gift', targetNick, cash: cashAdd, levels: lvlAdd, rodId: rodId || null });
          saveState();
          renderHud();
          showToast(bi(`Wysłano gift dla ${targetNick} (serwer zapisze + wyśle online)`, `Gift sent to ${targetNick} (the server will save and deliver it online).`), 2600);
        });

        modalBody.querySelectorAll('[data-adm-ev]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const evId = btn.getAttribute('data-adm-ev');
            if (!WEATHER_EVENTS[evId]) return;
            state.activeEvent = evId;
            sendNetPayload({ type: 'admin_set_event', eventId: evId });
            saveState();
            renderHud();
            showToast(`Event pogodowy: ${WEATHER_EVENTS[evId].name} (${WEATHER_EVENTS[evId].mult}x)`, 2400);
            openAdminModal();
          });
        });
      }

