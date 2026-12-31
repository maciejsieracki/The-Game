# 14-operator-r2 — R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231
GOAL: Opisy w tools/bramki-przed-push.map.json zgodne z poleceniami i z CI, pilnowane testem tam, gdzie da się mechanicznie.
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-opisy, gałąź claude-wip/d5-opisy, wejście: 8efa3446d6 (obrona r1). Commit rundy 2 (SHA: `git log -1 claude-wip/d5-opisy`) zawiera allowlistę: tools/bramki-przed-push.map.json (8 opisów: aktualne liczby i czasy z pomiaru r2 oraz oznaczenia pomiarów nieodtworzonych), dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231/K1-spis-r2.tsv (spis 110 tekstów z dowodem), 14-operator-r2.md. Plik tools/bramki-przed-push.test.mjs bez zmian. Nie zmieniono gra/. Nie dołączono 11-evaluator-r1.md (cudzy, nieśledzony raport r1).

## K1 — przegląd 110 tekstów (opis 78, powod 19, tylkoCI 9, podpowiedz 4)

Spis z dowodem: K1-spis-r2.tsv w katalogu runu (kolumny: lp, wpis, pole, werdykt, dowód). Wynik: ZGODNE 99, ZAKTUALIZOWANE 8, NIEODTWORZONE-OZNACZONE 3.

- Pliki z tekstów sprawdzone na dysku (`fs.existsSync`, r2): wszystkie istnieją. Pozycje „MISS” w automatycznym sprawdzeniu to fragmenty ścieżek (np. `workflowy.<plik>` z kropką w kluczu) albo nazwy z przykładowych scenariuszy testu (`tools/w.mjs`, `legacy.mjs` w opisie N1), nie pliki bramek.
- Wzorce `rozbieznosci` (14 wpisów) sprawdzone grepem w plikach CI: 13 występuje dosłownie; 1 (code-language.yml, `node tools/i18n/check-new-code-en.mjs --mode error`) występuje wieloliniowo (CI linie 77-84, `--mode error` w linii kontynuacji). Powód zgodny z CI.
- Kroki CI cytowane w tekstach (numery linii) sprawdzone przy odczycie: frontend-v2.yml (136-145, 159-181, 229), tauri-gpu3d.yml (202, 248 „Timing summary”), tauri-windows-check.yml (115-121: `--all-targets` dla cech domyślnych i gpu3d), rust-lint.yml (job view-model-tests linia 128, client-tests, web-compare-engine-inputs 185, src-tauri 214), rust-renderer.yml (486-489, krok „Web compare summary” uruchamia podsumowanie z `--baseline`), code-language.yml (77-84), tools-testy.yml (72, 94, 98-99).
- Zmiany w tekstach w r2 dotyczą wyłącznie liczb i czasów oraz oznaczeń pomiarów. Nie znaleziono niezgodności polecenia tekstu z poleceniem lub krokiem CI poza tymi liczbami. Polecenia bramek nie zmieniano.
- Uwaga poza allowlistą (nie zmieniano): nagłówek tools/gpu3d-filtr.mjs, linia 4, podaje `cargo test --features gpu3d`, a skrypt (linia 222) i tauri-gpu3d.yml używają `cargo test --locked --features gpu3d`. To komentarz w pliku spoza allowlisty, do decyzji orkiestratora.

## Pomiary (K1, liczby z opisów)

| Bramka | Opis przed | Pomiar r2 (2026-12-31, ta maszyna) | Status |
|---|---|---|---|
| client-testy | 293 / 210 mostu / 35 x 6 / 83 + 35 = 118 | `cargo test --list`: 293; „bridge::” 6 binarek po 35 (210); krok 1 `-- --skip "bridge::"` 83 (--list 83), krok 2 `--test engine_bridge_renderer "bridge::"` 35 (--list 35) | ODTWORZONE |
| client-testy | czas 11 min 20 s (sprzed zmiany) | krok 1: 7 min 28 s real, 83 passed, 0 failed; krok 2: 1 min 43 s real, 35 passed, 0 failed; razem 9 min 12 s | stara komenda NIEODTWORZONA (oznaczona w opisie); nowy pomiar dopisany |
| view-model-testy | 160 testów | 160 passed, 0 failed | ODTWORZONE |
| view-model-testy | 10,7 s real na zimnym targecie | 14,5 s real (wraz z kompilacją crate w .target wspólnym z client) | NIEODTWORZONE, oznaczone w opisie |
| frontend-v2-testy-node | 128 s real | 149,6 s real, rc 0, sonda 87714 wpisów, check-frontend-ci-paths ok | ZAKTUALIZOWANE (dopisano r2) |
| frontend-v2-szybkie | 113 s (mutacje 90 s) | typecheck 5,8 s; typecheck:harness 3,9 s; check 21,2 s; harness:i18n 4,0 s; mutate 118,2 s; razem 153,1 s, rc 0 | ZAKTUALIZOWANE (dopisano r2); 113 s NIEODTWORZONE 1:1 |
| frontend-v2-newgame-rust-path | git archive 0,4 s (65 MB); harness 1,5 s | git archive 0,45 s (65 MB); harness 2,0 s; bramka razem 2,9 s, rc 0 | ZAKTUALIZOWANE (dopisano r2) |
| gpu3d-lokalnie | ok. 20 min; 26 z 29 modułów | NIEODTWORZONE: brak ICD Mesa lavapipe (w /usr/share/vulkan/icd.d są tylko asahi, gfxstream, intel_hasvk); pełny przebieg nie wykonany | oznaczone w opisie (20 min); 26 z 29 niesprawdzone |
| bridge-contract-cjs | ok. 20 min | NIEODTWORZONE (czas poza zakresem rundy) | oznaczone w opisie |
| web-compare-lokalnie | ok. 45 s zimno | NIEODTWORZONE (brak lavapipe i Chromium w środowisku) | oznaczone w opisie |

