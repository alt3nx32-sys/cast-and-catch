      function applyAccountFromMenu(accName, accPin) {
        const cleanName = String(accName || '').trim().slice(0, 16);
        const cleanPin = String(accPin || '').trim().slice(0, 8);
        if (!cleanName) return;
        const allAcc = loadAccounts();
        if (allAcc[cleanName]) {
          if (cleanPin) { // zapamiętaj nowo wpisany PIN (używany przy każdym łączeniu)
            allAcc[cleanName].pin = cleanPin;
            saveAccounts(allAcc);
          }
          state = sanitizeGameState({ ...allAcc[cleanName].data, accountName: cleanName, nick: cleanName, lang: state.lang });
          try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
        } else {
          state.accountName = cleanName;
          state.nick = cleanName;
          allAcc[cleanName] = { pin: cleanPin, data: sanitizeGameState(state), updatedAt: Date.now() };
          saveAccounts(allAcc);
          try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
        }
        if (wsStatus === 'online') {
          sendNetPayload({ type: 'account_auth', version: GAME_VERSION, accountName: cleanName, pin: cleanPin, profile: sanitizeGameState(state) });
          sendPlayerStateNow();
        }
      }

      // ---- Status serwera online (sprawdzany przez /health; darmowy hosting usypia serwer, więc bywa „budzenie”) ----
      let serverStatus = { state: 'checking', players: null }; // checking | waking | online | down
      let serverPingPromise = null;
      let serverRetryTimer = null;

      function setServerStatus(st, players = null) {
        serverStatus = { state: st, players };
        renderServerStatus();
      }

      function renderServerStatus() {
        const box = document.getElementById('mm-server-status');
        if (!box) return;
        const st = serverStatus.state;
        box.dataset.state = st;
        const text = st === 'online'
          ? (serverStatus.players === null ? t('menuStatusOnline') : t('menuStatusOnlinePlayers', { n: serverStatus.players }))
          : st === 'waking' ? t('menuStatusWaking')
          : st === 'down' ? t('menuStatusDown')
          : t('menuStatusChecking');
        document.getElementById('mm-status-text').textContent = text;
        if (st === 'down' && !serverRetryTimer) {
          serverRetryTimer = setTimeout(() => {
            serverRetryTimer = null;
            if (mainMenuEl && !mainMenuEl.classList.contains('hidden') && serverStatus.state === 'down') pingServer();
          }, 8000);
        }
      }

      function pingServer() {
        if (serverPingPromise) return serverPingPromise;
        setServerStatus('checking');
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        const wakeTimer = setTimeout(() => { if (serverStatus.state === 'checking') setServerStatus('waking'); }, 3000);
        const killTimer = setTimeout(() => { if (ctrl) ctrl.abort(); }, 75000);
        serverPingPromise = (async () => {
          try {
            let players = null;
            try {
              const r = await fetch(SERVER_HEALTH_URL, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
              const j = await r.json();
              players = Number.isFinite(j.players) ? j.players : null;
            } catch (e) {
              if (ctrl && ctrl.signal.aborted) throw e;
              // serwer bez nagłówków CORS: wystarczy, że w ogóle odpowiada
              await fetch(SERVER_HEALTH_URL, { mode: 'no-cors', cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
            }
            setServerStatus('online', players);
            return true;
          } catch {
            setServerStatus('down');
            return false;
          } finally {
            clearTimeout(wakeTimer);
            clearTimeout(killTimer);
            serverPingPromise = null;
          }
        })();
        return serverPingPromise;
      }

      function renderMainMenu() {
        if (!mainMenuEl) return;
        document.getElementById('mm-badge').textContent = t('menuBadge');
        document.getElementById('mm-subtitle').textContent = t('menuSubtitle');
        document.getElementById('mm-lang-btn').textContent = t('langBtn');
        document.getElementById('mm-account-title').textContent = t('menuAccountSection');
        document.getElementById('mm-acc-name-label').textContent = t('accountNameLabel');
        document.getElementById('mm-acc-pin-label').textContent = t('accountPinLabel');
        document.getElementById('mm-enter-game').textContent = t('menuPlayOnline');
        document.getElementById('mm-tagline').textContent = t('menuTagline');
        const tips = t('menuTips');
        const tipEl = document.getElementById('mm-tip');
        if (tipEl && Array.isArray(tips) && tips.length && !tipEl.dataset.set) {
          tipEl.textContent = '💡 ' + tips[Math.floor(Math.random() * tips.length)];
          tipEl.dataset.set = '1';
        }

        renderServerStatus();
        const nameInput = document.getElementById('mm-acc-name');
        if (nameInput && document.activeElement !== nameInput) {
          nameInput.value = state.accountName || state.nick;
        }
        const allAcc = loadAccounts();
        const pinInput = document.getElementById('mm-acc-pin');
        if (pinInput && document.activeElement !== pinInput) {
          pinInput.value = allAcc[state.accountName]?.pin || '';
        }

        // karta „Witaj z powrotem” – ostatnio używane konto
        const contBox = document.getElementById('mm-continue');
        const recent = Object.entries(allAcc).filter(([, v]) => v && v.data).sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))[0];
        if (contBox) {
          if (recent) {
            const d = recent[1].data;
            document.getElementById('mm-continue-label').textContent = t('menuWelcomeBack');
            document.getElementById('mm-continue-name').textContent = recent[0];
            document.getElementById('mm-continue-stats').textContent = `LV.${Number(d.level) || 1} · $${Math.floor(Number(d.cash) || 0)}`;
            contBox.classList.remove('hidden');
          } else {
            contBox.classList.add('hidden');
          }
        }
        const savedBox = document.getElementById('mm-saved-accounts');
        const names = Object.keys(allAcc);
        if (savedBox) {
          savedBox.innerHTML = '';
          names.forEach((n) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn-pill px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 mono text-[11px] text-sky-200';
            btn.textContent = allAcc[n]?.data ? `${n} · LV.${Number(allAcc[n].data.level) || 1}` : n;
            btn.addEventListener('click', () => {
              document.getElementById('mm-acc-name').value = n;
              document.getElementById('mm-acc-pin').value = allAcc[n]?.pin || '';
              applyAccountFromMenu(n, allAcc[n]?.pin || '');
              renderHud();
              renderMainMenu();
            });
            savedBox.appendChild(btn);
          });
        }
      }

      function openMainMenu() {
        gearOpen = false;
        gearMenu.classList.add('hidden');
        closeModal();
        const tipEl = document.getElementById('mm-tip');
        if (tipEl) delete tipEl.dataset.set;
        renderMainMenu();
        mainMenuEl?.classList.remove('hidden');
        pingServer();
      }

      function closeMainMenu() {
        mainMenuEl?.classList.add('hidden');
        renderHud();
      }

      function applyViewTransform() {
        canvas.style.transform = state.tilt25d ? 'perspective(1100px) rotateX(9deg) scale(1.03)' : 'none';
      }

      function resizeCanvas() {
        // na telefonach niższy limit: ok. 44% mniej pikseli przy ekranach 2x i gęstszych
        const maxDpr = window.matchMedia('(pointer: coarse)').matches ? 1.5 : 2;
        const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
        const w = Math.max(320, Math.floor(stageWrap.clientWidth));
        const h = Math.max(240, Math.floor(stageWrap.clientHeight));
        // Dynamiczny zoom: na małych ekranach widać więcej mapy
        const shortSide = Math.min(stageWrap.clientWidth, stageWrap.clientHeight);
        const longSide = Math.max(stageWrap.clientWidth, stageWrap.clientHeight);
        VIEW_ZOOM = Math.max(1.35, Math.min(2.55, Math.min(shortSide / (TILE * 9), longSide / (TILE * 14))));
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }


