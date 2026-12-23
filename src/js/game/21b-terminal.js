      // ---------------------------------------------------------------- TERMINAL KOMEND
      const terminalEl = document.getElementById('terminal-panel');
      const terminalInput = document.getElementById('terminal-input');
      const terminalOutput = document.getElementById('terminal-output');

      function terminalPrint(text, color = 'text-slate-300') {
        const line = document.createElement('div');
        line.className = `break-words ${color}`;
        line.textContent = String(text); // textContent: tekst nigdy nie jest wykonywany jako HTML
        terminalOutput.appendChild(line);
        terminalOutput.scrollTop = terminalOutput.scrollHeight;
      }

      function openTerminal() {
        gearOpen = false;
        gearMenu.classList.add('hidden');
        closeModal();
        keys.clear();
        terminalEl.classList.remove('hidden');
        if (!terminalOutput.childElementCount) terminalPrint('Wpisz /pomoc, aby zobaczyć komendy.');
        terminalInput.focus();
      }

      function closeTerminal() {
        terminalInput.value = '';
        terminalInput.blur();
        terminalEl.classList.add('hidden');
      }

      function runTerminalCommand(line) {
        const [cmd] = line.split(/\s+/);
        const name = cmd.toLowerCase();
        // hasło nie jest wyświetlane w historii
        terminalPrint('> ' + (line.replace(/^(\S+\s+).+$/, '$1******')), 'text-sky-300');
        if (name === '/pomoc') {
          terminalPrint('/dodajadmin <hasło> [konto]  – dodaje panel admina (bez nazwy: Twoje konto)');
          terminalPrint('/usunadmin <hasło> [konto]   – odbiera panel admina');
          terminalPrint('/ustawtoken <hasło> [token]  – ustawia token admina na stałe');
          terminalPrint('/wycisz <hasło> <minuty> <nick> – wycisza czat');
          terminalPrint('/odcisz <hasło> <nick>       – przywraca czat');
          terminalPrint('/usunkonto <hasło> <nazwa>   – usuwa konto na zawsze');
          terminalPrint('/wyczysc                     – czyści terminal');
        } else if (name === '/wyczysc') {
          terminalOutput.textContent = '';
        } else if (wsStatus !== 'online') {
          terminalPrint('Ta komenda wymaga połączenia z serwerem.', 'text-rose-300');
        } else {
          sendNetPayload({ type: 'terminal', line });
        }
      }

      document.getElementById('terminal-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const line = terminalInput.value.trim();
        terminalInput.value = '';
        if (line) runTerminalCommand(line);
      });
      document.getElementById('terminal-close').addEventListener('click', closeTerminal);
      document.getElementById('btn-terminal').addEventListener('click', openTerminal);
      window.addEventListener('keydown', (e) => {
        const open = !terminalEl.classList.contains('hidden');
        if (open && (e.code === 'Escape' || e.code === 'Backquote')) {
          e.preventDefault();
          closeTerminal();
          return;
        }
        if (e.code !== 'Backquote') return;
        if (mainMenuEl && !mainMenuEl.classList.contains('hidden')) return;
        if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
        e.preventDefault();
        openTerminal();
      });
