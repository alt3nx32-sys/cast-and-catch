def sub(f,old,new):
    s=open(f,newline='').read(); nl='\r\n' if '\r\n' in s else '\n'
    old=old.replace('\n',nl); new=new.replace('\n',nl)
    assert s.count(old)==1,(f,old); open(f,'w',newline='').write(s.replace(old,new))
F='src/js/game/11-fishing.js'
sub(F,"""        if (fishing.phase === 'waiting') {
          cancelFishing();""","""        if (fishing.phase === 'waiting') {
          if (fishing.castAnim > 0) return; // klik+spacja naraz nie anulują świeżego rzutu
          cancelFishing();""")
sub(F,"""          return;
        }
        if (!registerAndCheckClickSpeed()) {""","""          return;
        }
        // Jedna próba na jedno przejście znacznika (mysz, spacja i dotyk razem).
        if (fishing.phase === 'reeling' && fishing.usedDir === fishing.markerDir) return;
        if (!registerAndCheckClickSpeed()) {""")
sub(F,"""          fishing.markerPos = 0.5;
""","""          fishing.markerPos = 0.5;
          fishing.usedDir = fishing.markerDir; // drugie wejście z tej samej chwili nie liczy się
""")
sub(F,"        if (fishing.phase === 'reeling') {\n","        if (fishing.phase === 'reeling') {\n          fishing.usedDir = fishing.markerDir;\n")
sub('src/js/game/21-input.js',"          e.preventDefault();\n          if (fishing.phase !== 'idle') handleFishingAction();","          e.preventDefault();\n          if (e.repeat) return; // przytrzymanie spacji to jedno naciśnięcie\n          if (fishing.phase !== 'idle') handleFishingAction();")
