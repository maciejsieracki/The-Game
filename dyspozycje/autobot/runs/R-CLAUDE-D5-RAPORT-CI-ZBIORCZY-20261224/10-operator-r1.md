STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224
GOAL: Jeden dokument stanu CI portu Rust, w którym każda liczba pochodzi z odczytanego przebiegu, oraz narzędzie, które odświeża liczby jednym poleceniem.
ZMIANY/COMMIT: Gałąź claude-wip/d5-raport-ci, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-raport-ci. Commity (od bazy a622add18):
  - c5b48e2e5 „D5 raport-ci: narzędzie tools/ci-raport.mjs i stan CI gałęzi rust-port-wip”
  - 5528435a6 „D5 raport-ci: nazwy testów i komentarz po angielsku”
  - Ten raport jest w commicie następnym po 5528435a6; SHA końcowego commita jest w polu commit wyniku StructuredOutput (SHA nie może być zapisany w pliku, który sam jest częścią tego commita).
  Allowlista (zgodna z dispatch): tools/ci-raport.mjs, tools/ci-raport.test.mjs, tools/ci-raport-fixtures/runs.json, tools/ci-raport-fixtures/jobs.json (oczyszczone: bez pól autorów, e-maili i nazw runnerów), dyspozycje/autobot/workflow/STAN-CI.md, dyspozycje/autobot/runs/R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224/ (ci-raport-wynik-337.md, 10-operator-r1.md). Bez zmian w workflow, kodzie silnika, rejestrze i gra/. Nie dotknięto innych worktree.
  Atrybucja commitów: Co-Authored-By i Claude-Session zgodnie z instrukcją atrybucji sesji (Claude Haiku 5.5), a nie generycznym wierszem z dispatch.
TESTY:
  - K2: `node --test tools/ci-raport.test.mjs`: 20 testów, 20 zielonych, 0 czerwonych (bez sieci, na fixtures).
  - Mutacje (kopia pliku, przywrócono, cmp potwierdził identyczność): (1) czas anulowanych jobów wliczony do mediany → 2 testy czerwone; (2) pominięcie czasu joba → 2 testy czerwone. Test wychwytuje oba błędy.
  - K1, live, odczyt tylko GET: `node tools/ci-raport.mjs rust-port-wip/civ3-claude-20261220 --runs 337`: 337 przebiegów (od 2026-12-20T09:40:49Z do 2026-12-24T04:34:11Z), 336 zakończonych, 1 w toku (pominięty). Wyniki przebiegów: zielone 170, czerwone 112, anulowane 54. Wynik zapisany: runs/.../ci-raport-wynik-337.md.
  - K3: STAN-CI.md ma (a) tabelę z narzędzia z datą odczytu, (b) opis każdego z 11 workflow z paths/on, (c) 112 czerwonych przebiegów z numerem (nr w workflow i id runu), krokiem, kodem przyczyny z logu, statusem naprawy i czym (gdzie ustalone w git), przyczyny nieustalone opisane słowami, (d) koszt minut Linux 90.8 min i Windows 71.6 min jako SZACUNEK (nie pomiar pusha), (e) propozycje skrócenia bez wdrażania.
  - K4: liczby w STAN-CI pochodzą z wyniku narzędzia (runs/.../ci-raport-wynik-337.md) albo z przebiegów wymienionych z id i nr; kody przyczyn z logów jobów (pobrane endpointem logów, tylko odczyt).
  - K5: jedno polecenie na górze STAN-CI.md.
  - K6: przebieg CI po pushu przez dział: NIE WYKONANO (nie uruchomiono rerunów, nie dodano komentarzy).
  - Bramka `node tools/i18n/check-new-code-en.mjs --base a622add18bbcbc5e5ff925ee5d8f6b949bfe4869`: przed zmianą 0 trafień (rc 0); po zmianach 19 trafień w trybie warn (rc 0). Wszystkie 19 to polskie napisy wyniku narzędzia (raport jest po polsku z założenia) i asercje na nich. Komentarze i nazwy testów są po angielsku.
  - `git diff --check a622add18..HEAD`: rc 0, bez uwag.
  - Pomiar PRZED: brak tools/ci-raport.mjs i STAN-CI.md. Surowy odczyt 4 stron przebiegów przez gh api: real 5.47 s, user 0.25 s, sys 0.09 s. Bramka English (przed): 0 trafień.
  - Pomiar PO: narzędzie --runs 20: real 12.6 s, user 0.79 s, sys 0.40 s. Narzędzie --runs 337: real 3 min 42.7 s, user 14.9 s, sys 6.4 s. Bramka English (po): 19 trafień warn. Warunki współdzielone (4 rdzenie, inne tematy równolegle), więc porównanie jest orientacyjne.
BLOKADY:
  - 4 logi jobów zwróciły HTTP 404 (joby 156438121271, 156429039523, 156424719993, 156360558191; przebiegi 843–850, Rust engine). Przyczyna nieustalona (kod C11).
  - 36 czerwonych przebiegów workflow „.github/workflows/rust-renderer.yml” (nazwa = ścieżka) ma zero jobów i brak logu. Przyczyna nieustalona (kod C10). Nie sprawdzono, czy to błąd pliku workflow w tamtym SHA.
  - „Naprawiona” w STAN-CI oznacza tylko: późniejszy zielony przebieg tego samego joba w próbie, z podaniem przebiegu i SHA. To nie jest dowód, co naprawiło problem. Czym naprawiono ustalono tylko dla: C2 (pole sort_center dodane w 7ecb8c18f, zielony przebieg 257 zawiera ten commit) oraz krok C6 (dodany w 7848400e9; nie sprawdzono, co zmieniono w kroku). Dla C1 (tabela Unicode) i reszty — nieustalone.
  - Próba obejmuje całą historię gałęzi: najstarszy przebieg w próbie to 2026-12-20T09:40:49Z, a zapytanie z `created=<2026-12-20T09:40:49Z` zwraca `total_count` 0 (odczyt kontrolny 2026-12-24, `runs/R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224/ci-odczyt-kontrolny-historia-2026-12-24.md`). Okno 7 dni jest więc pokryte w całości, a lista czerwonych (112 wśród zakończonych) jest kompletna dla gałęzi na chwilę odczytu 2026-12-24T05:43:08Z. Dopisek rundy 2 (zarzut FC 4): przebieg 51510160188 (nr 1010, Rust engine) był w tym odczycie w toku, więc został pominięty i nie ma go na liście. W odczycie kontrolnym z 2026-12-24T06:36Z gałąź ma 347 przebiegów i 114 czerwonych (odczyt zapisany w pliku kontrolnym). Gałąź ma 4 dni historii, nie ma starszych dni do czytania.
  - `gh auth status` zgłasza „GH_TOKEN invalid”, a mimo to `gh api` odczytuje dane. Nie badano przyczyny; odczyty działały.
  - Koszt minut jest szacunkiem (mediana kosztu przebiegu każdego workflow, suma po workflow). Nie jest to koszt jednego pusha, bo zakres uruchomień zależy od paths.
  - Brak decyzji wymaganej. Propozycje w (e) to propozycje; zmiana zakresu testów lub progów wymagałaby decyzji właściciela.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (runs/.../11-evaluator-r1.md) sprawdza K1–K6 i bramki z tego raportu oraz dane w STAN-CI względem runs/.../ci-raport-wynik-337.md; Final Control po Evaluatorze. Integracja i READY_FOR_DEPLOY poza tym etapem.
DEPLOY/PUSH: NIE WYKONANO
