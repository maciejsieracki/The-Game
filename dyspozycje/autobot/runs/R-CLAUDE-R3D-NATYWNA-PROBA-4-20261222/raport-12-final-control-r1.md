STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-NATYWNA-PROBA-4-20261222
GOAL: jedna natywna próba #4 gpu3d pod Xvfb+openbox wg PLAN-PROBY-4.md; dowody w runs/<ID>/.
ZMIANY/COMMIT: c742c04db (rodzic 11086e73b); 1ff06af2b jest przodkiem (merge-base OK). Diff HEAD^..HEAD = 12 plików, wyłącznie runs/R-CLAUDE-R3D-NATYWNA-PROBA-4-20261222/ -> allowlista OK, zero zmian kodu gry/harnessu.
TESTY (FC, świeży worktree, usunięty):
- md5sum -c MD5SUMS.txt: 8/8 OK.
- wynik.json/log.txt: P1 (mapped/focused, WM_DELETE -> 2d, events ["2d"], wm=openbox) potwierdzone; P2 js delta 29/29 err 0, rust inputs_accepted 6->20 (delta 14), dDrag 14472, dWheel 13783 potwierdzone; P4 ACL odrzuca event.listen z map3d, input z main odrzucony, inputs_rejected=1 potwierdzone.
- P3: linie "surface of map3d created (Ready)" i "1280x800 Bgra8UnormSrgb Fifo path=Readback" istnieją w app-stderr.log w worktree Operatora, ALE plik NIE jest w commicie (.gitignore:20 `*.log`; to samo wm.log, xvfb.log).
- Próby natywnej nie powtarzano (zgoda na jedną).
BLOKADY / USTALENIA:
1. Fałszywa (niegroźna) teza raportu Operatora: ZMIANY wymienia app-stderr.log, wm.log, xvfb.log jako dowody w runs/ — nie są zacommitowane (ignorowane). Jedyny dowód P3 zniknie wraz z worktree. Poprawka (Obrona, bez nowej próby): dodać kopie jako proba/app-stderr.txt, wm.txt, xvfb.txt (albo `git add -f`) i skorygować 10-operator-r1.md.
2. Raport podaje md5 02-map3d "bbce587f…" = md5 kadru z harnessu, nie pliku (uwaga Evaluatora potwierdzona).
3. 3 kryteria GOAL NIE_ZMIERZONO (Nowa gra przez UI, zaznaczenie -> nakładki, jakość bez restartu) — uczciwie oznaczone; wymaga nowego tematu harness/PROBA-5 + zgody.
4. Ustalenia gry (1 odkryty heks, brak jednostki w kadrze; zoom kółkiem wyrzuca heks z kadru) — do osobnych tematów.
RUNDY: 1/5
NASTĘPNY KROK: Obrona — zabezpieczenie logów P3 w commicie (pkt 1); potem integracja.
DEPLOY/PUSH: NIE WYKONANO

## Dopisek orkiestratora (integracja)
Uwaga FC pkt 1 (logi P3 blokowane przez .gitignore *.log): logi app-stderr/wm/xvfb dołączone przez orkiestratora jako proba/*.txt (kopie 1:1 z worktree Operatora). Kod bez zmian.