Dodatkowo: `bridge-contract-listy-komend` r2: `node tests/bridge_contract.cjs --handlers-only` → „handler lists: PASS”, „tauri shell behavioral probe: NOT RUN (--handlers-only)” (zgodnie z opisem). `engine-grupy-testy` r2: unittest OK, `generate.py --check` OK rc 0. `gpu3d-filtr --plan` r2: „not applicable, nothing run” (brak zmienionych plików w gpu3d względem bazy).

## K2 — kroki CI client-testy

Bez zmian względem r1 (dwa kroki zgodne z rust-lint.yml, job client-tests). Zmierzone w r2 (tabela wyżej).

## K3 — test mechanicznie sprawdzalnych twierdzeń, mutacja

- Test K2 i test D5-94 bez zmian (67 testów bramek).
- Mutacja r2: w mapie usunięto separator `--` przed `--skip` w poleceniu client-testy → 2 porażki („K2: every cargo, node and actionlint …” oraz „D5-94: client-testy …”), 65 pass / 2 fail. Mapa przywrócona z kopii, `cmp` identyczny, 67/67 zielone.

## K4 — testy i kontrole na zmienionym drzewie

- `node --test tools/bramki-przed-push.test.mjs`: 67 tests, 67 pass, 0 fail.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 757 tests, 757 pass, 0 fail, 0 skipped, rc 0.
- `actionlint .github/workflows/*.yml`: rc 0.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 933e2049b34e2f4f6d521c07ae4ca2ddbd4c52a2 --push`: 0 trafień, 0 ostrzeżeń, 22 linie w 1 pliku, rc 0.
- `git diff --check` (drzewo i tools/): rc 0.
- Cargo: uruchomiono wyłącznie polecenia pomiarowe (`--list`, testy client i view-model, testy bridge w engine_bridge_renderer). Katalog .target usunięty po pomiarach (dysk).

## Obserwacja o środowisku (do decyzji orkiestratora)

Katalog /tmp/claude-0/s/978716030049/scratchpad/d5r2/ zawiera artefakty innego tematu (D5 testy-engine-binarki R2, z 23-24.12). Operator r2 zapisał do niego pomiary (client-list.txt, client-list.err, client-list.time, vm-test.txt, vm-test.err, vm-test.time, cargo-done, cargo-measure.sh) i w ten sposób nadpisał poprzednią zawartość client-list.txt oraz client-list.time (utrata cudzego artefaktu). Pozostałe pliki tamtego tematu nie zostały zmienione. Pomiary tej rundy są w katalogu /tmp/claude-0/s/978716030049/scratchpad/d5-opisy-r2/. Zalecenie: nie współdzielić scratchpadu między tematami.

## Testy po zmianach

Zob. sekcja K4 (wszystkie zielone). Zmiany tekstów nie zmieniają poleceń, więc K2 i K3 wynikają z tego samego testu.

## BLOKADY

Brak blokad technicznych. Nieodtworzone w r2 (oznaczone w opisach, nie zostały zmierzone): gpu3d-lokalnie (20 min, 26/29 modułów, brak lavapipe), bridge-contract-cjs (20 min), web-compare-lokalnie (45 s zimno, brak lavapipe/Chromium), client-testy (stara komenda 11 min 20 s), view-model-testy (10,7 s). Pełny przebieg gpu3d i kroków CI wymagających GPU nie był możliwy w tym środowisku.

## RUNDY

2/10 (runda 2; Operator, po ocenie Evaluatora r1 = FAIL z ustaleniem K1).

## NASTĘPNY KROK

Evaluator, runda 2, na nowym SHA commita rundy 2 (K1-K4 zmierzone powyżej). Potem Final Control. Decyzja orkiestratora: czy oznaczone jako nieodtworzone czasy (gpu3d, bridge-contract-cjs, web-compare-lokalnie, stara komenda client-testy, view-model 10,7 s) wystarczają do zamknięcia K1, czy wymagają pełnego przebiegu na maszynie z GPU.

DEPLOY/PUSH: NIE WYKONANO
