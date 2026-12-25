# 11-evaluator-r1 — R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225
GOAL: Strona przebiegu na GitHubie pokazuje jedną czytelną tabelę wszystkich scen web_compare z wynikiem medium i high, także gdy krok porównania jest czerwony.
ZMIANY/COMMIT: Oceniany commit 3940e4a1016f3407c688ac3617832be9df4459ea (gałąź claude-wip/d5-podsumowanie, baza bb0db3cbdd55e58ec0e683d7a8e900f264cf788c). Diff względem bazy: 6 plików, wszystkie w allowliście dispatchu:
  - M .github/workflows/rust-renderer.yml (+12, 0 usunięć; ścieżki wyzwalaczy + krok "Web compare summary" z `if: success() || failure()`, `working-directory: .`)
  - M tools/bramki-przed-push.map.json (dwie bramki, reguła, wpis w `lokalne`)
  - A tools/web-compare-podsumowanie.mjs (242 linie)
  - A tools/web-compare-podsumowanie.test.mjs (16 testów)
  - A dyspozycje/autobot/runs/R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225/00-dispatch.md oraz 10-operator-r1.md (katalog runu)
  Poza allowlistą: nic. Brak zmian w gra/, compare.mjs, run.sh, kodzie renderera, check-web-compare-high.mjs.
