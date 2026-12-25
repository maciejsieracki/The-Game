# 11-evaluator-r1 — R-CLAUDE-D5-WEB-COMPARE-TREND-20261225, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-COMPARE-TREND-20261225
GOAL: Podsumowanie web_compare pokazuje, które sceny i ROI pogorszyły się względem ostatniego zielonego przebiegu rust-renderer na wip, zanim przekroczą próg. Progi (MAE 8, BAD% 12, SSIM 0,90) i wynik joba bez zmian.
ZMIANY/COMMIT: Oceniany commit 1e3a2ca8d81510ac5a27c7546882bffa2781d555 (claude-wip/d5-wc-trend), baza c30a5820539ef0788df415a3f3cdd7f370e09ce6. Diff: 5 plików, wszystkie w allowliście: .github/workflows/rust-renderer.yml; tools/web-compare-podsumowanie.mjs; tools/web-compare-podsumowanie.test.mjs; tools/bramki-przed-push.map.json; dyspozycje/autobot/runs/R-CLAUDE-D5-WEB-COMPARE-TREND-20261225/10-operator-r1.md. Poza diffem: compare.mjs, run.sh, kod renderera i gra/ bez zmian. `git diff --check` czysty. Ten raport został zapisany w worktree tematu bez commitu.
TESTY: (szczegóły w sekcji 2)
BLOKADY: Ścieżka pobrania bazy w prawdziwym CI nie została uruchomiona (agent nie pushuje i nie odpala CI). Potwierdzenie możliwe dopiero po merge do wip i pierwszym zielonym przebiegu. Ustalenia 1 i 2 z sekcji 3 są wadami w zakresie tematu.
RUNDY: 1/5
NASTĘPNY KROK: Obrona R1: poprawić ustalenia 1 i 2 (obowiązkowo), 3–6 (zalecane), z tym samym ID i gałęzią; potem Operator/Evaluator/Final Control zgodnie z obiegiem.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zakres i allowlista

- Allowlista zgodna. Brak zmian w gra/, compare.mjs, run.sh, kodzie renderera, WERSJE.md.
- Workflow: uprawnienie `actions: read` tylko na poziomie joba web-compare (linie 178–180); poziom workflow zostaje `contents: read` (linia 36–37). Krok bazy ma `GH_TOKEN` i zawsze kończy się `exit 0`, a powód trafia do reason.txt. Krok kopiowania i upload mają `continue-on-error: true`. Krok summary dostaje `--baseline "$RUNNER_TEMP/web-compare-baseline"`. Ścieżka kopiowania `$GITHUB_WORKSPACE/rust-port/renderer/target/web_compare/...` zgadza się z CARGO_TARGET_DIR joba (linia 188).
- Progi compare.mjs (MAE 8, BAD% 12, SSIM 0,90) nieruszone. Wynik joba: nowe kroki nie zwracają błędu, `main()` zawsze zwraca 0.

## 2. Testy i bramki (wykonane w świeżym worktree na 1e3a2ca)

- `node --test tools/web-compare-podsumowanie.test.mjs`: 28/28 (przed: 18).
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 369/369.
- `node --test tools/bramki-przed-push.test.mjs`: 63/63 (w tym mapa z K2).
- `actionlint .github/workflows/rust-renderer.yml`: exit 0.
- `git diff --check c30a5820 1e3a2ca8`: exit 0, bez wyjścia.
- `node tools/check-web-compare-high.mjs`: 57 scen w SCENES, 57 w kroku high, 0 wyjątków, exit 0.
- `node --test tools/check-web-compare-high.test.mjs`, `node --test tools/web-compare-pin.test.mjs`: zielone.
- `node tools/rust-testy-po-lint.mjs`: violations=0. Test: zielony.
- `node tools/i18n/check-new-code-en.mjs --mode error --base c30a5820… --push --check-merged-side`: 0 trafień, 364 linii w 3 plikach, exit 0.
- `node tools/cargo-locked-check.mjs`: naruszeń=0. `node tools/msrv-spojnosc.mjs`: OK. `node tools/rust-lint-coverage.mjs`: OK.
- W src-tauri/frontend-v2: `node --test tools/check-frontend-ci-paths.test.mjs`: 11/11.
- `node tools/web-compare-podsumowanie.mjs` bez bazy: exit 0, „No baseline: no baseline directory given”.
- Mutacja: zamiana pętli ROI na pustą (`const before = null; if (!before) continue;`). Wynik: 1 test czerwony, 27 zielonych. Po przywróceniu: 28/28, `git diff` pusty.
- Dane prawdziwe: 190 metrics.json z dyspozycje/autobot/runs przechodzi readScene: 177 PASS, 13 FAIL, 0 „no data” (zgodnie z raportem Operatora).
- Szum (T2), `gh api …/actions/jobs/<id>/logs`, 6 zielonych przebiegów wip: 51657566815, 51670077299, 51682977901, 51686292978, 51696516916, 51719566092. Klucze wyrównane po nazwie sceny (`=== scene`):
  - wartości MASKED (MAE, SSIM) bez zmian we wszystkich 112 wspólnych sceniach (przebiegi tej samej długości: identyczne);
  - ROI: maks. różnica MAE 0,01 i SSIM 0,0001 (2 klucze z 1496 różnią się, reszta identyczna);
  - progi ostrzeżenia 0,05 MAE i 0,001 SSIM leżą 5× i 10× powyżej tej różnicy. Są przyjęte, nie zmierzone (zgodnie z regułą z dispatchu).
