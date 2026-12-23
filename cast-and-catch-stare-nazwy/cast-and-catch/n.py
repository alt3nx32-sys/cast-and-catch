def sub(f,old,new):
    s=open(f,newline='').read(); nl='\r\n' if '\r\n' in s else '\n'
    old=old.replace('\n',nl); new=new.replace('\n',nl)
    assert s.count(old)==1,(f,old); open(f,'w',newline='').write(s.replace(old,new))
sub('src/js/game/15-main-menu-and-view.js',"""        if (allAcc[cleanName]) {
""","""        if (allAcc[cleanName]) {
          if (cleanPin) { // zapamiętaj nowo wpisany PIN (używany przy każdym łączeniu)
            allAcc[cleanName].pin = cleanPin;
            saveAccounts(allAcc);
          }
""")
sub('src/js/game/21-input.js',"""        const accPin = document.getElementById('mm-acc-pin')?.value || '';
        if (serverStatus.state !== 'online') {""","""        const accPin = document.getElementById('mm-acc-pin')?.value || '';
        const usedPin = accPin.trim() || loadAccounts()[String(accName).trim().slice(0, 16)]?.pin || '';
        if (usedPin.length < 4) {
          toastEl.style.zIndex = '60'; // nad menu startowym
          showToast(bi('Do gry online wpisz PIN (min. 4 znaki).', 'Enter a PIN (min. 4 characters) to play online.'), 3600);
          return;
        }
        if (serverStatus.state !== 'online') {""")
sub('src/js/game/10-multiplayer.js',"""            showToast(accErrors[msg.reason] || 'Błąd konta.', 3200);
""","""            // Bez logowania serwer pokazywałby gracza jako „Gosc-…”, więc wracamy do menu.
            disconnectMultiplayer(true);
            openMainMenu();
            toastEl.style.zIndex = '60';
            showToast(accErrors[msg.reason] || 'Błąd konta.', 4500);
""")
