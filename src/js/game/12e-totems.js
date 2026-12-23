      // ---- Totemy: zakup u Totemiarza, użycie u niego lub z ekwipunku ----
      let serverHasTotems = false; // ustawiane z wiadomości „welcome” nowego server.js
      function totemsBlocked() {
        if (wsStatus === 'online' && serverHasTotems) return false;
        showToast(bi('Serwer nie obsługuje totemów: wgraj nowy server.js i zrestartuj serwer.', 'The server does not support totems: deploy the new server.js and restart it.'), 5000);
        return true;
      }
      function totemCount(id) { return Number(state.totems?.[id]) || 0; }

      function totemCardHtml(tt, withBuy) {
        const buy = withBuy
          ? `<button data-buy-totem="${tt.id}" type="button" class="btn-pill px-3 py-2 rounded-xl mono font-semibold bg-amber-500/20 border border-amber-400/50 text-amber-200">${t('buyPrice', { price: tt.price })}</button>`
          : '';
        return `<div class="rounded-xl bg-slate-800/75 border border-emerald-400/30 p-3.5 flex items-center justify-between gap-3">
          <div><div class="font-bold" style="color:${tt.color}">${tt.name} <span class="mono text-xs text-slate-300">x${totemCount(tt.id)}</span></div>
          <div class="text-slate-400">${escapeHtml(bi(tt.desc, tt.descEn))}</div></div>
          <div class="flex gap-1.5 shrink-0">${buy}<button data-use-totem="${tt.id}" ${totemCount(tt.id) ? '' : 'disabled'} type="button" class="btn-pill px-3 py-2 rounded-xl mono font-bold bg-emerald-500/20 border border-emerald-400/50 text-emerald-200">${escapeHtml(bi('UŻYJ', 'USE'))}</button></div>
        </div>`;
      }

      function bindTotemButtons(reopen) {
        modalBody.querySelectorAll('[data-buy-totem]').forEach((btn) => btn.addEventListener('click', () => {
          const tt = TOTEMS[btn.getAttribute('data-buy-totem')];
          if (!tt || totemsBlocked()) return;
          if (state.cash < tt.price) return showToast(t('notEnoughCash'));
          state.cash -= tt.price;
          state.totems = { ...state.totems, [tt.id]: totemCount(tt.id) + 1 };
          saveState();
          renderHud();
          showToast(bi(`Kupiono ${tt.name}!`, `Bought ${tt.name}!`));
          reopen();
        }));
        modalBody.querySelectorAll('[data-use-totem]').forEach((btn) => btn.addEventListener('click', () => useTotem(btn.getAttribute('data-use-totem'))));
      }

      // Serwer decyduje o pogodzie i zdejmuje totem (odpowiada totem_used / totem_denied).
      function useTotem(id) {
        const tt = TOTEMS[id];
        if (!tt || !totemCount(id)) return;
        if (totemsBlocked()) return;
        if (state.activeEvent === tt.eventId) return showToast(bi('Ta pogoda już trwa.', 'This weather is already active.'));
        saveState(); // najpierw synchronizacja, żeby serwer znał liczbę totemów
        sendNetPayload({ type: 'use_totem', totemId: id });
        closeModal();
      }

      function openTotemShop(npc) {
        modalRole.textContent = bi('TOTEMY', 'TOTEMS');
        modalTitle.textContent = npcName(npc);
        modalBody.innerHTML = `<div class="space-y-2.5">${Object.values(TOTEMS).map((tt) => totemCardHtml(tt, true)).join('')}</div>`;
        modalEl.classList.remove('hidden');
        bindTotemButtons(() => openTotemShop(npc));
      }
