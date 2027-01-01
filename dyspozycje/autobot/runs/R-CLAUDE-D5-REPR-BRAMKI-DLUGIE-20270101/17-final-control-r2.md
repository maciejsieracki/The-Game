STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REPR-BRAMKI-DLUGIE-20270101
GOAL: Naprawić czerwień `node --test tools/bramki-dlugie.test.mjs` ("no long frontend group", D5-165) po dodaniu długiej bramki frontend-v2-harnesy-repin, bez osłabiania testu i bez zmiany progów; oddać SHA po Final Control.
ZMIANY/COMMIT: przegląd stanu bc795732b9fbef25a31fe0c77d913b4ca06876f5 (gałąź claude-wip/d5-rpfx). Zakres względem bazy 776679320ada980a54be693c22d055d74eb9a7d7 (merge-base = baza): tools/bramki-dlugie.test.mjs (+29/-2), katalog runu dyspozycje/autobot/runs/R-CLAUDE-D5-REPR-BRAMKI-DLUGIE-20270101/ (00, 10, 14, 16). Zakres = allowlista (tools/**, katalog runu). tools/bramki-przed-push.map.json nie zmieniony (diff względem bazy pusty). Brak zmian w gra/. Brak commitów FC; worktree przeglądowy usunięty.
TESTY: (szczegóły w tabeli poniżej)
BLOKADY: brak blokad wymagających decyzji człowieka. Nie uruchamiano natywnej aplikacji Tauri, pełnych harnessów repin (zgodnie z dispatchem), cargo (nie było potrzeby), ani npm.
RUNDY: 2/10
NASTĘPNY KROK: integracja orkiestratora (po decyzji właściciela o integracji; FC nie integruje i nie pushuje). Uwagi nieblokujące: patrz niżej.
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów (K1 z dispatchu + dopiski rund) — pomiar na bc795732b9

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: odtworzyć czerwień (komenda, komunikat, plik:linia) | Na bazie 776679320a: `git checkout 776679320a -- tools/bramki-dlugie.test.mjs && node --test tools/bramki-dlugie.test.mjs` → rc=1, `not ok 11 - repository: the real map has long gates ...`, komunikat `AssertionError: no long frontend group`, plik:linia `tools/bramki-dlugie.test.mjs:139` (assert w bazie). Przyczyna potwierdzona: w mapie `frontend-v2-harnesy-repin` ma `szybka: false` (pozycja w `bramki-przed-push.map.json`), a test bazowy wymagał braku jakiejkolwiek długiej bramki frontend-*. Zgodne z przypuszczeniem orkiestratora. Historia reguły D5-165: commity 7fa876d8b8, 0702d29124, 061a4675fc. | spełnione |
| K2a: naprawa zgodna z intencją D5-165, bez osłabiania testu | Zmiana wyłącznie w teście: wyjątek `LONG_FRONTEND_EXCEPTION = ['frontend-v2-harnesy-repin']`, dopasowanie po pełnej nazwie (`includes`). Asercja `no long frontend group` nadal działa na wszystkich innych frontend-*. Kontrola negatywna (mutant w pamięci z drugą długą `frontend-v2-kontrola-dluga`) → test wykrywa ją (`deepEqual` zwraca listę `['frontend-v2-kontrola-dluga']`). Wyjątek nie przepuszcza nazw z prefiksem (dopasowanie pełne). | spełnione |
| K2b: bez zmiany progów | `git diff 776679320a HEAD -- tools/bramki-przed-push.map.json` pusty; w teście brak zmian progów czasowych ani `szybka`. | spełnione |
| K2c: bramka nadal uruchamia te same 5 harnessów | W wpisie mapy `frontend-v2-harnesy-repin` (bez zmian względem bazy) argv zawiera dokładnie 5 wywołań: run-repin-ui2a, ui2e, ui2g, ui3a, ui3e (`--pix-report-only`). Pomiar: `node tools/bramki-dlugie.mjs --lista --tylko frontend` → rc=0, 1 bramka długa, 5 harnessów w poleceniu. | spełnione |
| K2d: strażniki i bramki-przed-push zielone | `node --test tools/bramki-przed-push.test.mjs` → pass 87, fail 0. `node --test tools/bramki-dlugie.test.mjs` → pass 12, fail 0 (w tym 2 nowe testy wyjątku). | spełnione |
| K2e: kontrola negatywna inna długa frontend-* czerwieni | Test `repository exception: ... negative control` przechodzi (rc=0), czyli mutant z drugą długą bramką frontend-* jest wykrywany. | spełnione |
| K3a: WSZYSTKIE tools/*.test.mjs i tools/i18n/*.test.mjs zielone, każdy osobno | Uruchomiono `node --test <plik>` osobno dla 27 plików (26 w tools/ + tools/i18n/check-new-code-en.test.mjs): wszystkie rc=0. Logi w scratchpadzie fc-r2-tests/. Liczby pass/fail: bramki-dlugie 12/0, bramki-przed-push 87/0, cargo-lock-wersje 9/0, cargo-locked-check 18/0, check-web-compare-high 21/0, check-web-pins-ci 9/0, ci-cancel-wip 8/0, ci-logi 27/0, ci-persist-credentials 11/0, ci-raport 24/0, ci-wyzwalacze 11/0 (pozostałe rc=0, bez fail). | spełnione |
| K3b: actionlint 0 | `actionlint -no-color` w worktree → rc=0, brak wyjścia. | spełnione |
| K3c: git diff --check czysto | `git diff --check 776679320a HEAD` → rc=0, brak wyjścia. | spełnione |
| K3d: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --mode error --base 776679320a` → `new-code-en: 0 hit(s); 0 warning(s); 29 in-scope added line(s) in 1 file(s) checked ... mode=error`, rc=0. | spełnione |
| K3e: nie uruchamiać pełnych harnessów repin, jeśli niepotrzebne | Nie uruchamiano (poza listą `--lista`). | spełnione |
| DOPISEK rundy 2: tylko pełna nazwa frontend-v2-harnesy-repin; map.json nietknięty; inne frontend-* szybkie | Zweryfikowane w teście (wyjątek po pełnej nazwie), w mapie (brak zmiany) i w kontroli negatywnej. Wszystkie pozostałe wpisy frontend-* w mapie mają `szybka: true`, poza repin (odczyt z mapy). | spełnione |

Kryteria niemierzalne: brak. Kryterium "tools/clean-test-binaries.test.sh" nie jest kryterium K3 (K3 obejmuje wyłącznie *.test.mjs i tools/i18n/*.test.mjs); patrz zarzut 2.

## Ocena zarzutów (numer = numer zarzutu)

1. Nit: kontrola negatywna działa na mutancie w pamięci, nie przez CLI na realnej mapie. Ocena: ODDAL. Kontrola jest w teście automatycznym, mutant jest tworzony przez structuredClone realnej mapy, a test czerwieni się przy wykryciu; nie jest to wada blokująca. Zweryfikowane: test przechodzi i wykrywa drugą długą bramkę frontend-*.

2. tools/clean-test-binaries.test.sh poza literalnym zakresem K3 i nie uruchamiany. Ocena: ODDAL. Zakres K3 z dispatchu obejmuje wyłącznie *.test.mjs i tools/i18n/*.test.mjs (zrealizowane 27/27). Plik .sh nie jest zmieniany w diffie (diff bazy obejmuje tylko tools/bramki-dlugie.test.mjs), więc nie ma regresji z tej zmiany. Uwaga: wpis `clean-test-binaries-testy` w mapie sam zauważa, że na zwykłym koncie testy root są pomijane.

3. Klasyfikacja frontend-v2-harnesy-repin pozostaje decyzją orkiestratora z DOPISKU; Evaluator ocenia tylko zgodność implementacji. Ocena: ODDAL (jako zarzut wobec implementacji). Implementacja jest zgodna z DOPISKIEM: wyjątek po pełnej nazwie, jawny w teście, z kontrolą negatywną, bez zmiany mapy. Sama decyzja, że ta bramka ma być długa, jest zatwierdzona w dopisku i nie jest przedmiotem oceny FC. Jeśli właściciel chce inną klasyfikację (np. szybka: true), to jest to osobna decyzja, nie wada tej implementacji.

## Uwagi nieblokujące (nie wymagają poprawki przed integracją)

- Wyjątek żyje wyłącznie w teście (`tools/bramki-dlugie.test.mjs`), a nie w runnerze ani w `bramki-przed-push.mjs`. Zgodne z dispatchem; oznacza to, że ochronę "tylko ta jedna długa frontend-*" egzekwuje test repozytorium, a nie runtime. Rozważyć w przyszłości, jeśli wyjątków ma przybyć.
- Dopisek "brak odpowiedzi na zarzuty" oznacza, że każdy zarzut liczy się jak PRZYJMUJĘ; przy wyniku PASS-WITH-NOTES nie ma ustaleń do naprawy.

## Werdykt

PASS-WITH-NOTES, defenseNeeded=false. Czerwień z bazy odtworzona i usunięta bez osłabiania testu i bez zmiany mapy; bramka nadal uruchamia te same 5 harnessów; wszystkie node testy w zakresie K3 są zielone osobno; actionlint, git diff --check i bramka języka są czyste. Integracja i push nie są wykonywane przez FC.
