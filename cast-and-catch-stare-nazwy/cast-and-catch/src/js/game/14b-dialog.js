      // ===== Rozmowy w dymkach (styl Fisch) =====
      let talk = null;
      const talkStyle = document.createElement('style');
      talkStyle.textContent = `
        .nt-say{position:absolute;transform:translate(-50%,-100%);width:max-content;max-width:min(290px,86vw);background:#fff;color:#0f172a;border:3px solid #0f172a;border-radius:18px;padding:8px 13px;font:600 13px/1.35 Inter,sans-serif;z-index:25;white-space:pre-line;cursor:pointer}
        .nt-say b{display:block;font-size:11px;color:#0369a1}
        .nt-opts{position:absolute;left:50%;bottom:24%;transform:translateX(-50%);display:flex;flex-direction:column;gap:7px;width:min(300px,86vw);z-index:26}
        .nt-opts button{background:#0f172af2;color:#fff;border:2px solid #7dd3fc;border-radius:999px;padding:9px 14px;font:700 13px Inter,sans-serif;cursor:pointer}
        .nt-opts button:hover{background:#0369a1}`;
      document.head.appendChild(talkStyle);

      function closeTalk() {
        if (!talk) return;
        talk.sayEl.remove();
        talk.optsEl.remove();
        talk = null;
      }

      function say(npc, text, choices) {
        closeTalk();
        const sayEl = document.createElement('div');
        sayEl.className = 'nt-say';
        const name = document.createElement('b');
        name.textContent = npcName(npc);
        const body = document.createElement('span');
        sayEl.append(name, body);
        const optsEl = document.createElement('div');
        optsEl.className = 'nt-opts';
        const all = [...choices, [bi('Do zobaczenia!', 'See you!'), closeTalk]];
        all.forEach(([label, fn], i) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = `${i + 1}. ${label}`;
          btn.onclick = () => { closeTalk(); fn(); };
          optsEl.appendChild(btn);
        });
        // klik w dymek pokazuje od razu cały tekst
        sayEl.onclick = () => { if (talk) talk.start = 0; };
        stageWrap.append(sayEl, optsEl);
        talk = { npc, sayEl, optsEl, body, text, shown: -1, start: performance.now() };
        updateTalk();
      }

      function updateTalk() {
        if (!talk) return;
        const { npc } = talk;
        if (Math.hypot(player.x - npc.x, player.y - npc.y) > 90 || !modalEl.classList.contains('hidden')) return closeTalk();
        const n = Math.min(talk.text.length, Math.floor((performance.now() - talk.start) / 18));
        if (n !== talk.shown) { talk.shown = n; talk.body.textContent = talk.text.slice(0, n); }
        const half = talk.sayEl.offsetWidth / 2 + 6;
        const x = Math.max(half, Math.min(stageWrap.clientWidth - half, (npc.x - cam.x) * VIEW_ZOOM));
        const y = Math.max(talk.sayEl.offsetHeight + 6, (npc.y - cam.y - 36) * VIEW_ZOOM);
        talk.sayEl.style.left = `${x}px`;
        talk.sayEl.style.top = `${y}px`;
      }

      window.addEventListener('keydown', (e) => {
        if (!talk || document.activeElement?.tagName === 'INPUT') return;
        const i = Number((e.code.match(/^(?:Digit|Numpad)(\d)$/) || [])[1]) - 1;
        const btn = talk.optsEl.children[i];
        if (e.code !== 'Escape' && !btn) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (btn) btn.click(); else closeTalk();
      }, true);

      function startTalk(npc) {
        const panel = (label) => [label, () => openNpcModal(npc)];
        const ferries = (npc.ferries || (npc.ferry ? [npc.ferry] : [])).map((f) => {
          const locked = Boolean(f.needsIsleQuest) && (Number(state.isleQuest) || 0) < 2;
          return [t(f.labelKey) + (locked ? ' 🔒' : ''), () => (locked ? showToast(t('ferryIsletLocked'), 2400) : ferryTo(f.toX, f.toY, f.msgKey))];
        });

        if (npc.kind === 'npcquest') return talkQuests(npc, bi(npc.intro, npc.introEn));

        if (npc.kind === 'lore' && npc.loreKeys?.length) {
          const idx = (loreStoryIndex[npc.id] || 0) % npc.loreKeys.length;
          loreStoryIndex[npc.id] = idx + 1;
          const choices = [[t('loreNext'), () => startTalk(npc)]];
          if (npc.sideQuest === 'isle') {
            const st = Number(state.isleQuest) || 0;
            choices.push([t('isleQuestTag'), () => {
              const q = ISLE_QUEST;
              const en = state.lang === 'en';
              const info = `${en ? q.titleEn : q.title}\n${en ? q.descEn : q.desc}`;
              if (st === 0) {
                say(npc, info, [[t('isleQuestAccept'), () => {
                  state.isleQuest = 1;
                  state.isleQuestProgress = 0;
                  saveState();
                  showToast(t('isleQuestAccepted'), 2600);
                }]]);
              } else {
                say(npc, st === 1 ? `${info}\n${t('progressLine', { cur: state.isleQuestProgress, target: q.target, reward: q.rewardCash, xp: q.rewardXp })}` : t('isleQuestDoneLine'), []);
              }
            }]);
          }
          return say(npc, t(npc.loreKeys[idx]), choices.concat(ferries));
        }

        if (String(npc.kind).startsWith('lore')) {
          const q = QUESTS[state.questIndex];
          const text = t(npc.kind === 'lore_swamp' ? 'swampLore' : npc.kind === 'lore_canyon' ? 'canyonLore' : 'villageLore');
          const div = document.createElement('div');
          div.innerHTML = text;
          return say(npc, div.textContent + (q ? `\n\n📌 ${questTitle(q)}: ${state.questProgress}/${q.target}` : ''), []);
        }

        const lines = {
          merchant: [bi('Masz coś na haku? Płacę uczciwie!', 'Got a catch? I pay fair!'), bi('Sprzedaję ryby', 'Sell fish')],
          angler: [bi('Dobra wędka to połowa sukcesu.', 'A good rod is half the job.'), bi('Pokaż wędki', 'Show rods')],
          bait: [bi('Świeże przynęty, prosto z wiadra!', 'Fresh bait, straight from the bucket!'), bi('Pokaż przynęty', 'Show bait')],
          totem: [bi('Otchłań szepcze… Chcesz ją obudzić?', 'The abyss whispers… Care to wake it?'), bi('Pokaż totemy', 'Show totems')],
          tools: [bi('Czego ci potrzeba na szlak?', 'What do you need for the road?'), bi('Pokaż sprzęt', 'Show gear')],
          quest: [bi('Robota czeka, wędkarzu.', 'There is work to do, angler.'), bi('Zlecenia', 'Tasks')],
          mechanic: [bi('Coś podkręcić?', 'Need a tune-up?'), bi('Warsztat', 'Workshop')],
          shipwright: [bi('Morze czeka. Potrzebujesz łodzi?', 'The sea is waiting. Need a boat?'), bi('Obejrzyj łodzie', 'Browse boats')],
          enchanter: [bi('Ołtarz słucha. Czego szukasz?', 'The altar listens. What do you seek?'), bi('Zaklinaj wędkę', 'Enchant rod')]
        };
        const [hello, label] = lines[npc.kind] || [bi('Witaj!', 'Hello!'), bi('Pokaż', 'Show')];
        say(npc, hello, [panel(label)].concat(npc.kind === 'enchanter' ? ferries : []));
      }

      function talkQuests(npc, text) {
        state.npcQuests ||= {};
        const list = NPC_QUESTS.filter((q) => q.npc === npc.questNpc);
        const choices = [];
        list.forEach((q, i) => {
          const st = state.npcQuests[q.id]?.st;
          if (st === 2 || (i > 0 && state.npcQuests[list[i - 1].id]?.st !== 2)) return;
          choices.push([nqTitle(q), () => {
            const info = `${nqDesc(q)}\n${bi('Nagroda', 'Reward')}: ${npcQuestRewardText(q)}`;
            if (st === 1) return say(npc, `${info}\n${bi('Postęp', 'Progress')}: ${state.npcQuests[q.id].pr || 0}/${q.target}`, []);
            if (state.level < q.minLevel) return say(npc, `${info}\n🔒 ${bi('Wróć od poziomu', 'Come back at level')} ${q.minLevel}.`, []);
            say(npc, info, [[bi('Przyjmuję zlecenie', 'Accept task'), () => {
              state.npcQuests[q.id] = { st: 1, pr: 0 };
              saveState();
              showToast(bi(`Zlecenie przyjęte: ${nqTitle(q)}`, `Task accepted: ${nqTitle(q)}`), 2600);
            }]]);
          }]);
        });
        say(npc, text, choices);
      }
