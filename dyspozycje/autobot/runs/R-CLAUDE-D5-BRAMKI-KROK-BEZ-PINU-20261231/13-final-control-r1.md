STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-KROK-BEZ-PINU-20261231
GOAL: Poz. 188: strażnik K2 w tools/bramki-przed-push.test.mjs ma czerwienieć, gdy z łańcucha bramki zniknie krok CI bez --pin-dir (np. run-k09a-deps). Bez osłabiania istniejących testów.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Badany stan: 064d96d479f42f9b0740add1cefcb44b6a0a41c6 (gałąź claude-wip/d5-kbp). Baza merge-base: 3356ee9635 (potwierdzona). Zakres wobec bazy (git diff --name-only 3356ee9635 HEAD): tools/bramki-przed-push.test.mjs, tools/bramki-przed-push.map.json, katalog runu (00-dispatch, 10-operator-r1, 12-obrona-r1). Wszystko mieści się w allowlist (tools/**, katalog runu). Diff nie usuwa żadnej linii testu (git diff 3356ee9635 HEAD -- tools/bramki-przed-push.test.mjs: 0 linii "-"), czyli istniejące testy nie zostały osłabione. git diff --check: czysto. Worktree FC (detached) usunięty; drzewo w worktree czyste po przywróceniu plików z kopii. Worktree nie potrzebował cargo, node_modules ani CARGO_TARGET_DIR (tylko node --test). Nic nie pushowano, nie mergowano, nie tworzono PR, gra/ nietknięte.
TESTY:
- node --test tools/bramki-przed-push.test.mjs (stan 064d96): 81/81 zielone (2.87 s real, 2.21 s user).
- node --test <wszystkie tools/*.test.mjs i tools/*/*.test.mjs> (25 plików, stan 064d96): 880/880 zielone (40.3 s real, 34.1 s user).
- Mutacja C (usunięcie "node tools/dom-harness/run-k09a-deps.mjs && " z łańcucha frontend-v2-harnesy-kb w map.json, plik map.json przywrócony z kopii):
  - PRZED (baza 3356ee9635, test bazowy + mapa zmutowana): 79 pass / 0 fail, zielono.
  - PO (064d96, test + mapa zmutowana): 80 pass / 1 fail; czerwona nazwa: "not ok 48 - K2 harness: every CI dom-harness step with a documented difference is run by a local gate chain of its workflow, or is a justified exception".
- Mutacja D (usunięcie "--pin-dir \"$pin_dir\"" z kroku run-k08c-wiring w łańcuchu, mapa zmutowana):
  - 064d96 (obecny test): 79 pass / 2 fail (czerwono).
  - 8c1047fa3a (test przed obroną r1): 80 pass / 1 fail (czerwono przez istniejący strażnik pin).
- Mutacja E (zmiana argumentu pinu w łańcuchu: --pin-dir "$pin_dir" -> --pin-dir "/nonexistent", mapa zmutowana):
  - 064d96: 81 pass / 0 fail (zielono).
  - 8c1047fa3a: 81 pass / 0 fail (zielono).
- Kontrola czystego stanu (064d96 + oryginalna mapa): 81/81 zielone.
- Dopasowanie ciągów: wzorzec kroków CI z --pin-dir w map.json kończy się na "--pin-dir" (np. "node tools/dom-harness/run-k08c-wiring.mjs --pin-dir", linia 716), a wzorzec kroków bez pinu to sama nazwa skryptu z "node " (np. linia 720). Patrz zarzut 3.
BLOKADY: brak blokad Final Control. Nie uruchamiano natywnej aplikacji Tauri. Nie czytano katalogu raportów Operatora i Evaluatora poza wskazanym w dispatchu (brak wpływu na werdykt).
RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora (po decyzji właściciela o ewentualnym domknięciu uwagi z zarzutu 3 jako osobnej pozycji; bez blokady tematu). Bez poprawki przed integracją.
DEPLOY/PUSH: NIE WYKONANO

## Kryteria końca (K1–K3, z dispatchu 00-dispatch.md)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: pokaż PRZED (mutacja przechodzi na zielono) i PO (czerwona) | Mutacja C: baza 3356ee9635 + zmutowana mapa: 79/79 zielone. 064d96 + zmutowana mapa: 1 fail (not ok 48, K2 harness). Czysty 064d96: 81/81 | spełnione |
| K2: strażnik obejmuje wszystkie kroki z wpisem odstępstwa, nie tylko k09a | Nowy test "K2 harness: every CI dom-harness step with a documented difference ..." iteruje po wszystkich rozbieznosci z harness-skryptem dla każdego workflow (linie 843-849); mutacja C łapie run-k09a-deps. Fixture "K2 harness guard" (linie 851-875) testuje brakujący krok, wyjątek uzasadniony, martwy wyjątek i wyjątek bez powodu; wszystkie przypadki zielone w 81/81 | spełnione (w zakresie "brakujący krok łańcucha") |
| K2: uzasadnione wyjątki jawnie i testowane (martwy wyjątek czerwieni) | Jedyny wyjątek w map.json: frontend-v2.yml, wyjatkiHarness "node tools/dom-harness/run-tile-yield.mjs" z powodem (linia 705). Fixture "dead" i "no reason" w teście, oba zielone w przebiegu (czerwieniące przy naruszeniu) | spełnione |
| K2: bez osłabiania istniejących testów | git diff 3356ee9635 HEAD -- tools/bramki-przed-push.test.mjs: 0 usuniętych linii kodu testu (tylko dodania i zmiana nazwy/komentarzy testu K2 harness) | spełnione |
| K3: tools/**/*.test.mjs zielone | 880/880 (25 plików, node --test) | spełnione |

Kryteria niemierzalne: brak.

## Ocena zarzutów

1. NAPRAW / ODDAL: ODDAL. Zarzut nie wskazuje wady ("brak ustaleń"). Zweryfikowane: mutacje C i D są czerwone na 064d96, test 81/81 i 880/880 zielone. Nie wymaga działania.

2. NAPRAW (wykonane w 064d96d479): zarzut zasadny co do nazwy. Teza obrony potwierdzona: test K2 (linie 757-783) wymaga, by każdy niełokalny krok CI miał wpis rozbieznosci (asercja "no local gate of this workflow and no documented difference", "difference ... matches no check ... (stale)"). Zatem kompletność wobec CI wynika z K2 plus strażnika harness; nazwa zawężona do "with a documented difference" jest adekwatna. Komentarz zakresu (linie 840-842) jest zgodny z kodem.

3. ODDAL w zakresie poz. 188, z notatką: zarzut trafnie wskazuje, że wzorzec kroków z --pin-dir w map.json nie zawiera argumentów po "--pin-dir". Zmiana `localText.includes(d.wzorzec)` (linia 823 w 064d96) porównuje więc pełne polecenie tylko wtedy, gdy wzorzec je zawiera. Fixture "run-b.mjs --pin-dir y" (linie 868-871) pokazuje to tylko dla wzorca z argumentem, a nie dla realnych wpisów. Mutacja E (zmiana wartości --pin-dir w łańcuchu) jest zielona zarówno na 8c1047fa3a, jak i na 064d96, więc przyjęta w obronie odpowiedź "strażnik dopasowuje pełny tekst polecenia CI" jest prawdziwa tylko dla fixture, nie dla realnej mapy. Zmiana zachowania nie jest częścią poz. 188 (cel: brak kroku bez pinu), a dla obecnego CI nie powoduje luki w kroku. Komentarz w linii 820-821 przesadza i można go doprecyzować w integracji (nieblokujące). Domknięcie dopasowania argumentów dla --pin-dir wymaga osobnej pozycji.

## Uwagi nieblokujące dla integracji
- tools/bramki-przed-push.test.mjs:820-821: komentarz "Match the whole CI command (script and its arguments)" nie jest prawdziwy dla wpisów --pin-dir, których wzorzec kończy się na "--pin-dir" (map.json:716-717, 723-725). Sugerowane: zdanie doprecyzować ("script and its --pin-dir flag") albo pozostawić z notą w pozycji osobnej.
- Nie wykonano cargo ani natywnej aplikacji; wynik dotyczy wyłącznie testów Node (tools/).

Werdykt: PASS-WITH-NOTES. Nie ma wady w zakresie poz. 188; defenseNeeded=false.
