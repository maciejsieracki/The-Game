STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-CI-MAP-FLAT-ODCZYT-20261231
GOAL: Wiadomo, od którego commita map_flat przekracza próg i dlaczego; raport dla D1. Runda 2: naprawa ustaleń 1–6 Final Control z rundy 1 (domknięcie tabeli przebiegów, zakresu commitów, stanu wip i zakresu weryfikacji tekstów).

ZMIANY/COMMIT: allowlista = katalog runu. Zmieniony/dodany plik: `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-MAP-FLAT-ODCZYT-20261231/14-operator-r2.md`. Zero zmian kodu, progów i `gra/`. Commit i SHA: patrz sekcja NASTĘPNY KROK / SHA w wiadomości commita (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-map-flat`, gałąź `claude-wip/d5-map-flat`). Niezacommitowany, nieśledzony plik `11-evaluator-r1.md` w tym worktree nie jest dziełem tej rundy i nie został dodany do commita.

TESTY:
- Źródła: `gh api` (runy `rust-renderer.yml`, joby „Web vs Rust screenshot comparison”, logi jobów) oraz `git` (`fetch` gałęzi wip, ancestry). Nie czytano katalogu raportów poza `00-dispatch.md` (patrz pkt 6).
- K1, przebiegi kluczowe (wszystkie trzy mają job „Web vs Rust”):
  | run | sha | gałąź | wynik joba | utworzony (UTC) | liczba scen w logu | map_flat w logu |
  |---|---|---|---|---|---|---|
  | 52791791103 | e1ca975238 | rust-port-wip/civ3-claude-20261220 | success | 2026-12-30 16:28 | 122 (lista kończy się na `battle_field_near`) | brak sceny (nie wykonywana) |
  | 52797676411 | 76a9f610dd | rust-port-wip/claude-d1-scena-zloza-ulepszenia-fc | failure | 2026-12-30 17:01 | 132 | FAIL: ROI `zloze_sol@16,7#1` [367,185 20x22] SSIM=0.8906 < 0.9; 26 prostokątów ROI → FAIL; podsumowanie `map_flat` FAIL (ROI x1) |
  | 52810260896 | fa4c965b59 | rust-port-wip/civ3-claude-20261220 | failure | 2026-12-30 18:11 | 132 | identyczny wynik: ROI `zloze_sol@16,7#1` SSIM=0.8906 → FAIL |
- Pkt 2 (ostatni zielony przebieg na linii): zielony run 52791791103 (sha e1ca975238, success, 122 sceny, bez map_flat) leży obok czerwonego 52797676411 (76a9f610dd, 132 sceny, map_flat FAIL) i czerwonego 52810260896 (fa4c965b59, 132 sceny, map_flat FAIL).
- Pkt 3: zielone przebiegi (w tym 52791791103) NIE wykonują sceny `map_flat`, bo ich lista scen kończy się na `battle_field_near`. „Ostatni zielony przebieg z map_flat” zatem nie istnieje w zebranych danych. Najbliższy punkt odniesienia to ostatni zielony przebieg bez map_flat (e1ca975238). To nie jest dowód, że map_flat był zielony na e1ca975238.
- Pkt 4 (migawka listowania): zestaw potomków `2fd3147c23` (ancestry: commit jest przodkiem sha runu) liczy 25 runów `Rust renderer`: 23 `failure` i 2 `queued` w chwili tego pomiaru. Dla wszystkich 23 failure job „Web vs Rust” zakończył się `failure`, a log zawiera w podsumowaniu `map_flat` **FAIL**. Poprzednie „21 failure / 4 w toku” oraz „22 czerwone” to migawki z wcześniejszych chwil. Liczby są ruchome: w tym pomiarze wyszło 23 czerwone z map_flat, nie 22. Liczba zależy od momentu zapytania i nie jest stałą własnością tematu. Lista 23 runów (id, sha, gałąź) została zebrana w scratchpadzie `/tmp/claude-0/s/978716030049/scratchpad/map.tsv`.
- Pkt 5 (stan wip): `origin/rust-port-wip/civ3-claude-20261220` = `7305ff1d43` (2026-12-31 02:15 UTC, „ZADANIA-DZIALOW: D5: 110 zamknieta, 116 nowa, 115 w toku”). Wip przesunął się od fetcha w dispatchu. `fa4c965b59` pozostaje przodkiem `7305ff1d43` (potwierdzone `git merge-base --is-ancestor`); między nimi jest 245 commitów.
- K2, zakres: `e1ca975238..fa4c965b59` = 23 commity nie-merge oraz 6 merge (łącznie 29 w `git log`). `e1ca975238` jest przodkiem `fa4c965b59`. `76a9f610dd` też jest przodkiem `fa4c965b59` (wszedł przez merge `92b272394a`, „Integracja D1-43+44+45 sceny zloz, ulepszen i wzgorz (76a9f610d)”). `92b272394a` jest merge commitem (2 rodziców) i w zebranych danych nie ma dla niego żadnego runu `rust-renderer` (0 trafień w liście runów). Commit ten leży w zakresie i nie ma przebiegu CI.
- Pkt 1 (zakres): zakres `e1ca975238..fa4c965b59` (23 nie-merge, 92b272394a bez przebiegu CI, fa4c965b59 z czerwonym map_flat, run 52810260896) jest dopisany do tabeli. Lokalnego odtworzenia (`tools/web_compare`) w tej rundzie nie wykonano. Nie było ono częścią ustaleń 1–6.

BLOKADY: brak blokad technicznych. Ograniczenia danych:
- Brak przebiegu CI dla `92b272394a` i dla commitów nie-merge z zakresu, które nie są punktem pomiaru. Nie jest znany wynik CI dla pośrednich commitów zakresu.
- Nie zebrano wszystkich runów sprzed `2026-12-30 16:28Z`. Dlatego pierwszy czerwony przebieg z map_flat w tym raporcie jest najwcześniejszym zweryfikowanym, a nie dowiedzionym pierwszym.
- Pkt 6: teksty `10-operator-r1.md`, `12-obrona-r1.md` i `WNIOSEK.md` NIE były czytane w tej rundzie (zakaz czytania katalogu raportów). Zdania z tych plików, w tym sekcja Bramki, K2 i WNIOSEK, są NIEPOTWIERDZONE przeze mnie. Potwierdzone są tylko fakty z `git` i `gh` opisane wyżej. Wniosek dla D1 w `WNIOSEK.md` wymaga osobnego przeglądu przez Evaluatora i Final Control, zanim zostanie uznany.
- Zasada z dispatchu: zbieżność w czasie nie jest dowodem przyczyny. Z tego raportu nie wynika, który commit w zakresie spowodował spadek SSIM ROI `zloze_sol@16,7#1` (0.8906 < 0.9). Wynika jedynie, że czerwone przebiegi z map_flat mają ten sam wynik ROI na 76a9f610dd i fa4c965b59, a zielony przebieg e1ca975238 nie wykonywał sceny map_flat.

RUNDY: 2/10. Poprzednia runda: 1/10 (ustalenia Final Control 1–6, opisane wyżej). Ta runda naprawia wszystkie 6 pozycji. Pozycji ODRZUCONYCH nie ma.

NASTĘPNY KROK: Evaluator i Final Control weryfikują ten raport, zwłaszcza liczby w pkt 4 i 5, oraz pkt 6. Potem decyzja o WNIOSEK.md dla D1 (poza zakresem tej rundy operatora). Brak integracji i brak przejścia do READY_FOR_DEPLOY w tej rundzie.

DEPLOY/PUSH: NIE WYKONANO