TESTY:
  - `node --test tools/web-compare-podsumowanie.test.mjs`: 16/16 zielone.
  - `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 354/354 (zgodnie z raportem Operatora).
  - `node --test tools/bramki-przed-push.test.mjs`: 63/63.
  - `node --test tools/check-web-compare-high.test.mjs`: 21/21; `node tools/check-web-compare-high.mjs`: 57 scen w SCENES, 57 w kroku high, 0 wyjątków, exit 0.
  - `node tools/rust-testy-po-lint.mjs`: jobs=28 test-steps-after-lint=11 violations=0.
  - `actionlint` na `.github/workflows/*.yml`: exit 0.
  - `git diff --check bb0db3cb..3940e4a1`: czysto.
  - `node tools/i18n/check-new-code-en.mjs --mode error --base bb0db3cb...`: 0 hit(s), 566 linii w 3 plikach, exit 0.
  - Mutacje na kopii skryptu (oryginał przywrócony i porównany cmp, git status czysty):
    * M1: werdykt ignoruje brakujące sceny i nieznane listy (`!section.expectedKnown`, `noData`) → 5 testów czerwonych.
    * M2: wiersz "no data" bez pogrubienia → 2 testy czerwone.
    * M3: usunięte sortowanie czerwonych przed zielonymi (`group = 0`) → 4 testy czerwone.
    * Kontrola (równoważna zmiana) → 16/16 zielone.
  - Prawdziwe dane (patrz "Dane" niżej): zbiór R-CLAUDE-R3D-WYBRZEZE-PIANA-20261223 (medium 26 plików, high 26 plików), pełny przebieg skryptu, exit 0, 8543 B Markdownu, 31 "no data" w każdej jakości, 1 FAIL (high/animals), werdykt RED. Niezależne sprawdzenie w Pythonie (`python3 -I`, surowe JSON): wartości MAE, BAD%, SSIM i najgorszy ROI każdego wiersza zgadzają się z tabelą, liczby scen i wierszy 57+57 zgodne, lista oczekiwana medium = high = 57 scen. Jedyna "niezgodność" w mojej kontroli była błędem mojego porównania (statusu "**FAIL** (ROI x1)"); wynik skryptu jest poprawny (animal@10,8 SSIM 0.8597 < 0.90, pass=false).
  - Odtworzenie próbki Operatora (sekcja S6): 10 plików z R-CLAUDE-R3D-SCENA-STREFY-20261223 i R-CLAUDE-R3D-CUDA-MODELE-ROI-20261223 → summary `medium: 57 scenes, 0 red, 53 no data | high: 57 scenes, 0 red, 50 no data | worst: high/wonders (SSIM 0.9828) | verdict: INCOMPLETE (not green)` oraz wartości wierszy (np. wonders high 0.65 / 0.04 / 0.9828 / wonder@10,10 0.9348) zgodne z raportem.
  - Pomiar czasu (sekcja "Pomiar" w raporcie Operatora) nie był przedmiotem tego przebiegu i nie był powtarzany.
  - Brak uruchomienia cargo, web_compare i natywnej aplikacji Tauri (zgodnie z dispatchem); CARGO_TARGET_DIR nie był potrzebny i nie został utworzony.

BLOKADY:
  - Pobranie artefaktu ostatniego przebiegu (run 51696516916, artefakt web-compare-51696516916, 33,9 MB, nieprzeterminowany) przez `gh run download` i przez `gh api .../actions/artifacts/17813981721/zip` kończy się HTTP 403 z proxy agenta (host productionresultssa32.blob.core.windows.net niedozwolony w tej sesji). Blokady nie obchodziłem. Pola metrics.json sprawdzono na prawdziwych, zatwierdzonych w repo plikach metrics.json zapisanych przez compare.mjs (patrz "Dane"), a nie na artefakcie CI. Stan: częściowo sprawdzone (format i pola zgodne z compare.mjs:203-264 i run.sh), artefakt CI nieobejrzany.
  - Nie wykonano pierwszego realnego przebiegu kroku na GitHubie (agenci nie uruchamiają rerunów CI).

RUNDY: 1/5
NASTĘPNY KROK: Obrona (defenseNeeded=true): naprawa ustalenia 1 (werdykt przy FAIL poza listą) i ewentualnie nitów 2–3 w gałęzi claude-wip/d5-podsumowanie, bez zmian poza allowlistą; potem ponowna ocena Evaluatora (to samo ID). Bez tego: Final Control. Bez push, merge, PR i rerunów CI.
DEPLOY/PUSH: NIE WYKONANO

---

## Zakres diffu

Diff względem bazy zawiera wyłącznie pliki z allowlisty (workflow, tools/ z testem i próbkami, mapa bramek, katalog runu). Workflow dostał tylko dodania (12 linii), bez zmian istniejących kroków. Krok summary stoi po kroku "Web compare high list covers every scene" i po "Web compare at quality high" + "check-reference.sh", przed uploadem artefaktu (`if: always()`), i używa `CARGO_TARGET_DIR` z env joba (rust-renderer.yml:177), więc ścieżka `<workspace>/rust-port/renderer/target/web_compare/{medium,high}/<scena>/metrics.json` zgadza się z zapisem run.sh (`OUT="$TARGET/web_compare"`, `SUB=WEB_COMPARE_OUT/`, `WEB_COMPARE_OUT: medium|high`, terrain → katalog `terrain`).

## Kryteria z dispatchu

- S1 (tabela, pola, osobno medium i high, sceny poniżej progu i brakujące na górze, jedna linia podsumowania): SPEŁNIONE. Kolumny: Scena | Status | MAE | BAD% | SSIM | Worst ROI | ROI SSIM; kolejność: no data, FAIL (najgorszy SSIM pierwszy), PASS; linia Summary z liczbami scen, czerwonych, brakujących, najgorszą sceną i werdyktem. Wartości zweryfikowane niezależnie (patrz TESTY).
- S2 (progi nie zdublowane): SPEŁNIONE. Progi czytane z pola `thresholds` w metrics.json (compare.mjs:50 i :264). Skrypt nie zawiera wartości progów; tekst "MAE <= ..." jest budowany z danych. Uwaga: tytuły sekcji zawierają nazwy referencji (patrz ustalenie 2), to nie są progi.
- S3 (uruchomienie po czerwonym kroku, nie zmienia wyniku joba, brak danych = "no data" + ostrzeżenie, nie "wszystko zielone" przy brakach): SPEŁNIONE w zakresie brakujących plików i list. Krok ma `if: success() || failure()` (rust-renderer.yml:344), `working-directory: .`. `main` łapie wyjątki i zwraca 0 (script:233-237); kod 2 tylko przy błędzie użycia, którego workflow nie podaje. Sprawdzone: brak katalogu, brak pliku, brak listy oczekiwanej → INCOMPLETE, nie GREEN. Wyjątek: ustalenie 1.
- S4 (limit 1 MiB przy 100 scenach): SPEŁNIONE. Test 100×2 scen z 19 ROI każda (tools/web-compare-podsumowanie.test.mjs:237-268) przechodzi; Operator podaje 21 311 B. Próbka realna 57+57 (2 jakości, 26 danych): 8 543 B.
- S5 (testy małych próbek, mutacje): SPEŁNIONE. 16 testów obejmuje komplet zielony, scenę czerwoną, brak sceny, brak katalogu, uszkodzony JSON, scenę bez ROI, mutacje M1–M3 w moim przebiegu są czerwone (patrz TESTY).
- S6 (przykład na prawdziwych danych w raporcie, 15 wierszy): SPEŁNIONE z zastrzeżeniem: wartości w raporcie Operatora są zgodne z plikami w repo; zawyżona liczba (ustalenie 3). Dane pochodzą z zatwierdzonych plików, nie z artefaktu CI (BLOKADY).
- S7 (bramki): SPEŁNIONE (patrz TESTY).

## Dane

Pliki wejściowe: `dyspozycje/autobot/runs/R-CLAUDE-R3D-WYBRZEZE-PIANA-20261223/web_compare/{medium,high}/<scena>/metrics.json` (26 + 26), wszystkie pełnego formatu compare.mjs (`masked`, `roi`, `reference`, `thresholds`, `pass`). Próbka odtworzona w katalogu tymczasowym poza repo, skrypt uruchomiony z `CARGO_TARGET_DIR` na tej próbce. Ten zbiór ma tylko 26 scen na jakość, więc brakujących jest 31 na jakość; to celowe, nie błąd skryptu.

## Ustalenia

1. tools/web-compare-podsumowanie.mjs:161-168 (werdykt) i :141 (extras): werdykt liczy czerwone i brakujące wyłącznie w `rows` (oczekiwane sceny), a katalogi spoza listy są tylko wypisane jako "not counted". Odtworzone: medium z katalogiem `ghost` (metrics.json pass=false), oczekiwane terrain i fog w pełni zielone w obu jakościach → `verdict: **GREEN**`, a w tabeli tylko wiersz "Results not in the expected list (not counted): ghost". Wada logiczna przy zasadzie "nie GREEN, gdy coś jest czerwone"; w CI nie jest osiągalna wprost (medium uruchamia `all` = SCENES, high tylko listę z kroku, oba do świeżego katalogu target), więc to edge case. Poprawka: przy `section.extras` z FAIL w metrics.json traktować je jako czerwone albo wymusić werdykt niezielony (np. `RED` przy FAIL w extras), plus test z pass=false w katalogu spoza listy (obecny test "a result directory outside the expected list" sprawdza tylko PASS i GREEN).
2. tools/web-compare-podsumowanie.mjs:26-27: tytuły sekcji "medium (reference: SwiftShader)" i "high (reference: llvmpipe, MSAA 4x; ...)" są na sztywno, a metrics.json ma `reference.expected`. Nie łamie S2 (to nie progi), ale może się rozjechać przy zmianie referencji. Nit: można brać nazwę z pierwszego metrics.json albo zostawić z komentarzem.
3. dyspozycje/autobot/runs/R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225/10-operator-r1.md, sekcja "Przykładowy wynik": "7 z 114 oczekiwanych scen ma dane" jest błędne. Z podanych plików mają dane 11 scen (4 medium: city_okolica, worker_fields, culture_religion_range, wonders; 7 high: city_okolica, worker_fields, culture_religion_range, wonders, wonders_b, wonders_c, wonders_d). Liczby w tabeli podsumowania (53 i 50 no data) są poprawne. Nit w raporcie, bez wpływu na kod.

## Ograniczenia oceny

- Artefakt CI niedostępny (HTTP 403 z proxy, patrz BLOKADY). Nie testowano pól na pliku z przebiegu CI; pola potwierdzono w kodzie compare.mjs i w zatwierdzonych plikach metrics.json.
- Nie uruchamiano kroku w GitHub Actions (zgodnie z zakazem rerunów).

## Sprzątanie

- Worktree oceny `eval-RE-PODSUMOWANIE-20261225-r1` (detached, 3940e4a10) usuwany na końcu przebiegu.
- Katalogi próbek i pliki tymczasowe w scratchpad usuwane; worktree tematu (wt-podsumowanie) nie został zmieniony poza tym plikiem raportu.