- Nie uruchomiono: Cargo (brak CARGO_TARGET_DIR, nic do usunięcia), web_compare, natywnej aplikacji, długich bramek `--pelne` (frontend-v2-testy-node, msrv.yml; poza zakresem tego diffu).

## 3. Ustalenia (plik:linia, poprawka)

1. tools/web-compare-podsumowanie.mjs:204 i :207 (`worseMetrics`) oraz :230 (`compareWithBaseline`). Przejście wartości z liczby w null nie jest listowane. Przykład: SSIM bazy 0,96, w bieżącym przebiegu NaN (null w metrics.json, „no SSIM window”). Trend pisze „None of the 2 compared scenes is worse beyond the thresholds.”, a werdykt jest RED. Sprzeczność jest zmierzona probe’em. Poprawka: traktować null jako najgorsze (jak `rankOf`, linia 48): gdy was jest liczbą, a now null, dopisać wiersz z „n/a” i różnicą „n/a”, także dla MAE; dodać test (sample z ssim: null przy bazie 0,96 ma dawać wiersz SSIM, nie „none worse”).
2. tools/web-compare-podsumowanie.mjs:237 (`if (!before) continue;`). ROI bez pary w bazie znikają z trendu bez wzmianki. Etykiety ROI zawierają współrzędne (np. `city@12,13`), więc przesunięty lub nowy ROI jest po cichu pomijany. Poprawka: policzyć i nazwać „nowe ROI bez bazy (nie porównano)” analogicznie do scen (linie 219–222), z testem.
3. tools/web-compare-podsumowanie.mjs:37–41. Nagłówek mówi „Measured on the wip logs”, a w tym samym bloku i w commicie „przyjęte, nie zmierzone”. Zgodnie z regułą przeciw samooszukiwaniu ujednolicić etykietę: „przyjęte; dane z logów: szum ≤0,01 MAE, ≤0,0001 SSIM (6 przebiegów)”.
4. tools/web-compare-podsumowanie.mjs:38–39 i 10-operator-r1.md sekcja 3. Liczby „113 wartości scen / 1479 ROI” (ten sam kod) i „111 kluczy scen” nie odtwarzają się. Moje odczyty: para 51686292978/51696516916 daje 114 wierszy scen i 1566 ROI, różnice 0; wyrównanie po nazwie dla 6 przebiegów daje 112 wspólnych kluczy scen i 1496 ROI. Kierunek i wielkości są potwierdzone, ale liczby trzeba poprawić albo podać metodę. Skrypt ekstrakcji (wc-trend-tools w scratchpadzie) jest poza repo i nie da się go odtworzyć: zapisać w katalogu runu listę ID przebiegów i wynik ekstrakcji.
5. .github/workflows/rust-renderer.yml:387. Powód „artifact … not downloaded (expired after 30 days, or API error)” obejmuje też przypadek, gdy najnowszy zielony push nie ma artefaktu (upload z `continue-on-error` mógł się nie udać albo run jest sprzed zmiany). Powód jest nieprecyzyjny. Poprawka: rozróżnić brak artefaktu w runie od błędu API (np. `gh api repos/…/actions/runs/<id>/artifacts?name=…`). Nit.
6. .github/workflows/rust-renderer.yml:427–435 i :444. `if-no-files-found: error` nie chroni przed bazą bez żadnej sceny, bo info.json jest zawsze zapisywany. Taka baza daje „New scenes without a baseline” zamiast „No baseline”. Poprawka: przed zapisem sprawdzić, że skopiowano co najmniej jeden metrics.json (inaczej zapisać reason.txt i nie wysyłać artefaktu). Nit.

## 4. Ocena decyzji T1 (źródło bazy)

Wariant (a), mały artefakt metrics.json + info.json, jest uzasadniony: koszt (114 plików, ok. 0,26 MB) jest o rząd mniejszy niż pełny artefakt, bez ręcznej aktualizacji i bez `contents: write`. Ryzyko (wygasnięcie po 30 dniach, błąd API) jest opisane i nie czerwieni joba. Decyzja zaakceptowana. Nie zweryfikowano w CI (patrz BLOKADY).

## 5. Kryteria T1–T7

- T1: spełnione (decyzja i porównanie w 10-operator-r1.md, uprawnienie tylko w jobie).
- T2: spełnione co do kierunku i wielkości; liczby do poprawy (ustalenie 4).
- T3: tabela „Worse than the last green run” z was/now/diff, jedno ::warning::, nowe sceny osobno, brak bazy z powodem. Luki: ustalenia 1 i 2.
- T4: spełnione (exit 0, continue-on-error, progi bez zmian).
- T5: numer przebiegu i commit bazy w nagłówku sekcji (`Baseline: run …, commit …`).
- T6: 10 nowych testów pokrywa wymagane przypadki z wyjątkiem null-przejścia (ustalenie 1) i nieopisanych ROI (ustalenie 2). Mutacja wykryta.
- T7: bramki z planu zielone (sekcja 2).

## 6. Podsumowanie

Commit jest w allowliście, testy i bramki są zielone, mutacja jest wykryta, a progi są zgodne z danymi z logów. Realna luka: trend nie widzi przejścia metryki w null (a werdykt RED to pokrywa tylko częściowo, bo trend pisze „none worse”). Dlatego PASS-WITH-NOTES z defenseNeeded=true.
