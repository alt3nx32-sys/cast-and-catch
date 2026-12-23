def sub(f,old,new):
    s=open(f,newline='').read(); nl='\r\n' if '\r\n' in s else '\n'
    old=old.replace('\n',nl); new=new.replace('\n',nl)
    assert s.count(old)==1,(f,old); open(f,'w',newline='').write(s.replace(old,new))
sub('server.js',"  if (msg.type === 'admin_set_time') {\n","""  if (msg.type === 'admin_restart') {
    console.log('[admin] restart serwera');
    if (saveTimer) clearTimeout(saveTimer);
    flushSave(); // najpierw zapis kont
    setTimeout(() => process.exit(42), 300); // kod 42 = start.js uruchamia serwer ponownie
  } else if (msg.type === 'admin_set_time') {
""")
F='src/js/game/16-admin.js'
sub(F,"""ALL TITLES</button>
""","""ALL TITLES</button>
                <button id="adm-restart-btn" type="button" class="btn-pill px-3 py-1.5 rounded-lg bg-rose-950/70 border border-rose-500/50 mono text-rose-200">RESTART SERWERA</button>
""")
sub(F,"""        modalEl.classList.remove('hidden');
""","""        modalEl.classList.remove('hidden');

        const restartBtn = document.getElementById('adm-restart-btn');
        restartBtn?.addEventListener('click', () => {
          if (!restartBtn.dataset.sure) { // drugie kliknięcie potwierdza
            restartBtn.dataset.sure = '1';
            restartBtn.textContent = 'NA PEWNO? KLIKNIJ JESZCZE RAZ';
            return;
          }
          saveState();
          sendNetPayload({ type: 'admin_restart' });
          restartBtn.disabled = true;
          showToast('Restart serwera. Strona odświeży się za chwilę.', 6000);
          setTimeout(() => window.location.reload(), 6000);
        });
""")
sub('package.json','"start": "node server.js",','"start": "node start.js",')
