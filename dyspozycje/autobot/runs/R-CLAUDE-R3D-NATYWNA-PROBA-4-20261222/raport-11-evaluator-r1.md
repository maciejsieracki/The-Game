STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-NATYWNA-PROBA-4-20261222
GOAL: natywna próba #4 gpu3d pod Xvfb+openbox wg PLAN-PROBY-4.md; dowody w runs/<ID>/.
ZMIANY/COMMIT: c742c04db (rodzic 11086e73b, potomek bazy 1ff06af2b). Diff rodzic..c742c04 = 12 plików, wyłącznie runs/R-CLAUDE-R3D-NATYWNA-PROBA-4-20261222/ (raport + proba/: log, wynik.json, 8 PNG, MD5SUMS). Zero zmian kodu gry i harnessu -> allowlista OK. (Diff od 1ff06af2b zawiera też zintegrowany wcześniej temat AA-PRESETY - nie należy do tematu.)
TESTY (Evaluator):
- Przeczytany cały diff, log.txt i wynik.json: P1 (mapped/focused, WM_DELETE -> 2d, event map-view://changed ["2d"]), P2 (js 29/29, rust inputs_accepted 6->20, dDrag 14472, dWheel 13783), P4 (ACL odrzuca event.listen z map3d, input z main odrzucony, inputs_rejected=1) - spójne z raportem.
- MD5 02-map3d.png i 04-map3d.png policzone przez git show = MD5SUMS.txt (88fc94e3…, 5f89e5df…). Uwaga: raport podaje dla 02-map3d "bbce587f…" - to md5 kadru liczonego w harnessie (crop), nie pliku; drobna niespójność opisu.
- Obejrzany 02-map3d.png: jeden odkryty heks lądu z lasem + chmury na ciemnym tle mgły; brak widocznej jednostki. Kryterium "nie tło morza" spełnione słabo (1 heks).
- Próby natywnej NIE powtarzano (zakaz w zadaniu Evaluatora; zgoda właściciela na jedną próbę). Własny worktree/cargo niepotrzebne - diff wyłącznie dokumentacyjny.
BLOKADY / USTALENIA:
1. 3 z 4 kryteriów GOAL NIE_ZMIERZONO (Nowa gra przez UI, zaznaczenie jednostki -> nakładki, zmiana jakości bez restartu) - harness #4 nie ma tych kroków. Raport uczciwie to oznacza; ponowna próba wykracza poza zgodę "jedna próba", więc nie zlecam Obronie - wymaga nowego tematu (rozszerzenie harnessu + zgoda na próbę #5).
2. Ustalenie gry do zbadania: nowa sesja z domyślnych params odsłania 1 heks i brak jednostki startowej w kadrze 3D (web odsłania promień wokół jednostek startowych) - kandydat na temat w renderer/runtime mgły lub kadrowania kamery.
3. Kółko -5 zoomuje do kursora, odkryty heks wypada z kadru (04-map3d.png).
RUNDY: 1/5
NASTĘPNY KROK: Final Control; orkiestrator: temat harness/PROBA-5 (UI Nowa gra, select_unit, set_quality) + temat ustalenia 2.
DEPLOY/PUSH: NIE WYKONANO
