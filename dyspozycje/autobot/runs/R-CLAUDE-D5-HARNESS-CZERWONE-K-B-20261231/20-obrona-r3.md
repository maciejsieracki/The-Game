STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145 (runda 3, Obrona): czerwone harnessy K-series z wyjątków dom-harness bez wyjątku w CI; różnice z pinem 9b019a7d8 tylko po jawnej tabeli odstępstw wskazującej rejestr/test (plik:linia); mutacje czerwieni; tools/*.test.mjs 0 fail. Cel NIE osiągnięty w tej rundzie: 2 z 7 harnessów zamknięte, 5 nadal czerwonych poza CI.

ZMIANY/COMMIT:
  Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-hkb, gałąź claude-wip/d5-hkb.
  Commit: c7bac978d33a0bee2665db49d5ca373d3b3cd2a6 (nad aec9b10205; bez przepisywania historii; bez push).
  Pliki (allowlista: tools/**, .github/workflows/frontend-v2.yml, katalog runu):
    - src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs (NOWY): tabela ODSTEPSTWA (pin -> port, klucz rejestru, loc), sprawdzTabele (pin = webValue, port = value rejestru tools/i18n-web-divergence.json), applyOdstepstwa, martweWpisy.
    - src-tauri/frontend-v2/tools/dom-harness/run-k06b-units.mjs: import; linia ~409 a = applyOdstepstwa(...); zbiór odsUzyte; martwe wpisy = FAIL.
    - src-tauri/frontend-v2/tools/dom-harness/run-k09a-pin.mjs: import; porównanie portOut === pinOutOds; martwe wpisy = FAIL.
    - src-tauri/frontend-v2/tools/k-odstepstwa.test.mjs (NOWY): 5 testów zgodności tabeli z rejestrem.
    - .github/workflows/frontend-v2.yml: krok "K-series harnesses B" + 2 linie: run-k06b-units --pin-dir, run-k09a-pin --pin-dir (po run-k07a-units).
    - src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json: usunięte wpisy run-k06b-units.mjs i run-k09a-pin.mjs (EXIT 0 z tabelą); 5 pozostałych wpisów (k07b, k08d-handel, k08d-wealth, k08e, k08c-praca) ma przepisane przyczyny na stan aktualny (commit B cofnięty w aec9b10205; tabela jeszcze nie istnieje; wpis do usunięcia po EXIT 0).
  Brak zmian w gra/, src-tauri/frontend-v2/src, locales/. Brak push, merge, PR, deployu. Cargo i Tauri nie uruchamiano (brak katalogu .target do usunięcia).

TESTY (po zmianach, worktree c7bac978d3):
  - node --test tools/*.test.mjs: tests 220, pass 215, fail 0. node --test tools/k-odstepstwa.test.mjs: 5 pass, 0 fail.
  - node tools/check-dom-harness-ci.mjs: ok; harness files reached from CI: 48; run-*.mjs poza CI z wpisem: 31. node --test tools/check-dom-harness-ci.test.mjs: 22 pass, 0 fail.
  - npm run check: EXIT 0. npm run test:i18n: EXIT 0. npx tsc --noEmit: EXIT 0.
  - actionlint .github/workflows/frontend-v2.yml: EXIT 0. git diff --check: EXIT 0.
  - Harnessy wpięte w CI (17 kroków, pin 9b019a7d8 = repin-ui3-9b019a7d): wszystkie EXIT 0, w tym run-k06b-units (--pin-dir; 28 porównań, 0 diffs, wcześniej 4 diffs) i run-k09a-pin (73/73 zgodnych, wcześniej 72/73).
  - Mutacje (run-k09a-pin, kopia pliku przywracana, git status czysty po przywróceniu):
      M1 poza tabelą: w src/ui/cityPanel/k09a-tabs.ts:101 klasa 'muted' -> 'muted x-mut' -> EXIT 1, 1 FAIL (czerwień).
      M2 w tabeli: w tools/i18n-web-divergence.json wartość k09a-tabs-podzial-pracy-niedostepny-brak zmieniona na „(silnik jeszcze nie obsługuje).” -> EXIT 2, komunikat „Tabela odstępstw rozjechana: ... port ≠ value rejestru” (czerwień przez walidację tabeli, nie przez porównanie wyjścia).
    Nie wykonano mutacji dla run-k06b-units (czerwień poza tabelą i w tabeli) — do zrobienia.
  - Pomiar wykonany w tej rundzie przed zmianami (pin 9b019a7d8, wyjścia w scratchpad/hkb/o-*.log): k08d-handel-pin 6 FAIL, k08c-praca-pin 5 FAIL, k08d-wealth-pin 8 FAIL, k08e-pin 13 FAIL (w logu, a nie 14 jak w raporcie operatora r3 — liczba do potwierdzenia).

RÓŻNICE Z PINEM (stan po r3, 5 harnessów nadal czerwone poza CI):
  - run-k07b-units: 1/353 (renderSpoleczenstwo [bunt], port src/ui/cityPanel/k07b-p1.ts; rejestr k07b-p1-grozi-bunt-revoltgraceremai-tu). Odmiana „N tur” wymaga selektora liczebnika w tabeli — nie zrobione.
  - run-k08d-handel-pin: 6 FAIL (src/ui/cityPanel/k08d-handel.ts:53). Brak tabeli.
  - run-k08d-wealth-pin: 8 FAIL (src/ui/cityPanel/k08d-wealth.ts:80). Brak tabeli.
  - run-k08e-pin: 13 FAIL (src/ui/cityPanel/k08e-magazyn.ts:84, :357; k08e-karty-a/b.ts). „+undefined pierścieni” (kultura.full) jest błędem webu i NIE MA wpisu w rejestrze — do decyzji (patrz odpowiedź 3 / DO DECYZJI).
  - run-k08c-praca-pin: 5 FAIL (src/ui/cityPanel/k08c-praca.ts:28); exec.top.noMap i exec.top.sumCities bez wpisu w rejestrze.
  - run-k06b-units: zamknięte tabelą (3 wpisy). Uwaga: w buildOkolicaDetailCard (log@29) harness rzuca TypeError „reading 'trim'” po OBU stronach (errPin = errV2), więc karta okolicy nie jest porównywana w pełni — luka w harnessie, nie naprawiona.

BLOKADY:
  1. Pięć harnessów (k07b, k08d-handel, k08d-wealth, k08e, k08c-praca) nadal bez tabeli odstępstw i czerwone poza CI.
  2. Mutacje k08c-literals: --batch owned (21 przeżyłych: k08b-owned.ts:34,37,39,52,64,69,71,78,80,85,94,95; k08b-purchase.ts:40,41,51,53,67,73,76,79,82) nie zbadane indywidualnie; --batch praca (baseline 20/25) nie naprawiony, batch nie zmierzony.
  3. Mutacje tekstu tabeli i spoza tabeli dla 5 pozostałych harnessów: nie wykonano.
  4. Harnessy K-series 15 pozostałych w CI są EXIT 0 — bez zmian.
  5. Trailer commitu: dispatch podawał „Co-Authored-By: Claude <noreply@anthropic.com>”; zastosowano trailer z atrybucji sesji (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>) oraz Claude-Session. Do potwierdzenia przez orkiestratora.

ODPOWIEDZI NA ZARZUTY EWALUATORA (19-evaluator-r3.md, findings 1–5):
  1. PRZYJMUJĘ (częściowo). Wykonane: tabela jawna i sprawdzana względem rejestru dla k06b-units (3 wpisy: k06b-garnizon-prawpct-do-100-cap, k06b-garnizon-brak-hooka-silnika, k06b-garnizon-auto-przydzial-pol-assignworke; loc: src/ui/cityPanel/k06b-garnizon.ts log@13/@6/@29) i k09a-pin (1 wpis: k09a-tabs-podzial-pracy-niedostepny-brak; src/ui/cityPanel/k09a-tabs.ts / k09a-paint.ts:141). Dowód: run-k06b-units EXIT 0 (0 diffs), run-k09a-pin 73/73. Nie wykonane: k07b (selektor liczebnika), k08d-handel, k08d-wealth, k08e (wraz z decyzją o „+undefined”), k08c-praca (wraz z top.* bez rejestru).
  2. PRZYJMUJĘ (częściowo). Wpisy k06b-units i k09a-pin usunięte z tools/dom-harness-ci-exceptions.json po EXIT 0 z tabelą (dowód: plik JSON, 31 wpisów zamiast 33; check-dom-harness-ci ok). Pozostałe 5 wpisów: reason przepisany (dowód: grep „a9437b6658” w pliku = 5 trafień, każdy z opisem „cofnięto w r3”; brak odsyłania do „osobnego commita” jako oczekującego wpięcia). Usunięcie 5 wpisów czeka na EXIT 0 z tabelą.
  3. PRZYJMUJĘ (częściowo). Wpięte w .github/workflows/frontend-v2.yml (krok „K-series harnesses B”): run-k06b-units i run-k09a-pin (po run-k07a-units). actionlint EXIT 0. Mutacje czerwieni: k09a M1 (poza tabelą) EXIT 1; k09a M2 (w tabeli) EXIT 2 przez walidację. Pozostałe 5 harnessów nie wpięte; mutacja k06b nie wykonana.
  4. PRZYJMUJĘ — NIE NAPRAWIONE w tej rundzie. Batch owned: 21 przeżyłych bez uzasadnienia per mutant (brak zmian w mutate-k08c-literals.mjs i harnessie). Batch praca: baseline 20/25 nie naprawiony. Do następnej rundy.
  5. PRZYJMUJĘ (częściowo). Wykonano: node --test tools/*.test.mjs (0 fail), 17 wpiętych K-series EXIT 0, npm run check EXIT 0, npm run test:i18n EXIT 0, npx tsc --noEmit EXIT 0, actionlint EXIT 0, git diff --check EXIT 0. Nie wykonano: uruchomienie wszystkich mutacji (pkt 3/4 wyżej).

DO DECYZJI CZŁOWIEKA:
  - k08e kultura.full: pin wypisuje „+undefined pierścieni” (błąd webu, pin 9b019a7d8). Rejestr odstępstw nie zawiera tego przypadku. Dwie możliwości: (a) dopisać wpis do rejestru (właściciel decyduje, czy błąd webu jest odstępstwem, czy ma być naprawiony po stronie webu); (b) zostawić czerwone z opisem. Wytwór sam tego nie rozstrzyga — nie wpisano do tabeli.

RUNDY: 3/10 (ta runda: Obrona r3; limit 10 nieprzekroczony)
NASTĘPNY KROK: Operator r4 (ten sam ID, ta sama gałąź): (a) tabele dla k07b (z selektorem liczebnika), k08d-handel, k08d-wealth, k08c-praca (w tym top.* po ustaleniu rejestru) i k08e (po decyzji o „+undefined”); (b) mutacje tekstu tabeli i spoza tabeli dla każdego wpiętego harnessu, w tym k06b; (c) mutate-k08c-literals: uzasadnienie 21 przeżyłych (owned) i naprawa baseline praca 20/25; (d) usunąć wpisy z exceptions dopiero po EXIT 0; (e) ponownie bramki z K3. Orkiestrator nie integruje; READY_FOR_DEPLOY nie wystawiony.
DEPLOY/PUSH: NIE WYKONANO
