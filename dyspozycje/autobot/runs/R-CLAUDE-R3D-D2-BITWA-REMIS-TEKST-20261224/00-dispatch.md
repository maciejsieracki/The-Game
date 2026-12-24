# DISPATCH R-CLAUDE-R3D-D2-BITWA-REMIS-TEKST-20261224 (dział D2 OKNO, pozycja D2-61)
TEMAT: R-CLAUDE-R3D-D2-BITWA-REMIS-TEKST-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Decyzja właściciela z 2026-12-24: remis w „Szczegółach bitwy” ma być jak w web. W D2-45 port świadomie odszedł od web i pisze „remis”.

## KONTEKST
Web, pin 07d2fbd72: gra/src/battle/battleScene.ts:10425-10460 (_showEndDetails) i gra/src/battle/endDetails1E.ts. Port: src-tauri/frontend-v2/src/ui/endDetails1E.ts, controller/siegeEnd.ts, src-tauri/src/gpu3d/siege_end.rs, locales/{pl,en}/battle-end.ftl, testy siegeEnd.test.mjs, fixture testdata/siege-end.json (scena draw).

## NAJPIERW
Stan PRZED: testy frontu. Wypisz z pinu dokładnie, co web pokazuje przy remisie w szczegółach: tekst, kto jest oznaczony jako zwycięzca, kolory, kolejność stron; i co pokazuje ekran główny.

## GOAL
Przy remisie „Szczegóły bitwy” w porcie są takie same jak w web z pinu.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. DOM szczegółów przy remisie (fixture draw z prawdziwego silnika) jest równy DOM panelu web z pinu na tych samych danych: tekst, oznaczenie zwycięzcy, kolory i układ. Usunięty jest wyjątek dla remisu w teście porównującym z web.
2. Ekran główny końca bitwy przy remisie bez zmian (jak web), wygrana i przegrana bez zmian.
3. PL i EN przez Fluent; nieużywane klucze usunięte; wspólne bramki i18n zielone.
4. tabela-panele.md (runs/R-CLAUDE-R3D-D2-BITWA-PANELE-20261224): wiersz o remisie i K6 opisane jako zgodne z web, z odnośnikiem do decyzji właściciela.
5. Test czerwienieje po cofnięciu poprawki. Zrzut Chromium remisu obok web, obejrzany. Bramki zielone.

## ALLOWLISTA
src-tauri/frontend-v2/src/ui/endDetails1E.ts, src-tauri/frontend-v2/src/controller/siegeEnd.ts, src-tauri/frontend-v2/src/{siegeEnd.test.mjs,*.fixture.mjs} i src-tauri/frontend-v2/src/controller/siegeEnd*.mjs, locales/pl/battle-end.ftl, locales/en/battle-end.ftl, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-REMIS-TEKST-20261224/** i plik z kryterium 4. siege_end.rs tylko, jeśli pole wysyłane do main uniemożliwia zgodność.
NIE: pozostałe ui/**, main.ts, rust-port/, .github/, gra/. Potrzebna zmiana poza listą: BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-remis, baza 4b47c471dbec5309db7a3d27bc613a7bb36d5dd3 (wip). Zakres liczony względem niej.

## BRAMKI
Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check. git diff --check. Gdy zmieniasz plik w src-tauri/src: także cargo test --features gpu3d --lib, clippy z cechą i bez niej, cargo fmt --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Porównuj z panelem z pinu uruchomionym na tych samych danych, a nie z własnym odczytem kodu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO).

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-REMIS-TEKST-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.
Uwaga z wip (D1-15+39): nowe literały MeshBatch w rust-port/renderer wymagają pola sort_point.
Zasada z wip (D5-50): bramka przed zakończeniem rundy, z katalogu głównego worktree: node tools/bramki-przed-push.mjs (kod 1 = czerwone, 2 = niesprawdzone; wynik wpisz do raportu), o ile plik jest w bazie. Nowy krok lub ścieżka CI → wpis w tools/bramki-przed-push.map.json; nowy tools/dom-harness/run-*.mjs → do CI albo tools/dom-harness-ci-exceptions.json z powodem.
STAŁA DYSPOZYCJA WŁAŚCICIELA (2026-12-24): zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72, git show / git grep gra/src). Jeśli web rozstrzyga sprawę, zrób dokładnie jak w webie i zapisz to w raporcie z odnośnikiem plik:linia; świadomych różnic „bo lepiej” nie wprowadzaj. DECISION_REQUIRED tylko wtedy, gdy widzisz konflikt lub nierozwiązany problem, web sprawy nie pokazuje albo dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko). Dotyczy też Final Control („DO DECYZJI CZŁOWIEKA”).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-remis-fc → integracja orkiestratora.
