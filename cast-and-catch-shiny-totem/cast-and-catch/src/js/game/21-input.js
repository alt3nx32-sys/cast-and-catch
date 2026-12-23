      window.addEventListener('resize', resizeCanvas);
      window.addEventListener('keydown', (e) => {
        const activeTag = document.activeElement?.tagName;
        const typingInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA';
        if (typingInput) return;
        if (mainMenuEl && !mainMenuEl.classList.contains('hidden')) return;

        if (e.code === 'Tab') {
          e.preventDefault();
          renderScoreboard();
          document.getElementById('tab-scoreboard')?.classList.remove('hidden');
          return;
        }
        keys.add(e.code);
        if (e.code === 'Escape') closeModal();
        if (e.code === 'KeyE' && modalEl.classList.contains('hidden')) {
          handleInteract();
        }
        if (e.code === 'KeyQ') openInventoryModal();
        if (e.code === 'KeyL') openLicensesModal();
        if (e.code === 'KeyB') openBestiaryModal();
        if (e.code === 'KeyF') {
          if (!document.fullscreenElement) {
            stageWrap.requestFullscreen?.().catch(() => {});
          } else {
            document.exitFullscreen?.().catch(() => {});
          }
        }
        if (e.code === 'Space' && modalEl.classList.contains('hidden')) {
          e.preventDefault();
          if (e.repeat) return; // przytrzymanie spacji to jedno naciśnięcie
          if (fishing.phase !== 'idle') handleFishingAction();
          else startCastAt(player.x + Math.cos(player.facingAngle) * 75, player.y + Math.sin(player.facingAngle) * 75);
        }
      });
      window.addEventListener('keyup', (e) => { if (e.code === 'Tab') document.getElementById('tab-scoreboard')?.classList.add('hidden'); keys.delete(e.code); });
      window.addEventListener('blur', () => keys.clear());

      canvas.addEventListener('mousemove', (e) => {
        const r = canvas.getBoundingClientRect();
        pointerWorld.x = cam.x + (e.clientX - r.left) / VIEW_ZOOM;
        pointerWorld.y = cam.y + (e.clientY - r.top) / VIEW_ZOOM;
      });
      let lastTouchAt = 0;

      function handleCanvasPress(clientX, clientY, isTouch) {
        if (!modalEl.classList.contains('hidden')) return;
        if (mainMenuEl && !mainMenuEl.classList.contains('hidden')) return;
        if (isTouch && gearOpen) {
          gearOpen = false;
          gearMenu.classList.add('hidden');
          return;
        }
        const r = canvas.getBoundingClientRect();
        pointerWorld.x = cam.x + (clientX - r.left) / VIEW_ZOOM;
        pointerWorld.y = cam.y + (clientY - r.top) / VIEW_ZOOM;
        if (fishing.phase === 'idle') {
          const clickedRemote = getClickedRemotePlayer(pointerWorld.x, pointerWorld.y);
          if (clickedRemote) {
            openRemotePlayerProfile(clickedRemote);
            return;
          }
          startCastAt(pointerWorld.x, pointerWorld.y);
        } else {
          handleFishingAction();
        }
      }

      canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        if (Date.now() - lastTouchAt < 800) return; // zdublowane zdarzenie myszy po dotyku
        handleCanvasPress(e.clientX, e.clientY, false);
      });
      canvas.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse') return;
        e.preventDefault();
        lastTouchAt = Date.now();
        if (touchPref !== 'off') setTouchMode(true);
        handleCanvasPress(e.clientX, e.clientY, true);
      });

      document.getElementById('chat-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = (chatInputEl?.value || '').trim();
        if (!text) return;
        if (chatInputEl) chatInputEl.value = '';
        appendChatMessage(state.nick, text);
        sendNetPayload({ type: 'chat', nick: state.nick, text });
      });

      document.getElementById('btn-chat-toggle')?.addEventListener('click', () => {
        if (document.body.classList.contains('compact')) {
          document.body.classList.remove('chat-open');
          return;
        }
        chatBodyEl?.classList.toggle('hidden');
      });
      document.getElementById('btn-chat-open')?.addEventListener('click', () => {
        document.body.classList.toggle('chat-open');
      });

      document.getElementById('btn-gear').addEventListener('click', () => {
        gearOpen = !gearOpen;
        gearMenu.classList.toggle('hidden', !gearOpen);
      });
      document.getElementById('btn-main-menu')?.addEventListener('click', openMainMenu);
      document.getElementById('btn-profile')?.addEventListener('click', openProfileModal);
      document.getElementById('btn-admin')?.addEventListener('click', openAdminModal);
      document.getElementById('btn-account').addEventListener('click', openAccountModal);
      document.getElementById('btn-inv').addEventListener('click', openInventoryModal);
      document.getElementById('btn-licenses').addEventListener('click', openLicensesModal);
      document.getElementById('btn-bestiary').addEventListener('click', openBestiaryModal);
      document.getElementById('btn-skin').addEventListener('click', openSkinModal);
      document.getElementById('btn-full').addEventListener('click', () => {
        if (!document.fullscreenElement) {
          stageWrap.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      });
      document.getElementById('btn-lang').addEventListener('click', () => {
        state.lang = state.lang === 'pl' ? 'en' : 'pl';
        saveState();
        renderHud();
        renderMainMenu();
        showToast(t('langSwitched'));
      });
      document.getElementById('btn-sound').addEventListener('click', () => {
        state.soundOn = !state.soundOn;
        saveState();
        renderHud();
      });
      document.getElementById('btn-tilt').addEventListener('click', () => {
        state.tilt25d = !state.tilt25d;
        saveState();
        applyViewTransform();
        renderHud();
      });
      document.getElementById('btn-center').addEventListener('click', () => {
        state.keepPlayerCenter = !state.keepPlayerCenter;
        saveState();
        renderHud();
      });
      // Awaryjny powrót na główną wyspę, gdy postać utknie
      document.getElementById('btn-home')?.addEventListener('click', () => {
        gearOpen = false;
        gearMenu.classList.add('hidden');
        closeTalk();
        keys.clear();
        ferryTo(9.2 * TILE, 16.5 * TILE, 'ferryReturn');
        cam.x = player.x - stageWrap.clientWidth / VIEW_ZOOM / 2;
        cam.y = player.y - stageWrap.clientHeight / VIEW_ZOOM / 2;
        showToast(bi('Wróciłeś na główną wyspę.', 'You are back on the main island.'), 2400);
      });
      document.getElementById('btn-reset').addEventListener('click', () => {
        const keepAcc = state.accountName || 'alt3n';
        const keepLang = state.lang;
        localStorage.removeItem(SAVE_KEY);
        state = { ...defaultState(), nick: keepAcc, accountName: keepAcc, lang: keepLang };
        try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
        syncCurrentAccountStorage();
        player.x = 9.2 * TILE;
        player.y = 16.5 * TILE;
        clickTimestamps.length = 0;
        antiCheatBlockedUntil = 0;
        particles = [];
        floatingTexts = [];
        cancelFishing();
        closeModal();
        applyViewTransform();
        renderHud();
        sendPlayerStateNow();
        showToast(t('resetDone'));
      });
      document.getElementById('btn-close-modal').addEventListener('click', closeModal);
      modalEl.addEventListener('click', (e) => { if (e.target === modalEl) closeModal(); });

      document.getElementById('mm-lang-btn')?.addEventListener('click', () => {
        state.lang = state.lang === 'pl' ? 'en' : 'pl';
        saveState();
        renderHud();
        renderMainMenu();
      });
      document.getElementById('mm-enter-game')?.addEventListener('click', async () => {
        const btn = document.getElementById('mm-enter-game');
        if (btn.disabled) return;
        const accName = document.getElementById('mm-acc-name')?.value || state.accountName;
        const accPin = document.getElementById('mm-acc-pin')?.value || '';
        const usedPin = accPin.trim() || loadAccounts()[String(accName).trim().slice(0, 16)]?.pin || '';
        if (usedPin.length < 4) {
          toastEl.style.zIndex = '60'; // nad menu startowym
          showToast(bi('Do gry online wpisz PIN (min. 4 znaki).', 'Enter a PIN (min. 4 characters) to play online.'), 3600);
          return;
        }
        if (serverStatus.state !== 'online') {
          // budzimy serwer (darmowy hosting usypia) i czekamy, aż odpowie
          btn.disabled = true;
          const ok = await pingServer();
          btn.disabled = false;
          if (!ok) return;
        }
        applyAccountFromMenu(accName, accPin);
        connectMultiplayer(SERVER_WS_URL); // menu zamknie się dopiero po połączeniu
      });

      // ===== Tryb mobilny: wykrywanie, joystick i przyciski dotykowe =====
      function applyUiMode() {
        const b = document.body;
        const compact = touchMode || window.innerWidth <= 700 || window.innerHeight <= 500;
        b.classList.toggle('touch', touchMode);
        b.classList.toggle('compact', compact);
        b.classList.toggle('portrait', window.innerHeight > window.innerWidth);
        if (!compact) b.classList.remove('chat-open');
      }

      function setTouchMode(on) {
        if (touchMode === on) return;
        touchMode = on;
        applyUiMode();
        resizeCanvas();
        renderHud();
      }

      window.addEventListener('touchstart', () => { if (touchPref !== 'off') setTouchMode(true); }, { passive: true, once: true });
      document.getElementById('btn-fps')?.addEventListener('click', () => {
        showFps = !showFps;
        fpsStat.frames = 0; fpsStat.since = 0; fpsStat.last = 0; fpsStat.worst = 0;
        try { localStorage.setItem('cc_fps', showFps ? '1' : '0'); } catch {}
        renderHud();
      });
      document.getElementById('btn-touch')?.addEventListener('click', () => {
        touchPref = touchPref === 'on' ? 'off' : (touchPref === 'off' ? null : 'on');
        try { if (touchPref) localStorage.setItem('cc_touch', touchPref); else localStorage.removeItem('cc_touch'); } catch {}
        const auto = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
        touchMode = touchPref === 'on' ? true : touchPref === 'off' ? false : auto;
        applyUiMode();
        resizeCanvas();
        renderHud();
      });
      window.addEventListener('resize', applyUiMode);
      window.addEventListener('orientationchange', () => {
        setTimeout(() => { applyUiMode(); resizeCanvas(); }, 250);
      });
      document.addEventListener('gesturestart', (e) => e.preventDefault());
      document.addEventListener('contextmenu', (e) => {
        if (touchMode || e.target === canvas) e.preventDefault();
      });
      if (!stageWrap.requestFullscreen) document.getElementById('btn-full')?.classList.add('hidden');

      document.getElementById('btn-players')?.addEventListener('click', () => {
        renderScoreboard();
        document.getElementById('tab-scoreboard')?.classList.remove('hidden');
        gearOpen = false;
        gearMenu.classList.add('hidden');
      });
      document.getElementById('btn-music')?.addEventListener('click', () => {
        document.getElementById('bgm-toggle-btn')?.click();
        renderHud();
      });
      document.getElementById('tab-scoreboard')?.addEventListener('click', () => {
        document.getElementById('tab-scoreboard')?.classList.add('hidden');
      });

      const joyBase = document.getElementById('joy-base');
      const joyKnob = document.getElementById('joy-knob');
      let joyPointer = null;
      function joyUpdate(e) {
        const r = joyBase.getBoundingClientRect();
        const max = r.width * 0.42;
        let dx = e.clientX - (r.left + r.width / 2);
        let dy = e.clientY - (r.top + r.height / 2);
        const dist = Math.hypot(dx, dy);
        if (dist > max) { dx = (dx / dist) * max; dy = (dy / dist) * max; }
        joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        if (Math.hypot(dx, dy) / max < 0.22) { joy.x = 0; joy.y = 0; } else { joy.x = dx / max; joy.y = dy / max; }
      }
      function joyRelease() {
        joyPointer = null;
        joy.x = 0;
        joy.y = 0;
        joyKnob.style.transform = 'translate(0, 0)';
      }
      joyBase?.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        joyPointer = e.pointerId;
        try { joyBase.setPointerCapture(e.pointerId); } catch {}
        joyUpdate(e);
      });
      joyBase?.addEventListener('pointermove', (e) => { if (e.pointerId === joyPointer) joyUpdate(e); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => {
        joyBase?.addEventListener(ev, (e) => { if (e.pointerId === joyPointer) joyRelease(); });
      });
      window.addEventListener('blur', joyRelease);

      function touchBtn(id, fn) {
        document.getElementById(id)?.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          lastTouchAt = Date.now();
          if (!modalEl.classList.contains('hidden')) return;
          if (mainMenuEl && !mainMenuEl.classList.contains('hidden')) return;
          fn();
        });
      }
      touchBtn('touch-cast', () => {
        if (fishing.phase !== 'idle') handleFishingAction();
        else startCastAt(player.x + Math.cos(player.facingAngle) * 75, player.y + Math.sin(player.facingAngle) * 75);
      });
      touchBtn('touch-interact', () => handleInteract());
      touchBtn('touch-inv', openInventoryModal);
