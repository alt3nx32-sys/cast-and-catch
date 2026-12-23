      // ---- Zlecenia NPC: postęp, nagrody i okno rozmowy ----
      function bi(pl, en) { return state.lang === 'en' ? (en || pl) : pl; }
      function nqTitle(q) { return bi(q.title, q.titleEn); }
      function nqDesc(q) { return bi(q.desc, q.descEn); }

      function npcQuestMatches(q, ev) {
        const m = q.match || {};
        if (m.zone && !m.zone.includes(ev.zone)) return false;
        if (m.item && m.item !== ev.item.id) return false;
        if (m.mutated && ev.mutId === 'none') return false;
        if (m.value && ev.item.value < m.value) return false;
        return true;
      }

      function npcQuestRewardText(q) {
        const parts = [`$${q.rewardCash}`, `${q.rewardXp} XP`];
        if (q.rewardEssence) parts.push(bi(`${q.rewardEssence} esencji`, `${q.rewardEssence} essence`));
        for (const [bid, n] of Object.entries(q.rewardBaits || {})) {
          const b = BAITS[bid];
          if (b) parts.push(`${n}× ${bi(b.name, b.nameEn)}`);
        }
        return parts.join(' · ');
      }

      function completeNpcQuest(q) {
        state.npcQuests[q.id] = { st: 2, pr: q.target };
        state.cash += q.rewardCash;
        state.totalEarned += q.rewardCash;
        if (q.rewardEssence) state.essence = (Number(state.essence) || 0) + q.rewardEssence;
        for (const [bid, n] of Object.entries(q.rewardBaits || {})) {
          if (!BAITS[bid]) continue;
          state.baits[bid] = (state.baits[bid] || 0) + n;
          if (!state.activeBait || (state.baits[state.activeBait] || 0) <= 0) state.activeBait = bid;
        }
        showToast(bi(`Zlecenie wykonane: ${nqTitle(q)}! +$${q.rewardCash} · +${q.rewardXp} XP`, `Task complete: ${nqTitle(q)}! +$${q.rewardCash} · +${q.rewardXp} XP`), 3800);
        playTone(660, 0.16, 'triangle', 0.08);
        grantXp(q.rewardXp, false);
      }

      // Wołane po każdym złowieniu (zob. completeCatch).
      function addNpcQuestProgress(ev) {
        if (!state.npcQuests) state.npcQuests = {};
        let changed = false;
        for (const q of NPC_QUESTS) {
          const st = state.npcQuests[q.id];
          if (!st || st.st !== 1 || !npcQuestMatches(q, ev)) continue;
          st.pr = Math.min(q.target, (Number(st.pr) || 0) + 1);
          changed = true;
          if (st.pr >= q.target) completeNpcQuest(q);
        }
        if (changed) saveState();
      }

      function activeNpcQuests() {
        return NPC_QUESTS.filter((q) => state.npcQuests?.[q.id]?.st === 1);
      }

      function openNpcQuestModal(npc) {
        if (!state.npcQuests) state.npcQuests = {};
        const list = NPC_QUESTS.filter((q) => q.npc === npc.questNpc);
        modalRole.textContent = npcRole(npc);
        modalTitle.textContent = npcName(npc);
        const cards = list.map((q, i) => {
          const st = state.npcQuests[q.id];
          const prevDone = i === 0 || state.npcQuests[list[i - 1].id]?.st === 2;
          const lvlOk = state.level >= q.minLevel;
          let action;
          if (st && st.st === 2) {
            action = `<div class="mono text-[11px] text-emerald-300 mt-2">✓ ${escapeHtml(bi('Ukończone', 'Completed'))}</div>`;
          } else if (st && st.st === 1) {
            action = `<div class="mono text-[11px] text-sky-300 mt-2">${escapeHtml(bi('Postęp', 'Progress'))}: ${st.pr || 0}/${q.target}</div>`;
          } else if (!prevDone) {
            action = `<div class="mono text-[11px] text-slate-500 mt-2">🔒 ${escapeHtml(bi('Najpierw ukończ poprzednie zlecenie.', 'Finish the previous task first.'))}</div>`;
          } else if (!lvlOk) {
            action = `<div class="mono text-[11px] text-rose-300 mt-2">🔒 ${escapeHtml(bi('Wymagany poziom', 'Required level'))} LV.${q.minLevel}</div>`;
          } else {
            action = `<button data-nq-accept="${q.id}" type="button" class="btn-pill w-full mt-2 px-3 py-2 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 mono text-[11px] font-semibold">${escapeHtml(bi('Przyjmij zlecenie', 'Accept task'))}</button>`;
          }
          const dim = (!st && (!prevDone || !lvlOk)) ? ' opacity-60' : '';
          return `<div class="rounded-xl bg-slate-800/75 border border-slate-700/75 p-3.5${dim}">
            <div class="mono text-[10px] text-amber-300">${escapeHtml(bi('ZLECENIE', 'TASK'))} ${i + 1}/${list.length} · LV.${q.minLevel}</div>
            <div class="font-bold text-white">${escapeHtml(nqTitle(q))}</div>
            <div class="text-slate-300 mt-0.5">${escapeHtml(nqDesc(q))}</div>
            <div class="mono text-[11px] text-emerald-300 mt-1">${escapeHtml(bi('Nagroda', 'Reward'))}: ${escapeHtml(npcQuestRewardText(q))}</div>
            ${action}
          </div>`;
        }).join('');
        modalBody.innerHTML = `<p class="text-slate-300 leading-relaxed mb-3">${escapeHtml(bi(npc.intro, npc.introEn))}</p><div class="space-y-2.5">${cards}</div>`;
        modalEl.classList.remove('hidden');
        modalBody.querySelectorAll('[data-nq-accept]').forEach((btn) => btn.addEventListener('click', () => {
          const q = NPC_QUEST_BY_ID[btn.getAttribute('data-nq-accept')];
          if (!q || state.level < q.minLevel) return;
          state.npcQuests[q.id] = { st: 1, pr: 0 };
          saveState();
          showToast(bi(`Zlecenie przyjęte: ${nqTitle(q)}`, `Task accepted: ${nqTitle(q)}`), 2600);
          openNpcQuestModal(npc);
        }));
      }
