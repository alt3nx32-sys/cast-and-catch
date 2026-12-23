      // === v4.5 ADDON: Dynamic Torches (paths, piers, docks, spawn) + Ambient BGM ===
      (function initTorchesAndBgmAddon() {
        if (window.__ccTorchesBgmAddonInstalled) return;
        window.__ccTorchesBgmAddonInstalled = true;

        const torchSparks = [];
        const torchCache = { key: '', list: [] };

        function getWorldTorchPoints() {
          const pts = [];
          const w = (typeof WORLD !== 'undefined' && WORLD) ? WORLD : {};
          const worldW = Number(w.width || w.w || 2400);
          const worldH = Number(w.height || w.h || 1800);
          const key = `${worldW}x${worldH}`;

          // Collect piers / docks / paths / POIs if present
          const candidates = [];
          if (Array.isArray(w.piers)) {
            for (const p of w.piers) {
              if (p && typeof p.x === 'number' && typeof p.y === 'number') {
                candidates.push({ x: p.x, y: p.y });
              }
            }
          }
          if (Array.isArray(w.paths)) {
            for (const path of w.paths) {
              if (Array.isArray(path)) {
                for (let i = 0; i < path.length; i += 2) {
                  const pt = path[i];
                  if (pt && typeof pt.x === 'number' && typeof pt.y === 'number') {
                    candidates.push({ x: pt.x, y: pt.y });
                  }
                }
              }
            }
          }

          if (candidates.length > 0) {
            for (const c of candidates) {
              pts.push({ x: c.x + 28, y: c.y - 12 });
              pts.push({ x: c.x - 28, y: c.y + 12 });
            }
          }

          // Fallback deterministic grid along dark shore & player vicinity if needed
          if (typeof player !== 'undefined' && player) {
            const px = player.x || 0;
            const py = player.y || 0;
            const offsets = [
              [-240, -140], [220, -150], [-210, 170], [250, 150],
              [-460, -40], [440, 20], [-60, -320], [90, 310]
            ];
            for (const [dx, dy] of offsets) {
              pts.push({ x: px + dx, y: py + dy });
            }
          }

          // Deduplicate nearby torches (~130px)
          const dedup = [];
          for (const p of pts) {
            if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
            if (!dedup.some(existing => Math.hypot(existing.x - p.x, existing.y - p.y) < 130)) {
              dedup.push({ x: p.x, y: p.y, phase: (p.x * 0.017 + p.y * 0.023) % (Math.PI * 2) });
            }
          }
          torchCache.key = key;
          torchCache.list = dedup.slice(0, 36);
          return torchCache.list;
        }

        function drawTorchesOverlay(targetCtx) {
          if (!targetCtx) return;
          const now = performance.now() * 0.001;
          const torches = getWorldTorchPoints();

          // Spawn subtle sparks
          if (torchSparks.length < 90 && torches.length > 0) {
            const src = torches[Math.floor(Math.random() * torches.length)];
            if (Math.random() < 0.35) {
              torchSparks.push({
                x: src.x + (Math.random() - 0.5) * 6,
                y: src.y - 12,
                vx: (Math.random() - 0.5) * 14,
                vy: -18 - Math.random() * 24,
                life: 0.55 + Math.random() * 0.55,
                maxLife: 1.1,
                size: 1.5 + Math.random() * 2
              });
            }
          }

          targetCtx.save();
          for (const t of torches) {
            const flicker = 0.86 + 0.14 * Math.sin(now * 9.3 + t.phase) + 0.06 * Math.cos(now * 17.1 + t.phase * 1.7);
            const radius = 115 * flicker;

            // Warm radial glow
            const grad = targetCtx.createRadialGradient(t.x, t.y - 8, 2, t.x, t.y - 8, radius);
            grad.addColorStop(0, 'rgba(255, 200, 95, 0.34)');
            grad.addColorStop(0.35, 'rgba(255, 125, 35, 0.14)');
            grad.addColorStop(1, 'rgba(255, 80, 10, 0)');
            targetCtx.fillStyle = grad;
            targetCtx.beginPath();
            targetCtx.arc(t.x, t.y - 8, radius, 0, Math.PI * 2);
            targetCtx.fill();

            // Wooden post
            targetCtx.fillStyle = '#4a2e1b';
            targetCtx.fillRect(t.x - 2.5, t.y - 2, 5, 16);

            // Flame core
            const fh = 12 * flicker;
            targetCtx.fillStyle = '#ff7b1c';
            targetCtx.beginPath();
            targetCtx.moveTo(t.x - 5.5, t.y - 2);
            targetCtx.quadraticCurveTo(t.x, t.y - 6 - fh, t.x + 5.5, t.y - 2);
            targetCtx.quadraticCurveTo(t.x, t.y + 3, t.x - 5.5, t.y - 2);
            targetCtx.fill();

            targetCtx.fillStyle = '#ffe99e';
            targetCtx.beginPath();
            targetCtx.arc(t.x, t.y - 4, 2.8 * flicker, 0, Math.PI * 2);
            targetCtx.fill();
          }

          // Sparks
          for (let i = torchSparks.length - 1; i >= 0; i--) {
            const sp = torchSparks[i];
            sp.x += sp.vx * 0.016;
            sp.y += sp.vy * 0.016;
            sp.life -= 0.016;
            if (sp.life <= 0) {
              torchSparks.splice(i, 1);
              continue;
            }
            const alpha = Math.max(0, sp.life / sp.maxLife);
            targetCtx.fillStyle = `rgba(255, 205, 110, ${alpha.toFixed(2)})`;
            targetCtx.beginPath();
            targetCtx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
            targetCtx.fill();
          }
          targetCtx.restore();
        }

        // Hook drawWorld if available
        if (typeof window.drawWorld === 'function') {
          const origDrawWorld = window.drawWorld;
          window.drawWorld = function(...args) {
            const res = origDrawWorld.apply(this, args);
            try {
              const c = document.getElementById('game-canvas');
              const cctx = c && c.getContext ? c.getContext('2d') : null;
              if (cctx) drawTorchesOverlay(cctx);
            } catch (_) {}
            return res;
          };
        } else if (typeof drawWorld === 'function') {
          const origDrawWorld = drawWorld;
          drawWorld = function(...args) {
            const res = origDrawWorld.apply(this, args);
            try {
              const c = document.getElementById('game-canvas');
              const cctx = c && c.getContext ? c.getContext('2d') : null;
              if (cctx) drawTorchesOverlay(cctx);
            } catch (_) {}
            return res;
          };
        }

        // Original location-based soundtrack. Each loop is an original composition in assets/music/.
        const musicTracks = {
          'home-island': '/assets/music/home-island.mp3',
          'open-sea': '/assets/music/open-sea.mp3',
          'whispering-swamp': '/assets/music/whispering-swamp.mp3',
          'glass-deeps': '/assets/music/glass-deeps.mp3',
          'rune-isle': '/assets/music/rune-isle.mp3',
          'dimlight-isle': '/assets/music/dimlight-isle.mp3'
        };
        const bgmState = {
          enabled: true,
          volume: 0.17,
          unlocked: false,
          currentTrack: null,
          currentAudio: null,
          nextTrack: null,
          nextAudio: null,
          fadeTimer: null,
          zoneTimer: null
        };

        try {
          bgmState.enabled = localStorage.getItem('ccBgmEnabled') !== 'false';
          const savedVolume = Number(localStorage.getItem('ccBgmVolume'));
          if (Number.isFinite(savedVolume) && savedVolume >= 0 && savedVolume <= 1) bgmState.volume = savedVolume * 0.42;
        } catch (_) {}

        function musicLanguage() {
          try { return typeof window.__ccGetLanguage === 'function' ? window.__ccGetLanguage() : 'en'; }
          catch (_) { return 'en'; }
        }

        function updateMusicButton() {
          const en = musicLanguage() === 'en';
          btn.textContent = bgmState.enabled
            ? (en ? '🎵 Music: ON' : '🎵 Muzyka: ON')
            : (en ? '🔇 Music: OFF' : '🔇 Muzyka: OFF');
          btn.setAttribute('aria-pressed', bgmState.enabled ? 'true' : 'false');
        }

        function getWantedTrack() {
          try {
            const id = typeof window.__ccGetMusicTrack === 'function' ? window.__ccGetMusicTrack() : 'home-island';
            return Object.prototype.hasOwnProperty.call(musicTracks, id) ? id : 'home-island';
          } catch (_) {
            return 'home-island';
          }
        }

        function clearCrossfade(keepLouder = true) {
          if (bgmState.fadeTimer) {
            clearInterval(bgmState.fadeTimer);
            bgmState.fadeTimer = null;
          }
          if (!bgmState.nextAudio) return;
          if (keepLouder && bgmState.nextAudio.volume > (bgmState.currentAudio ? bgmState.currentAudio.volume : 0)) {
            if (bgmState.currentAudio) {
              bgmState.currentAudio.pause();
              bgmState.currentAudio.currentTime = 0;
            }
            bgmState.currentAudio = bgmState.nextAudio;
            bgmState.currentTrack = bgmState.nextTrack;
          } else {
            bgmState.nextAudio.pause();
            bgmState.nextAudio.currentTime = 0;
          }
          bgmState.nextAudio = null;
          bgmState.nextTrack = null;
          if (bgmState.currentAudio) bgmState.currentAudio.volume = bgmState.volume;
        }

        function makeMusicAudio(trackId) {
          const audio = new Audio(musicTracks[trackId]);
          audio.preload = 'auto';
          audio.loop = true;
          audio.volume = 0;
          audio.setAttribute('playsinline', '');
          audio.addEventListener('error', () => {
            console.warn('[Cast & Catch music] Could not load soundtrack:', trackId);
          }, { once: true });
          return audio;
        }

        function crossfadeTo(trackId) {
          if (!bgmState.enabled || !bgmState.unlocked || !trackId) return;
          if (bgmState.currentTrack === trackId && bgmState.currentAudio && !bgmState.nextAudio) return;
          if (bgmState.nextTrack === trackId && bgmState.nextAudio) return;

          clearCrossfade(true);
          if (bgmState.currentTrack === trackId && bgmState.currentAudio) return;

          const incoming = makeMusicAudio(trackId);
          const outgoing = bgmState.currentAudio;
          bgmState.nextAudio = incoming;
          bgmState.nextTrack = trackId;

          const playPromise = incoming.play();
          if (playPromise && typeof playPromise.then === 'function') {
            playPromise.then(() => {
              // If a later zone request already replaced this deck, do not start a stale fade.
              if (bgmState.nextAudio !== incoming) return;
              const startedAt = Date.now();
              const durationMs = outgoing ? 1900 : 1250;
              if (bgmState.fadeTimer) clearInterval(bgmState.fadeTimer);
              bgmState.fadeTimer = setInterval(() => {
                const p = Math.min(1, (Date.now() - startedAt) / durationMs);
                incoming.volume = Math.max(0, Math.min(1, bgmState.volume * p));
                if (outgoing) outgoing.volume = Math.max(0, Math.min(1, bgmState.volume * (1 - p)));
                if (p >= 1) {
                  clearInterval(bgmState.fadeTimer);
                  bgmState.fadeTimer = null;
                  if (outgoing) {
                    outgoing.pause();
                    outgoing.currentTime = 0;
                  }
                  bgmState.currentAudio = incoming;
                  bgmState.currentTrack = trackId;
                  bgmState.nextAudio = null;
                  bgmState.nextTrack = null;
                  incoming.volume = bgmState.volume;
                }
              }, 50);
            }).catch(() => {
              if (bgmState.nextAudio === incoming) {
                bgmState.nextAudio = null;
                bgmState.nextTrack = null;
              }
              incoming.pause();
            });
          } else {
            // Older browsers may return no promise; keep playback muted-safe and retry on next interaction.
            if (outgoing) outgoing.volume = 0;
            incoming.volume = bgmState.volume;
            bgmState.currentAudio = incoming;
            bgmState.currentTrack = trackId;
            bgmState.nextAudio = null;
            bgmState.nextTrack = null;
          }
        }

        function updateLocationMusic() {
          updateMusicButton();
          if (!bgmState.enabled || !bgmState.unlocked) return;
          const wanted = getWantedTrack();
          if (wanted !== bgmState.currentTrack && wanted !== bgmState.nextTrack) crossfadeTo(wanted);
        }

        function setMusicEnabled(enabled) {
          bgmState.enabled = Boolean(enabled);
          try { localStorage.setItem('ccBgmEnabled', bgmState.enabled ? 'true' : 'false'); } catch (_) {}
          if (!bgmState.enabled) {
            clearCrossfade(false);
            if (bgmState.currentAudio) {
              bgmState.currentAudio.pause();
              bgmState.currentAudio.currentTime = 0;
            }
            bgmState.currentAudio = null;
            bgmState.currentTrack = null;
          } else if (bgmState.unlocked) {
            updateLocationMusic();
          }
          updateMusicButton();
        }

        // HUD control
        const btn = document.createElement('button');
        btn.id = 'bgm-toggle-btn';
        btn.type = 'button';
        btn.style.cssText = [
          'padding:7px 11px',
          'border-radius:8px',
          'border:1px solid rgba(255,210,120,0.35)',
          'background:rgba(15,24,30,0.88)',
          'color:#f4e6c1',
          'font:600 12px/1 system-ui,sans-serif',
          'cursor:pointer',
          'backdrop-filter:blur(4px)'
        ].join(';');
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          setMusicEnabled(!bgmState.enabled);
          if (bgmState.enabled && !bgmState.unlocked) unlockMusic();
        });

        const controls = document.createElement('div');
        controls.id = 'bgm-controls';
        controls.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:9999;display:flex;flex-direction:column;align-items:flex-end;gap:7px;';
        const volume = document.createElement('input');
        volume.id = 'bgm-volume-slider';
        volume.type = 'range';
        volume.min = '0';
        volume.max = '100';
        volume.step = '1';
        volume.value = String(Math.round((bgmState.volume / 0.42) * 100));
        volume.setAttribute('aria-label', musicLanguage() === 'en' ? 'Music volume' : 'Głośność muzyki');
        volume.title = musicLanguage() === 'en' ? 'Music volume' : 'Głośność muzyki';
        volume.style.cssText = 'width:126px;height:14px;accent-color:#fbbf24;cursor:pointer;filter:drop-shadow(0 1px 3px rgba(0,0,0,.7));';
        volume.addEventListener('input', () => {
          bgmState.volume = (Number(volume.value) / 100) * 0.42;
          try { localStorage.setItem('ccBgmVolume', String(Number(volume.value) / 100)); } catch (_) {}
          if (!bgmState.fadeTimer) {
            if (bgmState.currentAudio) bgmState.currentAudio.volume = bgmState.volume;
          }
        });
        controls.appendChild(volume);
        controls.appendChild(btn);
        document.body.appendChild(controls);
        updateMusicButton();

        function unlockMusic() {
          if (bgmState.unlocked) {
            updateLocationMusic();
            return;
          }
          bgmState.unlocked = true;
          updateLocationMusic();
          if (!bgmState.zoneTimer) bgmState.zoneTimer = setInterval(updateLocationMusic, 650);
          window.removeEventListener('pointerdown', unlockOnce);
          window.removeEventListener('keydown', unlockOnce);
          window.removeEventListener('touchstart', unlockOnce);
        }
        function unlockOnce() { unlockMusic(); }
        window.addEventListener('pointerdown', unlockOnce, { once: true });
        window.addEventListener('keydown', unlockOnce, { once: true });
        window.addEventListener('touchstart', unlockOnce, { once: true, passive: true });

        // If a saved preference has music disabled, the button reflects it without trying to autoplay.
        updateMusicButton();

      })();
