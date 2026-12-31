# 11-evaluator-r1 — R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231
GOAL: Żaden test nie jest tracony przez limit joba: suma limitów w każdej części mieści się w jej timeout.
ZMIANY/COMMIT: ocenia commit 47d1a72502 (gałąź claude-wip/d5-macierz). Diff względem bazy 625e500a8d: .github/workflows/tauri-gpu3d.yml, tools/ignorowane-testy.mjs, tools/ignorowane-testy.test.mjs, katalog runu (00-dispatch, 10-operator-r1). Zero zmian w gra/. Ten raport nie jest commitowany. Świeży worktree oceny (detached 47d1a72502) usunięty.
TESTY:
- K1 (zmierzone z tools/ignorowane-testy-lista.json): 17 wpisów, suma limitów 15300 s = 255 min (każdy 900 s). Grupy budowy (klucz crate|feature|cel|profil): src-tauri|gpu3d|lib|dev = 9 testów (T01,T02,T03,T08,T09,T10,T11,T16,T17), 8100 s; src-tauri|gpu3d|lib|release = 5 testów (T04,T05,T06,T07,T15), 4500 s; trzy grupy renderera po 1 teście (T12, T13, T14), po 900 s. Budżet grupy = suma limitów + 3600 s budowy + 3600 s rezerwy: najgorsza 15300 s = 255 min < 360; pozostałe 195 min i 135 min. Liczby zgodne z raportem Operatora.
- K2: `node tools/ignorowane-testy.mjs --grupy` zwraca 5 kluczy (zgodnie z planGrup). Każdy wpis należy do dokładnie jednej grupy (klucz wyliczany tą samą funkcją grupaBudowy, którą filtruje --grupa). Test sumy rozmiarów grup = 17 przechodzi.
- K3: `node --test tools/ignorowane-testy.test.mjs` — zielone; mutacje (timeout 360→200 wykrywa grupę src-tauri|gpu3d|lib|dev z liczbami 15300 > 12000; usunięcie `--uruchom --grupa` z kroku uruchomienia wykrywane) są w testach node. Strażnik `node tools/ignorowane-testy.mjs --straznik` = OK (exit 0).
- K4: `node --test tools/*.test.mjs tools/i18n/*.test.mjs` = 763 pass, 0 fail; `actionlint .github/workflows/tauri-gpu3d.yml` = exit 0; `git diff --check 625e500a8d 47d1a72502 -- . ':!dyspozycje'` = czysto.
- Nie uruchamiano testów GPU ani natywnej aplikacji; cargo nie był potrzebny (brak zmian w Rust).
BLOKADY:
- Pierwszy realny przebieg macierzy na runnerze z lavapipe nie jest weryfikowalny lokalnie; wymaga ręcznego workflow_dispatch z testy_ignorowane=true po integracji (poza zakresem tej oceny).
- Rezerwa 3600 s na konfigurację nie jest zmierzona (szacunek, jak zaznaczył Operator).
RUNDY: 1/10
NASTĘPNY KROK: Operator r2 (lub Final Control) ma usunąć ustalenia 1–2 poniżej; po poprawce ponowna ocena z tym samym ID.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. Odchylenie od allowlisty (dispatch: `.github/workflows/tauri-gpu3d.yml (tylko job ignorowane)`). Commit dodaje nowy job `ignorowane-plan` (.github/workflows/tauri-gpu3d.yml:278) i ustawia matrix w jobie `ignorowane` (linia ~311: `needs: ignorowane-plan`, `strategy.matrix.grupa`). Dodanie joba jest technicznie konieczne do obliczenia matrixa, więc zmiana jest zasadna, ale nie jest ani w dispatchu, ani w sekcji ZMIANY/BLOKADY raportu Operatora. Oczekiwana poprawka: udokumentować nowy job w raporcie Operatora (ZMIANY) albo zaktualizować allowlistę w dispatchu/raporcie, z uzasadnieniem.
2. Naruszenie K4 („nowy kod po angielsku”): nowe komunikaty w nowym kodzie są po polsku, m.in. tools/ignorowane-testy.mjs:400 `'ignorowane-testy: --grupa wymaga klucza grupy (patrz --grupy)'` oraz tools/ignorowane-testy.mjs:601 `ignorowane-testy: blad: nie mozna wczytac ${WORKFLOW_PLIK}...` (nowa linia w straznik, wzór skopiowany z istniejącego komunikatu w linii 577). Oczekiwana poprawka: angielskie komunikaty, np. `ignorowane-testy: --grupa needs a group key (see --grupy)` i `ignorowane-testy: error: cannot read ${WORKFLOW_PLIK}: ...`; istniejący komunikat z linii 577 pozostaje bez zmian (nie jest nowy).
3. Ustalenie informacyjne (bez poprawki wymaganej): koszt. Operator szacuje +30–40 min runnera (4 dodatkowe konfiguracje + job plan); to szacunek, nie pomiar. Zgodne z K2 („koszt opisany z szacunkiem minut”). Brak działania.

defenseNeeded: true (ustalenia 1 i 2 do obrony przed Final Control; ustalenie 3 bez działania).
