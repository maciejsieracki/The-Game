# 21 Final Control r3 — R-CLAUDE-D5-BRAMKI-SKRYPT-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SKRYPT-20261231
GOAL: Poz. 175: jeden skrypt w tools/ uruchamiający wszystkie lokalne bramki integracji, z czytelnym podsumowaniem i kodem wyjścia (K1 jedno polecenie, K2 podsumowanie i kod wyjścia, K3 testy skryptu).
ZMIANY/COMMIT: brak zmian w tej rundzie (Final Control nie poprawia kodu i nie commituje). Badany stan: fe87f1c8b27a7b769a58764f339deeab016d443c (claude-wip/d5-bskr). Zakres względem merge-base z e96b2cb3ee: 8 plików, wszystkie w allowliście: tools/bramki-przed-push.mjs, tools/bramki-przed-push.test.mjs, 6 plików w dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-SKRYPT-20261231/. Zmian w gra/ brak. git diff --check e96b2cb3ee HEAD: czysto (rc=0).

TESTY:
- node --test tools/bramki-przed-push.test.mjs: 79/79 pass.
- node --test po wszystkich tools/**/*.test.mjs (git ls-files): 878 pass, 0 fail.
- Ten sam zestaw na bazie e96b2cb3ee: 869 pass, 0 fail (czerwień testów narzędzi z Partii 10 nie odtwarza się na bazie w tym środowisku).
- Pełny bieg: CARGO_TARGET_DIR=<scratchpad>/fc-5-BRAMKI-SKRYPT-20261231-r3/.target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0 node tools/bramki-przed-push.mjs --wszystkie --bez-dlugich: real 5m35.9s, user 9m35.3s, sys 26.4s, kod wyjścia 2. Wynik: 32 ZIELONA, 0 CZERWONA, 5 NIE SPRAWDZONO, 14 POMINIETE. Log: <scratchpad>/fc-5-r3-logs/wszystkie-bez-dlugich.log. Cargo target usunięty automatycznie przez skrypt (brak .target po biegu).
- node tools/bramki-przed-push.mjs --plan --wszystkie --bez-dlugich: 51 bramek z mapy, kod 0.

