      // DOM dotykamy tylko, gdy coś się faktycznie zmieniło
      function setText(id, value) {
        const el = document.getElementById(id);
        const next = String(value);
        if (el && el.textContent !== next) el.textContent = next;
      }
      function setHtml(el, html) {
        if (el && el._html !== html) { el.innerHTML = html; el._html = html; }
      }

      function renderHud() {
        setText('hud-nick', state.nick);
        const adminBtnEl = document.getElementById('btn-admin');
        if (adminBtnEl) adminBtnEl.classList.toggle('hidden', !(isAdminAccount() || (wsStatus === 'online' && adminPanelAllowed)));
        const hudTitleEl = document.getElementById('hud-title');
        if (hudTitleEl) hudTitleEl.textContent = getActiveTitleLabel(state.activeTitle);
        setText('hud-lvl', `LV.${state.level} (${state.xp}/${xpForNextLevel(state.level)} XP)`);
        setText('hud-streak', state.catchStreak || 0);
        setText('hud-cash', `$${state.cash}`);
        setText('hud-cargo', `${getCargoCount()} / ${getCargoCapacity()}`);
        setText('hud-rod', rodShort(getRod()));
        const evObj = WEATHER_EVENTS[state.activeEvent] || WEATHER_EVENTS.clear;
        const evLabel = evObj.id !== 'clear' ? ` · ⚡ ${state.lang === 'en' ? evObj.nameEn : evObj.name}` : '';
        setText('daytime-badge', `${getDayPhaseLabel(state.dayTime)}${evLabel}`);
        setText('lbl-cash', t('cash'));
        setText('lbl-cargo', t('cargo'));
        setText('lbl-rod', t('rod'));
        setText('lbl-gear', t('gear'));
        setText('btn-main-menu', t('menuBackBtn'));
        setText('btn-account', t('accountBtn'));
        setText('btn-inv', t('invBtn'));
        setText('btn-licenses', t('licBtn'));
        setText('btn-bestiary', t('bestiaryBtn'));
        setText('btn-skin', t('skinBtn'));
        setText('btn-full', t('fullBtn'));
        setText('btn-home', bi('🏝️ AWARYJNY POWRÓT', '🏝️ EMERGENCY RETURN'));
        setText('btn-reset', t('resetBtn'));
        setText('btn-lang', t('langBtn'));
        setText('btn-sound', state.soundOn ? t('soundOn') : t('soundOff'));
        setText('btn-tilt', state.tilt25d ? t('view25d') : t('view2d'));
        setText('btn-center', state.keepPlayerCenter ? t('centerOn') : t('centerOff'));

        const swampGate = checkAreaAccess('swamp');
        const canyonGate = checkAreaAccess('canyon');
        setText('compass-title', t('compassTitle'));
        setText('compass-swamp', `${t('compassSwamp')} ${swampGate.allowed ? '✓' : `[LV.${AREA_ACCESS.swamp.minLevel}·🔒]`}`);
        setText('compass-canyon', `${t('compassCanyon')} ${canyonGate.allowed ? '✓' : `[LV.${AREA_ACCESS.canyon.minLevel}·🔒]`}`);

        setText('chat-title', t('chatTitle'));
        document.getElementById('chat-input').placeholder = t('chatPlaceholder');
        setText('chat-send-btn', t('chatSend'));
        setText('minigame-sub', t('minigameSub'));

        const mpBadge = document.getElementById('mp-badge');
        if (wsStatus === 'online') {
          mpBadge.textContent = t('mpOnline', { count: remotePlayers.size + 1 });
          mpBadge.className = 'mono text-[10px] text-emerald-300';
        } else if (wsStatus === 'connecting') {
          mpBadge.textContent = t('mpConnecting');
          mpBadge.className = 'mono text-[10px] text-amber-300';
        } else {
          mpBadge.textContent = t('mpOffline');
          mpBadge.className = 'mono text-[10px] text-slate-400';
        }

        const z = t(getCurrentZoneKey());
        setText('zone-badge', `${state.tilt25d ? '2.5D' : '2D'} · ${z}`);

        const q = QUESTS[state.questIndex];
        let questHtml = q
          ? `<div class="mono text-[10px] text-emerald-300">${t('questActive')}</div><div class="font-bold text-white">${questTitle(q)}</div><div class="q-desc text-slate-300 mt-0.5">${questDesc(q)}</div><div class="mono text-[11px] text-sky-300 mt-1">${t('progressLine', { cur: state.questProgress, target: q.target, reward: q.rewardCash, xp: q.rewardXp || 40 })}</div>`
          : `<div class="mono text-[10px] text-emerald-300">${t('questAllDone')}</div>`;

        const nqActive = activeNpcQuests().slice(0, 2);
        if (nqActive.length) {
          questHtml += nqActive.map((nq) => `<div class="mt-1.5 pt-1.5 border-t border-slate-700/70"><div class="mono text-[10px] text-amber-300">${escapeHtml(bi('ZLECENIE NPC', 'NPC TASK'))}</div><div class="font-bold text-white">${escapeHtml(nqTitle(nq))}</div><div class="mono text-[11px] text-sky-300">${state.npcQuests[nq.id].pr || 0}/${nq.target}</div></div>`).join('');
        }
        setHtml(document.getElementById('quest-hud'), questHtml);

        const promptText = getInteractPrompt();
        const prompt = document.getElementById('interact-prompt');
        if (promptText && fishing.phase === 'idle') {
          prompt.textContent = touchMode ? promptText.replace(/\[E\]\s*/, '') : promptText;
          prompt.classList.remove('hidden');
        } else {
          prompt.classList.add('hidden');
        }

        const tg = typeof getInteractTarget === 'function' ? getInteractTarget() : null;
        const interactBtn = document.getElementById('touch-interact');
        if (interactBtn) {
          const show = !!(tg && fishing.phase === 'idle') || (isAboard() && fishing.phase === 'idle');
          interactBtn.classList.toggle('show', show);
          const ico = tg ? (tg.kind === 'board' ? '⛵' : tg.kind === 'disembark' ? '⚓' : '💬') : '⚓';
          interactBtn.firstChild.textContent = ico;
        }
        const castBtn = document.getElementById('touch-cast');
        if (castBtn) {
          const en = state.lang === 'en';
          const labels = { idle: en ? 'CAST' : 'RZUĆ', waiting: en ? 'CANCEL' : 'ANULUJ', bite: en ? 'HOOK!' : 'ZATNIJ!', reeling: en ? 'REEL' : 'CIĄGNIJ' };
          const ph = fishing.phase in labels ? fishing.phase : 'idle';
          setText('touch-cast-lbl', labels[ph]);
          setText('touch-cast-ico', ph === 'idle' ? '🎣' : (ph === 'bite' ? '❗' : (ph === 'reeling' ? '🌀' : '✖')));
          castBtn.classList.toggle('phase-bite', ph === 'bite');
          castBtn.classList.toggle('phase-reeling', ph === 'reeling');
        }
        const hintEl = document.getElementById('minigame-hint');
        if (hintEl && touchMode) hintEl.textContent = 'TAP';
        const musicBtn = document.getElementById('btn-music');
        if (musicBtn) {
          const bgm = document.getElementById('bgm-toggle-btn');
          musicBtn.classList.toggle('hidden', !bgm);
          if (bgm) musicBtn.textContent = bgm.textContent;
        }
        const fpsBtn = document.getElementById('btn-fps');
        if (fpsBtn) fpsBtn.textContent = (state.lang === 'en' ? 'FPS COUNTER: ' : 'LICZNIK FPS: ') + (showFps ? (state.lang === 'en' ? 'ON' : 'WŁ.') : (state.lang === 'en' ? 'OFF' : 'WYŁ.'));
        document.getElementById('fps-counter')?.classList.toggle('hidden', !showFps);
        const touchPrefBtn = document.getElementById('btn-touch');
        if (touchPrefBtn) {
          const en = state.lang === 'en';
          const v = touchPref === 'on' ? (en ? 'ON' : 'WŁ.') : touchPref === 'off' ? (en ? 'OFF' : 'WYŁ.') : 'AUTO';
          touchPrefBtn.textContent = (en ? 'TOUCH CONTROLS: ' : 'STEROWANIE DOTYKOWE: ') + v;
        }
        const playersBtn = document.getElementById('btn-players');
        if (playersBtn) playersBtn.textContent = (state.lang === 'en' ? 'PLAYERS ONLINE' : 'GRACZE ONLINE') + (touchMode ? '' : ' [TAB]');

        document.getElementById('hotbar-rod-dot').style.background = getRod().color;
        setText('hotbar-rod-name', rodShort(getRod()) + (getRodEnchants().length ? ` ✦${getEnchantTotalLevels()}` : ''));
        setText('hotbar-rod-stats', `S${getRod().power}·K${getRod().control}·Sz${getRod().luck}`);
        const caught = Object.entries(state.cargo)
          .filter(([key, n]) => {
            const { itemId } = parseCargoKey(key);
            return n > 0 && CATCH_ITEMS[itemId];
          })
          .map(([key, n]) => {
            const { itemId, mutId } = parseCargoKey(key);
            return { key, item: CATCH_ITEMS[itemId], mutId, n };
          });
        document.getElementById('hotbar-slot-0').onpointerdown = () => { heldKey = null; };
        [1, 2, 3, 4].forEach((i) => {
          const btn = document.getElementById(`hotbar-slot-${i}`);
          const e = caught[i - 1];
          if (e) {
            const mut = getMutation(e.mutId);
            const val = getCatchValue(e.item, e.mutId);
            const col = mut.id !== 'none' ? mut.color : e.item.color;
            setHtml(btn, `<div class="flex justify-between"><span class="mono text-[10px] text-slate-300">${i + 1}</span><span class="mono text-[9px] text-amber-300">x${e.n}</span></div>${fishIcon(e.item.id, col, 34)}<div class="mono text-[9px] text-amber-300">${lastKg(e.key)} kg</div>`);
            btn.onclick = () => { toggleHeld(e.key); showToast(`${formatCatchLabel(e.item, e.mutId)} ${lastKg(e.key)} kg · x${e.n} ($${e.n * val})`, 1800); };
          } else {
            setHtml(btn, `<span class="mono text-[10px] text-slate-400">${i + 1}</span><span class="text-[10px] text-slate-500">—</span><span class="mono text-[9px] text-slate-600">${t('emptySlot')}</span>`);
            btn.onclick = null;
          }
        });
      }

