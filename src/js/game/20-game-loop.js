      let lastSec = performance.now() / 1000;
      let hudAcc = 0;
      let autoEventTimer = 0;

      function tick(nowMs) {
        const nowSec = nowMs / 1000;
        const dt = Math.min(0.05, Math.max(0.001, nowSec - lastSec));
        lastSec = nowSec;
        if (showFps) {
          const frameMs = fpsStat.last ? nowMs - fpsStat.last : 0;
          fpsStat.last = nowMs;
          if (frameMs > fpsStat.worst) fpsStat.worst = frameMs;
          fpsStat.frames++;
          if (!fpsStat.since) fpsStat.since = nowMs;
          if (nowMs - fpsStat.since >= 500) {
            fpsStat.fps = Math.round((fpsStat.frames * 1000) / (nowMs - fpsStat.since));
            const el = document.getElementById('fps-counter');
            if (el) {
              el.textContent = `${fpsStat.fps} FPS · ${Math.round(fpsStat.worst)} ms`;
              el.style.color = fpsStat.fps >= 50 ? '#6ee7b7' : fpsStat.fps >= 30 ? '#fcd34d' : '#fca5a5';
            }
            fpsStat.frames = 0;
            fpsStat.since = nowMs;
            fpsStat.worst = 0;
          }
        }
        if (!sharedWorldTime || wsStatus !== 'online') {
          const prevDt = state.dayTime;
          state.dayTime = (state.dayTime + dt / DAY_CYCLE_SECONDS) % 1;
          if (prevDt > 0.85 && state.dayTime < 0.2 && state.activeEvent === 'clear' && Math.random() < 0.72) {
            const pool = Object.keys(WEATHER_EVENTS).filter((k) => k !== 'clear' && !WEATHER_EVENTS[k].totemOnly);
            const picked = pool[Math.floor(Math.random() * pool.length)];
            state.activeEvent = picked;
            autoEventTimer = 75;
            const evObj = WEATHER_EVENTS[picked];
            showToast(`⚡ Po nocy pojawił się event: ${state.lang === 'en' ? evObj.nameEn : evObj.name} (${evObj.mult}x)`, 3600);
            playTone(920, 0.18, 'triangle', 0.08);
          }
          if (autoEventTimer > 0 && state.activeEvent !== 'clear') {
            autoEventTimer -= dt;
            if (autoEventTimer <= 0) {
              state.activeEvent = 'clear';
              showToast('Event pogodowy wygasł.', 2000);
            }
          }
        }

        spawnEventAmbientParticles(dt, nowSec);
        updateBobberRipples(dt);

        if (fishing.castAnim > 0) {
          fishing.castAnim = Math.max(0, fishing.castAnim - dt * 4.5);
        }

        const menuOpen = mainMenuEl && !mainMenuEl.classList.contains('hidden');
        if (!menuOpen && modalEl.classList.contains('hidden') && fishing.phase !== 'reeling') {
          let ix = 0;
          let iy = 0;
          if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
          if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
          if (keys.has('KeyW') || keys.has('ArrowUp')) iy -= 1;
          if (keys.has('KeyS') || keys.has('ArrowDown')) iy += 1;
          if (joy.x || joy.y) { ix += joy.x; iy += joy.y; }
          if (ix || iy) {
            const len = Math.hypot(ix, iy);
            ix /= len;
            iy /= len;
            if (isAboard()) {
              updateBoatMovement(ix, iy, dt);
            } else {
              const spd = getMoveSpeed();
              const nx = player.x + ix * spd * dt;
              const ny = player.y + iy * spd * dt;
              if (!isBlockedAt(nx, player.y)) player.x = nx;
              if (!isBlockedAt(player.x, ny)) player.y = ny;
              player.facingAngle = Math.atan2(iy, ix);
              if (Math.random() < dt * 12) particles.push({ x: player.x - ix * 6 + (Math.random() - 0.5) * 6, y: player.y + 15, vx: -ix * 14, vy: -8 - Math.random() * 8, life: 0.4, maxLife: 0.4, r: 1.8, color: 'rgba(226, 209, 170, 0.8)' });
            }
          }
        }
        if (state.boat) guardBoatPosition();
        updatePortals();
        // Stary zapis mógł zostawić postać tam, gdzie teraz jest woda: wracamy na pomost
        if (!isAboard() && getWaterAt(player.x, player.y) && !isOnPier(player.x, player.y, SEA_PIER) && !isOnPier(player.x, player.y, SWAMP_PIER) && !isOnPier(player.x, player.y, CANYON_PIER)) {
          player.x = PIER_ARRIVE.x;
          player.y = PIER_ARRIVE.y;
        }
        if (isAboard()) { state.boat.x = player.x; state.boat.y = player.y; }

        if (fishing.phase === 'waiting') {
          fishing.waitTimer -= dt;
          if (fishing.waitTimer <= 0) {
            fishing.phase = 'bite';
            fishing.biteTimer = 1.65;
            fishing.pendingCatch = rollCatchItem(fishing.zone);
            fishing.sweetWidth = Math.min(0.45, getRod().sweetWidth + getLevelSweetBonus() + getEnchantLevel('steady') * 0.02);
            fishing.sweetLeft = 0.22 + Math.random() * (0.56 - fishing.sweetWidth);
            fishing.markerPos = 0.05;
            fishing.markerDir = 1;
            spawnParticles(fishing.bobberX, fishing.bobberY, '#ef4444', 10, 38);
            playTone(760, 0.12, 'sine', 0.08);
            sendPlayerStateNow();
          }
        } else if (fishing.phase === 'bite' || fishing.phase === 'reeling') {
          fishing.markerPos += fishing.markerDir * dt * (fishing.phase === 'bite' ? 1.4 : 1.7);
          if (fishing.markerPos >= 0.96) {
            fishing.markerPos = 0.96;
            fishing.markerDir = -1;
          }
          if (fishing.markerPos <= 0.04) {
            fishing.markerPos = 0.04;
            fishing.markerDir = 1;
          }
          if (fishing.phase === 'bite') {
            fishing.biteTimer -= dt;
            if (fishing.biteTimer <= 0) cancelFishing(t('biteMissed'));
          } else {
            fishing.reelProgress = Math.max(0, fishing.reelProgress - dt * 0.2);
            if (fishing.reelProgress <= 0) cancelFishing(t('lineSlack'));
          }
          minigameEl.classList.remove('hidden');
          document.getElementById('sweet-spot').style.left = `${(fishing.sweetLeft * 100).toFixed(1)}%`;
          document.getElementById('sweet-spot').style.width = `${(fishing.sweetWidth * 100).toFixed(1)}%`;
          document.getElementById('reel-marker').style.left = `${(fishing.markerPos * 100).toFixed(1)}%`;
          document.getElementById('minigame-label').textContent = fishing.phase === 'bite'
            ? t('biteLabel')
            : t('reelingLabel', { pct: Math.round(fishing.reelProgress * 100) });
        } else {
          minigameEl.classList.add('hidden');
        }

        particles = particles.filter((pt) => {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vx *= 0.92;
          pt.vy *= 0.92;
          pt.life -= dt;
          return pt.life > 0;
        });

        floatingTexts = floatingTexts.filter((ft) => {
          ft.y -= 24 * dt;
          ft.life -= dt;
          return ft.life > 0;
        });

        if (wsStatus === 'online') {
          netSyncAcc += dt;
          if (netSyncAcc >= 0.08) {
            netSyncAcc = 0;
            sendPlayerStateNow();
          }
        }

        const viewW = stageWrap.clientWidth / VIEW_ZOOM;
        const viewH = stageWrap.clientHeight / VIEW_ZOOM;
        const destX = state.keepPlayerCenter
          ? player.x - viewW * 0.5
          : Math.max(-W_PAD, Math.min(COLS * TILE + OCEAN_PAD - viewW, player.x - viewW * 0.5));
        const destY = state.keepPlayerCenter
          ? player.y - viewH * 0.5
          : Math.max(-NS_PAD, Math.min(ROWS * TILE + NS_PAD - viewH, player.y - viewH * 0.5));
        cam.x += (destX - cam.x) * Math.min(1, dt * 16);
        cam.y += (destY - cam.y) * Math.min(1, dt * 16);

        hudAcc += dt;
        if (hudAcc >= 0.15) {
          hudAcc = 0;
          renderHud();
        }
        if (!window.__ccSaveTimer) {
          window.__ccSaveTimer = setInterval(() => {
            try { saveState(); } catch {}
          }, 5000);
          window.addEventListener('beforeunload', () => { try { saveState(); } catch {} });
          window.addEventListener('pagehide', () => { try { saveState(); } catch {} });
        }
        drawWorld(nowSec);
        drawMinimap(nowSec);
        updateTalk();
        requestAnimationFrame(tick);
      }

