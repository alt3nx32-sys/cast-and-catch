      const player = {
        x: Number.isFinite(Number(state.pos?.x)) ? state.pos.x : 9.2 * TILE,
        y: Number.isFinite(Number(state.pos?.y)) ? state.pos.y : 16.5 * TILE,
        radius: 9,
        facingAngle: 0
      };
      const fishing = {
        phase: 'idle',
        bobberX: 0,
        bobberY: 0,
        zone: 'sea',
        waitTimer: 0,
        biteTimer: 0,
        markerPos: 0.5,
        markerDir: 1,
        sweetLeft: 0.36,
        sweetWidth: 0.28,
        reelProgress: 0,
        pendingCatch: null,
        castAnim: 0
      };

      const clickTimestamps = [];
      let antiCheatBlockedUntil = 0;
      let lastGateToastAt = 0;

      let particles = [];

      let ambientParticles = [];
      let bobberRipples = [];
      let walkPhase = 0;

      function spawnEventAmbientParticles(dt, nowSec) {
        const ev = state.activeEvent || 'clear';
        if (ev === 'clear') return;
        const viewW = stageWrap.clientWidth / VIEW_ZOOM;
        const viewH = stageWrap.clientHeight / VIEW_ZOOM;
        const count = ev === 'storm' ? 4 : 2;
        for (let i = 0; i < count; i++) {
          if (ambientParticles.length > 140) break;
          const x = cam.x + Math.random() * viewW;
          const y = cam.y + Math.random() * viewH;
          if (ev === 'shiny') {
            ambientParticles.push({ kind: 'star', x, y, vx: (Math.random() - 0.5) * 12, vy: 10 + Math.random() * 18, r: 3 + Math.random() * 4, color: ['#ffffff', '#fde68a', '#a5f3fc', '#f9a8d4'][Math.floor(Math.random() * 4)], life: 1.6, maxLife: 1.6 });
          } else if (ev === 'wrath') {
            ambientParticles.push({ kind: 'spark', x, y, vx: (Math.random() - 0.5) * 34, vy: -40 - Math.random() * 30, r: 1.4 + Math.random() * 1.8, color: Math.random() < 0.7 ? '#4ade80' : '#064e3b', life: 1.5, maxLife: 1.5 });
          } else if (ev === 'starfall') {
            ambientParticles.push({ kind: 'meteor', x, y, vx: -155 - Math.random() * 70, vy: 125 + Math.random() * 55, r: 1.8, color: '#a5b4fc', life: 0.65, maxLife: 0.65 });
          } else if (ev === 'aurora') {
            ambientParticles.push({ kind: 'aurora', x, y, vx: 12 + Math.random() * 14, vy: -8 - Math.random() * 6, r: 3.2, color: Math.random() < 0.5 ? '#22d3ee' : '#34d399', life: 1.4, maxLife: 1.4 });
          } else if (ev === 'eclipse') {
            ambientParticles.push({ kind: 'spark', x, y, vx: (Math.random() - 0.5) * 18, vy: -22 - Math.random() * 14, r: 1.6, color: '#c084fc', life: 1.1, maxLife: 1.1 });
          } else if (ev === 'storm') {
            ambientParticles.push({ kind: 'rain', x, y, vx: -95, vy: 280, r: 1.2, color: '#7dd3fc', life: 0.45, maxLife: 0.45 });
          } else if (ev === 'blood_moon') {
            ambientParticles.push({ kind: 'ember', x, y, vx: (Math.random() - 0.5) * 26, vy: -34 - Math.random() * 20, r: 1.9, color: '#fb7185', life: 0.95, maxLife: 0.95 });
          }
        }
        ambientParticles = ambientParticles.filter((p) => {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          return p.life > 0;
        });
      }

      function updateBobberRipples(dt) {
        if (fishing.phase !== 'idle' && Math.random() < dt * 3.2) {
          bobberRipples.push({
            x: fishing.bobberX,
            y: fishing.bobberY,
            r: 4.5,
            maxR: fishing.phase === 'bite' ? 20 : 14,
            color: fishing.phase === 'bite' ? 'rgba(239, 68, 68, 0.7)' : 'rgba(186, 230, 253, 0.55)',
            life: 0.85,
            maxLife: 0.85
          });
        }
        bobberRipples = bobberRipples.filter((rp) => {
          rp.r += (rp.maxR - rp.r) * Math.min(1, dt * 4.5);
          rp.life -= dt;
          return rp.life > 0;
        });
      }

      let floatingTexts = [];
      let chatMessages = [];
      const remotePlayers = new Map();
      let selfNetId = null;
      let wsSocket = null;
      let wsStatus = 'offline';
      let netSyncAcc = 0;

      let gearOpen = false;
      const cam = { x: 0, y: 0 };
      const keys = new Set();
      const joy = { x: 0, y: 0 };
      let showFps = false;
      try { showFps = localStorage.getItem('cc_fps') === '1'; } catch {}
      const fpsStat = { frames: 0, since: 0, fps: 0, worst: 0, last: 0 };
      let touchPref = null; // 'on' | 'off' | null (auto) – zapamiętane w localStorage
      try {
        const q = new URLSearchParams(location.search).get('touch');
        if (q === '1' || q === '0') localStorage.setItem('cc_touch', q === '1' ? 'on' : 'off');
        touchPref = localStorage.getItem('cc_touch');
      } catch {}
      let touchMode = touchPref === 'on' ? true : touchPref === 'off' ? false : !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      let pointerWorld = { x: player.x + 80, y: player.y };

      const canvas = document.getElementById('game-canvas');
      let ctx = canvas.getContext('2d'); // let: podgląd skina chwilowo podmienia kontekst
      const stageWrap = document.getElementById('stage-wrap');
      const modalEl = document.getElementById('npc-modal');
      const modalRole = document.getElementById('npc-modal-role');
      const modalTitle = document.getElementById('npc-modal-title');
      const modalBody = document.getElementById('npc-modal-body');
      const gearMenu = document.getElementById('gear-menu');
      const minigameEl = document.getElementById('reel-minigame');
      const toastEl = document.getElementById('toast');
      const chatMessagesEl = document.getElementById('chat-messages');
      const chatInputEl = document.getElementById('chat-input');
      const chatBodyEl = document.getElementById('chat-body');
      const mainMenuEl = document.getElementById('main-menu-overlay');

      let toastTimer = null;
      function showToast(msg, ms = 2400) {
        toastEl.textContent = msg;
        toastEl.classList.remove('hidden');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.add('hidden'), ms);
      }

      function spawnParticles(x, y, color, count = 12, speed = 46) {
        for (let i = 0; i < count; i++) {
          const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
          const spd = speed * (0.45 + Math.random() * 0.75);
          particles.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r: 1.8 + Math.random() * 2.2,
            color,
            life: 0.45 + Math.random() * 0.35,
            maxLife: 0.8
          });
        }
      }

      let audioCtx = null;
      function playTone(freq, duration = 0.11, type = 'sine', gainVal = 0.06) {
        if (!state.soundOn) return;
        try {
          if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          if (audioCtx.state === 'suspended') { audioCtx.resume().catch(() => {}); }
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
          gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start();
          osc.stop(audioCtx.currentTime + duration);
        } catch {}
      }

