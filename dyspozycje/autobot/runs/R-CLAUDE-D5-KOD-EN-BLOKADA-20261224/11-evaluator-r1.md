# 11 Evaluator r1 — R-CLAUDE-D5-KOD-EN-BLOKADA-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-BLOKADA-20261224
GOAL: nowa linia kodu lub komentarza po polsku czerwieni CI, a działy nie dostają fałszywych blokad (linie wniesione scaleniem i linie z gałęzi kandydata nie są liczone autorowi scalenia).
ZMIANY/COMMIT: ocenianym commitem jest `a2cc6d72f651cbffd6cf0e473e08c06b98f19e84` (gałąź `claude-wip/d5-kod-en-blokada`, baza `847785fa1e6cbad20c8649ee865178090e9454c8`). Diff względem bazy mieści się w allowliście: `.github/workflows/code-language.yml`, `tools/bramki-przed-push.map.json`, `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`, `tools/i18n/kod-en-dopuszczenia.tsv` (nowy, tylko nagłówek), `runs/R-CLAUDE-D5-KOD-EN-BLOKADA-20261224/00-dispatch.md` i `10-operator-r1.md`. Brak zmian w `gra/`, `DZIALY.md`, kodzie działów i `WERSJE.md`. Evaluator nie zmieniał kodu i nie commitował. Worktree ewaluatora (detached przy a2cc6d72) usunięty.

TESTY (wykonane we własnym worktree przy a2cc6d72):
- `node --test tools/i18n/check-new-code-en.test.mjs`: 66/66 zielone.
- `node --test tools/bramki-przed-push.test.mjs`: 44/44 zielone.
- `node --test tools/cargo-locked-check.test.mjs`: 18/18; `node tools/cargo-locked-check.mjs`: naruszeń=0.
- `actionlint -no-color`: OK. `git diff --check 847785fa..a2cc6d72`: czysto.
- Cargo: nie uruchamiano (zmiany nie dotykają Rust); `CARGO_TARGET_DIR` nie powstał.
- Ręczna weryfikacja B5 na drzewie a2cc6d72 (ścieżki w zakresie: rust-port, src-tauri, tools, .github; 2206 plików, 17 440 linii bez polskich diakrytyków dopasowanych przez regułę słów bez diakrytyków):
  - 491 z 17 440 dopasowań (2,8 %) wynika wyłącznie z angielskich słów: `brake*` (np. `BrakePhaseInput`, `brake_power_army`, `diplomacy_tick_war_brake`), `armies`/`enemy_armies`, `linearMipmapLinear` (dopasowanie `armi` przez granicę słów) i `bitwise`.
  - Próbka 160 trafień B5 z raportu Operatora (0 pomyłek) nie odzwierciedla tego rozkładu; raport podaje „0 pomyłek” jako fakt, a nie wynik próbki.
- Demonstracja na tymczasowym repozytorium (poza worktree): commit wyłącznie angielski `tools/brake.mjs` z liniami `// Brake power is computed per army, see the linear interpolation below.`, `export const brakePowerArmy = (armies) => armies * 2;`, `export const bitwiseMask = 0xff;` → `check-new-code-en.mjs --base <rodzic> --mode error` daje 3 trafienia i exit 1. Komentarz po angielsku jest blokowany jako „komentarz”, a kod jako „kod”; znacznik `i18n-allow` na komentarzu jest ignorowany z definicji.
- B7 (ten sam wynik lokalnie i w CI), demonstracja na tymczasowym repozytorium: gałąź `dev` odcięta od `wip` (commit wip z polskim komentarzem, już lintowanym na wip), bez scalenia:
  - lokalnie, polecenie z mapy (`--mode error --base <merge-base z main>`, bez kandydatów): exit 1, 1 trafienie (commit wip liczony jako własny);
  - w CI, nowa gałąź (zerowa baza, fallback `main`, kandydat `refs/heads/wip`, `--own-branch dev`): exit 0, 0 trafień.
  - Wynik lokalny i w CI różni się dla tego samego commitu. Mapa sama to opisuje w `rozbieznosci`, ale raport Operatora oznacza B7 jako spełnione.

BLOKADY: brak blokad technicznych. Dwa ustalenia merytoryczne (poniżej) są wadami w zakresie tematu, więc werdykt to FAIL.

