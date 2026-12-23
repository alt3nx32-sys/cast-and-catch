      function renderScoreboard() {
        const tbody = document.getElementById('tab-scoreboard-body');
        const timeLbl = document.getElementById('tab-time-lbl');
        if (!tbody) return;
        if (timeLbl) timeLbl.textContent = getDayPhaseLabel(state.dayTime);

        const list = [];
        const seenAcc = new Set();
        for (const rp of remotePlayers.values()) {
          if (rp.isSelf) continue;
          if (rp.accountName && rp.accountName === state.accountName && rp.nick === state.nick && wsStatus === 'online') continue;
          list.push(rp);
        }
        list.push({
          nick: state.nick,
          accountName: state.accountName,
          level: state.level,
          totalEarned: state.totalEarned,
          streak: state.catchStreak,
          zone: t(getCurrentZoneKey()),
          activeTitle: state.activeTitle,
          fishing: fishing.phase !== 'idle' ? { zone: fishing.zone } : null,
          isSelf: true
        });
        list.sort((a, b) => ((Number(b.level) || 1) - (Number(a.level) || 1)) || ((Number(b.totalEarned) || 0) - (Number(a.totalEarned) || 0)));

        tbody.innerHTML = list.map((p, idx) => {
          const titleTxt = state.lang === 'en' && p.titleLabelEn ? p.titleLabelEn : (p.titleLabel || getActiveTitleLabel(p.activeTitle));
          const status = p.fishing ? `🎣 ${escapeHtml(p.fishing.zone || '')}` : '🧭';
          return `<tr class="${p.isSelf ? 'bg-sky-500/10 text-white' : 'text-slate-200'}">
            <td class="py-1.5 pr-3 text-slate-400">${idx + 1}</td>
            <td class="py-1.5 pr-3 font-bold">${escapeHtml(p.nick || 'Gracz')} <span class="text-orange-400">🔥${Number(p.streak) || 0}</span> ${status}</td>
            <td class="py-1.5 pr-3 text-amber-300">${escapeHtml(titleTxt)}</td>
            <td class="py-1.5 pr-3 text-fuchsia-300">LV.${Number(p.level) || 1}</td>
            <td class="py-1.5 pr-3 text-emerald-300">${escapeHtml(p.zone || '-')}</td>
            <td class="py-1.5 text-right text-amber-200">$${Number(p.totalEarned) || 0}</td>
          </tr>`;
        }).join('');
      }

      // Tytuł jest dostępny, gdy spełnione są WSZYSTKIE wymagania (poziom, zarobki, seria).
      // Stare wpisy w unlockedTitles nie odblokowują tytułów zwykłych – tylko adminowe (OG / ADMIN).
      function isTitleAvailable(ti) {
        if (ti.adminOnly) return isAdminAccount() || (Array.isArray(state.unlockedTitles) && state.unlockedTitles.includes(ti.id));
        return (!ti.minStreak || (state.bestStreak || 0) >= ti.minStreak) && state.level >= ti.minLevel && state.totalEarned >= ti.minEarned;
      }

      function openProfileModal() {
        gearOpen = false;
        gearMenu.classList.add('hidden');
        modalRole.textContent = bi('PROFIL & TYTUŁY', 'PROFILE & TITLES');
        modalTitle.textContent = `${state.nick} · LV.${state.level}`;

        const unlocked = new Set(Array.isArray(state.unlockedTitles) ? state.unlockedTitles : ['novice']);
        const titleCards = SERVER_TITLES.map((ti) => {
          const isUnlocked = isTitleAvailable(ti);
          const isActive = state.activeTitle === ti.id;
          const label = state.lang === 'en' && ti.labelEn ? ti.labelEn : ti.label;
          return `<div class="rounded-xl p-3 border flex items-center justify-between gap-3 ${isActive ? 'bg-amber-500/15 border-amber-400/60' : 'bg-slate-800/75 border-slate-700/75'}">
            <div>
              <div class="font-bold text-white">${escapeHtml(label)}</div>
              <div class="mono text-[10px] text-slate-400">${ti.minStreak ? `🔥 ${bi('SERIA', 'STREAK')} ${Math.min(state.bestStreak || 0, ti.minStreak)}/${ti.minStreak}` : `REQ: LV.${ti.minLevel} · $${ti.minEarned}`}</div>
            </div>
            <button data-set-title="${ti.id}" ${isUnlocked ? '' : 'disabled'} type="button" class="btn-pill px-3 py-1.5 rounded-xl mono text-[10px] font-bold ${isActive ? 'bg-emerald-500/25 border border-emerald-400/60 text-emerald-200' : (isUnlocked ? 'bg-sky-500/20 border border-sky-400/50 text-sky-200' : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed')}">
              ${isActive ? bi('AKTYWNY', 'ACTIVE') : (isUnlocked ? bi('ZAŁÓŻ', 'EQUIP') : bi('ZABLOKOWANY', 'LOCKED'))}
            </button>
          </div>`;
        }).join('');

        modalBody.innerHTML = `
          <div class="space-y-4">
            <div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 mono text-xs">
              <div><div class="text-[10px] text-slate-400">${bi('KONTO', 'ACCOUNT')}</div><div class="font-bold text-sky-300">@${escapeHtml(state.accountName || state.nick)}</div></div>
              <div><div class="text-[10px] text-slate-400">${bi('POZIOM', 'LEVEL')}</div><div class="font-bold text-fuchsia-300">LV.${state.level}</div></div>
              <div><div class="text-[10px] text-slate-400">${bi('ZAROBEK', 'EARNINGS')}</div><div class="font-bold text-amber-300">$${state.totalEarned}</div></div>
              <div><div class="text-[10px] text-slate-400">${bi('TYTUŁ', 'TITLE')}</div><div class="font-bold text-emerald-300">${escapeHtml(getActiveTitleLabel())}</div></div>
            </div>
            <div class="space-y-2">
              <div class="mono text-[10px] font-bold text-amber-300">${bi('TYTUŁY', 'TITLES')}</div>
              ${titleCards}
            </div>
          </div>
        `;
        modalEl.classList.remove('hidden');

        modalBody.querySelectorAll('[data-set-title]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const titleId = btn.getAttribute('data-set-title');
            if (!titleId || btn.disabled) return;
            const meta = SERVER_TITLES.find((x) => x.id === titleId);
            if (!meta || !isTitleAvailable(meta)) return;
            state.activeTitle = titleId;
            if (!state.unlockedTitles.includes(titleId)) state.unlockedTitles.push(titleId);
            saveState();
            if (wsStatus === 'online') {
              sendNetPayload({ type: 'set_title', titleId });
              sendPlayerStateNow();
            }
            renderHud();
            renderScoreboard();
            openProfileModal();
          });
        });
      }

      const SKIN_NAMES = {
        none: ['BRAK', 'NONE'], cap: ['CZAPKA', 'CAP'], crown: ['KORONA', 'CROWN'], bucket: ['KAPELUSZ RYBAKA', 'BUCKET HAT'],
        straw: ['SŁOMKOWY', 'STRAW HAT'], beanie: ['CZAPKA ZIMOWA', 'BEANIE'], captain: ['KAPITAŃSKA', 'CAPTAIN'],
        glow: ['BLASK', 'GLOW'], ring: ['PIERŚCIEŃ', 'RING'], sparkle: ['ISKRY', 'SPARKLE'], bubbles: ['BAŃKI', 'BUBBLES'],
        jacket: ['KURTKA', 'JACKET'], vest: ['KAMIZELKA', 'VEST'], raincoat: ['PŁASZCZ', 'RAINCOAT'], hoodie: ['BLUZA', 'HOODIE'],
        pirate: ['PIRACKI', 'PIRATE'], wizard: ['CZARODZIEJ', 'WIZARD'], cowboy: ['KOWBOJSKI', 'COWBOY'],
        headphones: ['SŁUCHAWKI', 'HEADPHONES'], catears: ['KOCIE USZY', 'CAT EARS'],
        hearts: ['SERCA', 'HEARTS'], fire: ['OGIEŃ', 'FIRE'], snow: ['ŚNIEG', 'SNOW'],
        suit: ['GARNITUR', 'SUIT'], stripes: ['PASKI', 'STRIPES']
      };
      function skinName(id) { const n = SKIN_NAMES[id]; return n ? (state.lang === 'en' ? n[1] : n[0]) : id; }

      // Podgląd postaci w oknie skina: chwilowo podmieniamy kontekst rysowania.
      function drawSkinPreview() {
        const pc = document.getElementById('skin-preview');
        const pctx = pc?.getContext('2d');
        if (!pctx) return;
        const sc = 3.4;
        pctx.setTransform(1, 0, 0, 1, 0, 0);
        pctx.clearRect(0, 0, pc.width, pc.height);
        const bg = pctx.createLinearGradient(0, 0, 0, pc.height);
        bg.addColorStop(0, '#0e2a47');
        bg.addColorStop(1, '#0b3d63');
        pctx.fillStyle = bg;
        pctx.fillRect(0, 0, pc.width, pc.height);
        pctx.setTransform(sc, 0, 0, sc, 0, 0);
        const prev = ctx;
        ctx = pctx;
        try {
          drawCharacterEntity(15, 20, 9, state.nick, state.level, state.skin, getRod(), 0.45, null, null, false, 0, '', { hideLabel: true });
        } finally {
          ctx = prev;
        }
      }

      function openSkinModal() {
        gearOpen = false;
        gearMenu.classList.add('hidden');
        modalRole.textContent = t('skinRole');
        modalTitle.textContent = t('skinTitle');

        const colorSwatches = SKIN_COLORS.map((col) => {
          const active = state.skin.color === col;
          return `<button type="button" data-skin-color="${col}" class="btn-pill w-8 h-8 rounded-full border-2 ${active ? 'border-white scale-110' : 'border-slate-700'}" style="background:${col}"></button>`;
        }).join('');

        const hatButtons = SKIN_HATS.map((hat) => {
          const active = state.skin.hat === hat;
          return `<button type="button" data-skin-hat="${hat}" class="btn-pill px-3 py-1.5 rounded-xl mono uppercase text-[11px] border ${active ? 'bg-sky-500/25 border-sky-400 text-sky-200' : 'bg-slate-800/80 border-slate-700 text-slate-300'}">${skinName(hat)}</button>`;
        }).join('');

        const auraButtons = SKIN_AURAS.map((aura) => {
          const active = state.skin.aura === aura;
          return `<button type="button" data-skin-aura="${aura}" class="btn-pill px-3 py-1.5 rounded-xl mono uppercase text-[11px] border ${active ? 'bg-amber-500/25 border-amber-400 text-amber-200' : 'bg-slate-800/80 border-slate-700 text-slate-300'}">${skinName(aura)}</button>`;
        }).join('');

        const outfitButtons = SKIN_OUTFITS.map((o) => {
          const active = (state.skin.outfit || 'jacket') === o;
          return `<button type="button" data-skin-outfit="${o}" class="btn-pill px-3 py-1.5 rounded-xl mono uppercase text-[11px] border ${active ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200' : 'bg-slate-800/80 border-slate-700 text-slate-300'}">${skinName(o)}</button>`;
        }).join('');

        const bodyButtons = [['male', bi('MĘŻCZYZNA', 'MALE')], ['female', bi('KOBIETA', 'FEMALE')]].map(([id, label]) => {
          const active = (state.skin.body || 'male') === id;
          return `<button type="button" data-skin-body="${id}" class="btn-pill px-3 py-1.5 rounded-xl mono text-[11px] border ${active ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-200' : 'bg-slate-800/80 border-slate-700 text-slate-300'}">${label}</button>`;
        }).join('');

        modalBody.innerHTML = `
          <div class="space-y-4">
            <div class="flex justify-center"><canvas id="skin-preview" width="150" height="150" class="rounded-2xl border border-slate-700"></canvas></div>
            <div>
              <label for="skin-nick-input" class="block mono text-[10px] text-slate-400 mb-1">${t('nickLabel')}</label>
              <input id="skin-nick-input" type="text" maxlength="16" value="${escapeAttr(state.nick)}" class="w-full rounded-xl bg-slate-900/90 border border-slate-700 px-3 py-2 text-xs mono text-white focus:outline-none focus:border-sky-400" />
            </div>
            <div>
              <div class="mono text-[10px] text-slate-400 mb-1.5">${bi('POSTAĆ', 'CHARACTER')}</div>
              <div class="flex flex-wrap gap-2">${bodyButtons}</div>
            </div>
            <div>
              <div class="mono text-[10px] text-slate-400 mb-1.5">${t('colorLabel')}</div>
              <div class="flex flex-wrap gap-2">${colorSwatches}</div>
            </div>
            <div>
              <div class="mono text-[10px] text-slate-400 mb-1.5">${state.lang === 'en' ? 'OUTFIT' : 'STRÓJ'}</div>
              <div class="flex flex-wrap gap-2">${outfitButtons}</div>
            </div>
            <div>
              <div class="mono text-[10px] text-slate-400 mb-1.5">${t('hatLabel')}</div>
              <div class="flex flex-wrap gap-2">${hatButtons}</div>
            </div>
            <div>
              <div class="mono text-[10px] text-slate-400 mb-1.5">${t('auraLabel')}</div>
              <div class="flex flex-wrap gap-2">${auraButtons}</div>
            </div>
            <div class="pt-1 flex justify-end">
              <button id="save-skin-btn" type="button" class="btn-pill px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 mono font-semibold">${t('saveSkinBtn')}</button>
            </div>
          </div>
        `;
        modalEl.classList.remove('hidden');

        modalBody.querySelectorAll('[data-skin-color]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.skin.color = btn.getAttribute('data-skin-color');
            openSkinModal();
          });
        });
        modalBody.querySelectorAll('[data-skin-outfit]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.skin.outfit = btn.getAttribute('data-skin-outfit');
            openSkinModal();
          });
        });
        modalBody.querySelectorAll('[data-skin-body]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.skin.body = btn.getAttribute('data-skin-body');
            openSkinModal();
          });
        });
        drawSkinPreview();
        modalBody.querySelectorAll('[data-skin-hat]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.skin.hat = btn.getAttribute('data-skin-hat');
            openSkinModal();
          });
        });
        modalBody.querySelectorAll('[data-skin-aura]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.skin.aura = btn.getAttribute('data-skin-aura');
            openSkinModal();
          });
        });
        document.getElementById('save-skin-btn')?.addEventListener('click', () => {
          const inp = document.getElementById('skin-nick-input');
          const nextNick = (inp?.value || '').trim().slice(0, 16);
          if (nextNick) state.nick = nextNick;
          saveState();
          renderHud();
          sendPlayerStateNow();
          showToast(t('skinSaved'));
          closeModal();
        });
      }

      function openAccountModal() {
        gearOpen = false;
        gearMenu.classList.add('hidden');
        modalRole.textContent = t('accountRole');
        modalTitle.textContent = t('accountTitle');

        const allAcc = loadAccounts();
        const accNames = Object.keys(allAcc);

        modalBody.innerHTML = `
          <div class="space-y-4">
            <div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-3.5 space-y-2.5">
              <div class="mono text-[10px] text-amber-300">${t('localAccountTitle')}</div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label for="acc-name-input" class="block mono text-[10px] text-slate-400 mb-1">${t('accountNameLabel')}</label>
                  <input id="acc-name-input" type="text" maxlength="16" value="${escapeAttr(state.accountName)}" class="w-full rounded-xl bg-slate-950/90 border border-slate-700 px-3 py-2 text-xs mono text-white focus:outline-none focus:border-sky-400" />
                </div>
                <div>
                  <label for="acc-pin-input" class="block mono text-[10px] text-slate-400 mb-1">${t('accountPinLabel')}</label>
                  <input id="acc-pin-input" type="password" maxlength="8" value="${escapeAttr(allAcc[state.accountName]?.pin || '')}" class="w-full rounded-xl bg-slate-950/90 border border-slate-700 px-3 py-2 text-xs mono text-white focus:outline-none focus:border-sky-400" />
                </div>
              </div>
              <div class="flex justify-end pt-1">
                <button id="acc-save-btn" type="button" class="btn-pill px-4 py-2 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 mono font-semibold">${t('loginRegisterBtn')}</button>
              </div>
              ${accNames.length ? `<div class="pt-2 border-t border-slate-700/60 space-y-1.5">${accNames.map((name) => {
                const entry = allAcc[name];
                const savedCash = Number(entry?.data?.cash) || 0;
                const savedLvl = Number(entry?.data?.level) || 1;
                return `<div class="flex items-center justify-between gap-2 rounded-lg bg-slate-900/75 px-3 py-1.5">
                  <span class="mono text-xs text-white font-semibold">${escapeHtml(name)} <span class="text-fuchsia-300">LV.${savedLvl}</span> <span class="text-amber-300">($${savedCash})</span></span>
                  <button data-load-acc="${escapeAttr(name)}" type="button" class="btn-pill px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 mono text-[10px] text-sky-200">${t('switchBtn')}</button>
                </div>`;
              }).join('')}</div>` : ''}
            </div>
          </div>
        `;
        modalEl.classList.remove('hidden');

        document.getElementById('acc-save-btn')?.addEventListener('click', () => {
          const accName = (document.getElementById('acc-name-input')?.value || '').trim().slice(0, 16);
          const accPin = (document.getElementById('acc-pin-input')?.value || '').trim().slice(0, 8);
          if (!accName) return;
          const currentAll = loadAccounts();
          if (currentAll[accName] && accPin) { // zapamiętaj nowy PIN
            currentAll[accName].pin = accPin;
            saveAccounts(currentAll);
          }
          if (currentAll[accName]) {
            state = sanitizeGameState({ ...currentAll[accName].data, accountName: accName, nick: accName, lang: state.lang });
            try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
          } else {
            state.accountName = accName;
            state.nick = accName;
            currentAll[accName] = { pin: accPin, data: sanitizeGameState(state), updatedAt: Date.now() };
            saveAccounts(currentAll);
            try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
          }
          if (wsStatus === 'online') {
            sendNetPayload({ type: 'account_auth', accountName: accName, pin: accPin, profile: sanitizeGameState(state) });
            sendPlayerStateNow();
          }
          renderHud();
          showToast(t('accountSaved', { name: accName }));
          openAccountModal();
        });

        modalBody.querySelectorAll('[data-load-acc]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const targetName = btn.getAttribute('data-load-acc');
            const currentAll = loadAccounts();
            if (!targetName || !currentAll[targetName]) return;
            state = sanitizeGameState({ ...currentAll[targetName].data, accountName: targetName, nick: targetName, lang: state.lang });
            try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
            if (wsStatus === 'online') {
              sendNetPayload({ type: 'account_auth', accountName: targetName, pin: currentAll[targetName].pin || '', profile: sanitizeGameState(state) });
              sendPlayerStateNow();
            }
            renderHud();
            showToast(t('accountSaved', { name: targetName }));
            openAccountModal();
          });
        });
      }

      function openRemotePlayerProfile(rp) {
        if (!rp) return;
        gearOpen = false;
        gearMenu.classList.add('hidden');
        modalRole.textContent = t('playerProfileRole');
        modalTitle.textContent = String(rp.nick || 'Gracz').slice(0, 16);
        const r = RODS[rp.rodId] || RODS.field;
        const statusText = rp.fishing
          ? t('statusFishing', { zone: rp.fishing.zone || '?' })
          : t('statusExploring');

        modalBody.innerHTML = `
          <div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-4 space-y-2.5">
            <div class="flex items-center gap-3">
              <span class="w-4 h-4 rounded-full border border-white/70 inline-block" style="background:${SKIN_COLORS.includes(rp.skin?.color) ? rp.skin.color : '#38bdf8'}"></span>
              <span class="font-bold text-sm text-white">${escapeHtml(rp.nick || 'Gracz')}</span>
              <span class="mono text-[10px] px-2 py-0.5 rounded bg-slate-900 text-fuchsia-300">LV.${Number(rp.level) || 1}</span>
              ${rp.accountName ? `<span class="mono text-[10px] px-2 py-0.5 rounded bg-slate-900 text-sky-300">@${escapeHtml(rp.accountName)}</span>` : ''}
            </div>
            <div class="grid grid-cols-2 gap-2 pt-1 mono text-[11px]">
              <div class="text-slate-400">${t('playerZoneLabel')}: <span class="text-emerald-300">${escapeHtml(rp.zone || '-')}</span></div>
              <div class="text-slate-400">${t('playerRodLabel')}: <span class="text-sky-300">${rodName(r)}</span></div>
              <div class="text-slate-400">${t('playerCashLabel')}: <span class="text-amber-300">$${Number(rp.totalEarned) || 0}</span></div>
              <div class="text-slate-400">${t('playerStatusLabel')}: <span class="text-slate-200">${statusText}</span></div>
            </div>
          </div>
        `;
        modalEl.classList.remove('hidden');
      }