## Tabela kryteriów końca (K1–K3 z dispatchu; allowlista i granice z dispatchu)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: jedno polecenie uruchamia wszystkie bramki (szybkie i długie) | `node tools/bramki-przed-push.mjs --wszystkie --bez-dlugich`: 51 bramek z mapy w planie; 32 ZIELONA, 5 NIE SPRAWDZONO, 14 POMINIETE. Długie bramki uruchamiane bez flagi `--bez-dlugich` (bramki cargo clippy/testy z flagą uruchamiane w tym biegu jako ZIELONA, np. engine-inputs-clippy, view-model-testy). | spełnione z flagą `--wszystkie` (patrz uwaga D-b/K1 niżej) |
| K1: pominięcie długich jawną flagą, widoczne jako POMINIETE | Podsumowanie: `Pominiete jawnie (--bez-dlugich): web-compare-lokalnie, gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, engine-clippy, engine-testy, client-testy, view-model-clippy, client-clippy, i18n-clippy, i18n-testy, renderer-clippy, renderer-testy, src-tauri-clippy` (14); per bramka `[POMINIETE] … real -`. Test `K1 --bez-dlugich` i `K1 runSets` zielone. | spełnione |
| K2: podsumowanie per bramka, status i czas | Linie `  [STATUS] nazwa  real X s` dla każdej bramki (51 linii w biegu); test `K2 summary: every gate line carries its status and wall time` zielony. | spełnione |
| K2: kod wyjścia != 0 przy czerwieni | Test `D5-BSKR: --wszystkie z czerwona bramka daje exit 1` (summarize) zielony; `summarize` z CZERWONA → exitCode 1 (kod linii 330–332). Test na CLI z realnie czerwoną bramką nie istnieje (patrz nota N1). | spełnione w testach jednostkowych |
| K2: kod wyjścia != 0 przy braku narzędzia | Bieg: 5 bramek frontend-v2/testdata z powodem „brak src-tauri/frontend-v2/node_modules” → NIE SPRAWDZONO → kod 2. Testy `B3: missing node_modules is not checked` i `runner: a declared not-checked exit code is NOT CHECKED` zielone. | spełnione |
| K2: kod wyjścia != 0 przy nieuruchomieniu (nigdy fałszywa zieleń) | Bieg: kod 2 z „WYNIK: NIEPELNY”; POMINIETE nigdy nie zielone (test `K2 summary: an explicit skip` zielony); pusta mapa z --wszystkie → kod 2 (test zielony). Domyślne wywołanie bez flagi: patrz D-b. | spełnione dla --wszystkie; rozbieżność w trybie domyślnym do decyzji (D-b) |
| K3: testy skryptu z mutacjami (czerwona bramka, brak narzędzia, pominięcie) | 79/79 w bramki-przed-push.test.mjs; czerwona, brak narzędzia i pominięcie mają testy (summarize i runGate). Mutacje na poziomie CLI nie są w zestawie (N1). | spełnione (z notą N1) |
| K3: tools/**/*.test.mjs zielone | 878/878 pass po pełnym zestawie tools. | spełnione |
| Allowlista: tools/**, katalog runu | 8 zmienionych plików, wszystkie w tools/ lub w katalogu runu. Brak zmian w gra/. | spełnione |
| Granice: brak push/merge/PR/deploy, brak npm run build/dev w gra/ | Final Control nie pushuje, nie merguje, nie tworzy PR; worktree fc usunięte; .target usunięty automatycznie. | spełnione |

Kryteria niemierzalne osobno:
- „Partia 10 przeszła bramki orkiestratora z czerwonym testem narzędzi — wskaż, czemu” (dispatch, opis celu): nie odtworzono czerwieni (baza e96b2cb3ee: 869 pass). Przyczyna nie jest weryfikowalna z kodu; wymagałaby raportu Operatora, którego Final Control nie czyta zgodnie z zakresem zadania. Nie wlicza się do PASS jako zmierzone.

## Ustalenia per zarzut

1. NAPRAW (już w fe87f1c8b2). Stara nazwa „D5-BSKR mutation” nie występuje w drzewie (grep pusty). Bieżąca nazwa `tools/bramki-przed-push.test.mjs:834`: „D5-BSKR: --wszystkie z czerwona bramka daje exit 1 (nie 0, nie 2)”. Test nadal wywołuje tylko summarize, więc nazwa opisuje to, co faktycznie sprawdza.
2. ODDAL. Pełny bieg `--wszystkie --bez-dlugich` powtórzony niezależnie: rc=2, 32 ZIELONA, 0 CZERWONA, 5 NIE SPRAWDZONO, 14 POMINIETE, real 5m35.9s. Zgodne z tezą Operatora r2. Nie wymaga zmiany kodu. Uwaga: 5 NIE SPRAWDZONO to brak node_modules w tym środowisku (uczciwy kod 2, nie zielone).
3. DO DECYZJI CZŁOWIEKA. Nie rozstrzygane tutaj, zgodnie z dispatchem:
   - D-a: `summarize([])` bez `--wszystkie` zwraca 0 (test `K2 summary: ... exit 0 for a change with no gates`). To „brak bramek dla tych zmian”, nie fałszywa zieleń; literalne sformułowanie K2 („nigdy fałszywa zieleń”) wymaga decyzji właściciela.
   - D-b: czy wymagać pełnego `--wszystkie` po zmianach tools/. Powiązane z rozbieżnością K1: domyślne wywołanie bez flagi nie uruchamia długich bramek (NIE URUCHOMIONO, kod 0, gdy są zielone). Literalne K1 („uruchamia wszystkie bramki, pominięcie długich flagą”) sugeruje domyślnie pełny zestaw; kod realizuje to dopiero z `--wszystkie`.
   - D-c: rozszerzenie strażnika K2 o kroki frontend-v2 bez `--pin-dir` (residual N2, poza zakresem poz. 175).
   - Dodatkowa obserwacja do D-b: w `--wszystkie` wpisy „tylko CI” (NIE URUCHOMIONO) dają kod 0 przy zielonych bramkach, z jawnym komunikatem „To nie jest zielony zestaw pelny”. Też do decyzji właściciela.

## Noty (nie blokują)

- N1: test CZERWONA sprawdza summarize, nie CLI; brak testu mutacji przez `main` z realnie czerwoną bramką. Nie blokuje integracji.
- Pozostałe zielone bramki w biegu: 32 bramki łącznie z bridge-contract-engine (228.9 s). Czasy w tabeli wykonania; porównania czasów nie były celem tej rundy.

## Werdykt

PASS-WITH-NOTES. defenseNeeded=false. Brak ustaleń do naprawy przed integracją: zarzut 1 już naprawiony, zarzut 2 potwierdzony, zarzut 3 to decyzje właściciela, nie wady kodu. Kryteria K1–K3 zmierzone na fe87f1c8b2 i spełnione w zakresie zdefiniowanym przez flagę `--wszystkie`; rozbieżność trybu domyślnego (D-b) wymaga decyzji właściciela przed uznaniem K1 w literalnym sensie.

NASTĘPNY KROK: decyzja właściciela D-a, D-b, D-c; następnie integracja przez orkiestratora (bez push przez tę rolę).
DEPLOY/PUSH: NIE WYKONANO