KRYTERIA KOŃCA (ocena Evaluatora):
- B1: spełnione w kodzie i testach. Testy „B1 dev merges wip”, „B1 orchestrator merges a feature branch” oraz „net diff” są zielone. Przypadek „dev scala wip” i „orkiestrator scala gałąź do wip” jest pokryty testami na tymczasowych repozytoriach. Znana luka (ręczne rozwiązanie konfliktu w węźle scalenia) jest opisana w nagłówku skryptu.
- B2: spełnione (komentarze i nazwy testów blokują; literały i komunikaty dopuszczane znacznikiem lub wpisem z powodem; wpis bez powodu → exit 2).
- B3: spełnione (komunikat po polsku: plik, linia, słowo, poprawka, dopuszczenie).
- B4: zero trafień w zakresach NAJPIERW jest prawdziwe, ale nie dowodzi braku fałszywych blokad (patrz ustalenie 1).
- B5: NIE SPEŁNIONE w obecnej postaci (ustalenie 1). Pomiar w raporcie („0 pomyłek”) jest błędny; reguła blokuje angielski kod i komentarze.
- B6: spełnione (`describeFailure` daje „awaria kontroli, to nie wina kodu”; test B6).
- B7: NIE SPEŁNIONE (ustalenie 2).
- B8: spełnione (trzy zdania w raporcie Operatora).
- B9: NIE WYKONANO (poprawnie, bez CI).

ZNALEZIONE USTALENIA (do naprawy przez Operatora, ta sama ID i gałąź):
1. `tools/i18n/check-new-code-en.mjs:124` (regex `UNACCENTED_POLISH`, także `:125` `isPolish` i `:634` `polishWordOf`): podciągi bez granic słowa dopasowują angielskie słowa. `brak` trafia w `brake/braking/brakes`, `bitw` w `bitwise`, `armi` w `armies` i w granicy `linear|Mip…`. Skutek: nowy angielski komentarz lub kod z tymi słowami czerwieni CI (exit 1; demonstracja powyżej). Oczekiwana poprawka: dopasowanie na granicy słowa albo wyłączenie wzorców angielskich (np. `brak(?!e|es|ing|er)`, `bitw(?!ise)`, `armi(?!es|mip)` — zgodnie z pomiarem na tokenach, nie na zgadywaniu), z testami, że angielskie linie z `brake`, `bitwise`, `armies`, `linearMipmap` nie są trafieniami (obecny test „B5 unaccented…” w `tools/i18n/check-new-code-en.test.mjs:495-502` sprawdza tylko angielski komentarz bez tych słów). Dodatkowo: poprawić zdanie w raporcie „160/160 polskie, 0 pomyłek” na wynik zmierzony (co najmniej 2,8 % dopasowań w drzewie a2cc6d72 to angielskie słowa), powtórzyć pomiar B5 na zakresach z tabeli oraz podać przykłady linii fałszywych i prawdziwych (nie samą liczbę). Komunikat błędu dla angielskiego tekstu nie powinien mówić „Polskie znaki”, jeśli trafienie pochodzi wyłącznie z angielskiego słowa (po poprawce nie wystąpi).
2. `tools/bramki-przed-push.map.json:21` (polecenie `i18n-kod-en` z `--base {BAZA}`) i `:331-332` (rozbieżność): lokalna bramka nie przekazuje `--base-candidate` ani `--own-branch`, więc daje inny wynik niż CI (`.github/workflows/code-language.yml:68-73`). Demonstracja: ten sam commit na gałęzi odciętej od wip daje exit 1 lokalnie i exit 0 w CI. Kryterium B7 wymaga tego samego wyniku. Oczekiwana poprawka: przekazać w mapie te same kandydatury i nazwę gałęzi (np. `--base-candidate refs/heads/rust-port-wip/civ3-*` oraz `--own-branch <bieżąca gałąź>`) i dodać test w `tools/bramki-przed-push.test.mjs`, który sprawdza zgodność flag CI z mapą; albo — jeśli Operator uzna, że to niemożliwe — zgłosić B7 jako niespełnione do decyzji orkiestratora (DECISION_REQUIRED), a nie jako spełnione.

NASTĘPNY KROK: Operator r2 (ta sama ID i gałąź; raport `10-operator-r2.md`) naprawia ustalenia 1–2 i przepisuje pomiar B5 oraz tabelę z przykładami; potem Evaluator r2 i Final Control. Obrona zgodnie z dispatchem (defenseNeeded=true).

RUNDY: 1/5. Ostatni werdykt: FAIL (ustalenia 1–2).

DEPLOY/PUSH: NIE WYKONANO
