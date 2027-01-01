# 11-evaluator-r1 — R-CLAUDE-D5-TESTY-DATA-STREFA-2-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-DATA-STREFA-2-20270101
GOAL: Poz. 204: wykonać pozostałe 31 z 45 kombinacji data/strefa z poz. 198 i naprawić testy/narzędzia zależne od daty lub strefy. Bez zmian w gra/, bez zmiany zegara maszyny, bez osłabiania asercji.
ZMIANY/COMMIT: Oceniany commit 3f18254443f3737de189fd592aea76343c9170b0. Diff względem bazy e699bf931b: 2 pliki, oba w katalogu runu (00-dispatch.md, 10-operator-r1.md), 105 wstawień. Zero zmian w tools/**, src-tauri/frontend-v2/**, gra/. Allowlista zachowana. Ewaluator nie zmieniał kodu i nie commitował (worktree oceny usunięty).
TESTY:
- git diff --check e699bf931b..3f182544: czysto, rc 0.
- Bramka języka `node tools/i18n/check-new-code-en.mjs --base e699bf931b --head HEAD`: 0 trafień, 0 ostrzeżeń, rc 0 (zakres: 0 plików kodu).
- Surowe wyniki operatora `tds2-run/results.tsv` (scratchpad): 4384 wiersze, wszystkie rc 0; 32 kombinacje x 137 plików każda; plik `dom-harness-run-helpers.test.mjs` obecny we wszystkich 32 kombinacjach. Lista 32 kombinacji zgodna z matrix.sh (45 − 13 kompletnych z poz. 198 = 32, w tym 2027-01-01T10:00Z Pacific/Kiritimati C przerwany w poz. 198).
- Ponowny pomiar ewaluatora we własnym świeżym worktree (3f182544, npm ci --ignore-scripts w src-tauri/frontend-v2): kombinacja 2027-01-01T10:00:00Z / Pacific/Kiritimati / C, 136 plików *.test.mjs przez node z własnym shimem daty (FAKE_NOW, TZ, LANG, LC_ALL przez `env -i`): 136/136 rc 0, 0 czerwonych. Plik `tools/clean-test-binaries.test.sh`: rc 0. Sonda shimu: `new Date()` = 2027-01-01T10:00:00.000Z, strefa Pacific/Kiritimati. Zegar maszyny nie był zmieniany (`date -u` 11:39 UTC w dniu pomiaru).
- Nowy plik `dom-harness-run-helpers.test.mjs` samodzielnie: 7/7 pass.
- Nie uruchamiano natywnej aplikacji Tauri, cargo ani npm run build/dev w gra/.
BLOKADY:
- Wymiar locale nie został zmierzony w warstwie libc: `locale -a` = C, C.utf8, POSIX; pl_PL.UTF-8 i en_US.UTF-8 nie są zainstalowane. Operator przepuścił te kombinacje z samą zmienną LANG/LC_ALL. To ograniczenie środowiskowe (instalacja locale poza allowlistą tematu), więc decyzja dla właściciela lub orkiestratora. Operator zgłosił ją jako DECISION_REQUIRED w treści BLOKADY, a nie w STATUS.
- Brak dodatniej kontroli czułości harnessu (operator NOTE 1). Zielony wynik bez czerwonej kontroli nie dowodzi czułości. Do decyzji właściciela.
- Flake `src-tauri/frontend-v2/src/main.mapState.test.mjs` z poz. 198 nieodtworzony (32/32 rc 0 u operatora). Rejestracja przez orkiestratora.
BRAKI RAPORTU (poprawki dokumentacji, bez zmian kodu):
1. 10-operator-r1.md, sekcja "Zmiany": wpis "Nowy plik ... w 13 kombinacjach z poz. 198: 13 przebiegów" jest niezgodny z danymi. W extra13.tsv są 14 przebiegów (13 kompletnych kombinacji z poz. 198 plus przerwana 2027-01-01T10:00Z Pacific/Kiritimati C). Poprawna liczba: 14 przebiegów w 14 kombinacjach z poz. 198.
2. 10-operator-r1.md, sekcja "Pokrycie po tym tematach": zdanie jest niejasne (zlepka "tematach" i dwóch liczb kombinacji). Poprawna wersja: 45 kombinacji = 13 kompletnych z poz. 198 (136 plików + nowy plik) + 32 kombinacje w tym runie (137 plików każda).
3. 10-operator-r1.md, K1: lista 45 kombinacji została zrekonstruowana z matrix.sh w raporcie FC r3 (21-final-control-r3.md, gałąź origin/rust-port-wip/claude-d5-tdat-fc), a nie wzięta z raportów poz. 198 wprost, jak wymaga dispatch. Wynik jest spójny z FC r3 (14 z 45 kombinacji, 1902 przebiegi), więc to tylko brak jawnego odniesienia. Dopisać odniesienie do pliku i linii.
4. 10-operator-r1.md, sekcja "Czas": operator podaje czas wall (2 h 05 min) i zaznacza brak czasu CPU per przebieg. Dispatch wymaga czasu CPU w tych samych warunkach; podać przynajmniej łączny user-time runu, jeśli jest dostępny.

NASTĘPNY KROK: Obrona r1 poprawia pozycje 1–4 w 10-operator-r1.md (dokumentacja). Decyzje właściciela: (a) locale pl_PL/en_US na hoście testowym (locale-gen, poza allowlistą), (b) dodatnia kontrola czułości (wersja bazowa perf-report-pl-en.test.mjs przy 2027-01-05), (c) rejestracja flake'a main.mapState. Potem Final Control. Orkiestrator integruje; Evaluator nie integruje.

RUNDY: 1/10. Brak wad kodu; defenseNeeded=true wyłącznie ze względu na pozycje 1–4 (poprawki raportu).

DEPLOY/PUSH: NIE WYKONANO
