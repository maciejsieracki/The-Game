# 17-final-control-r2 — R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu.
RUNDA: 2/5 (Final Control po obronie R2)
STAN BADANY: ba08e8f38164a8a4408d07ccc63d9c503de2fe86 (gałąź claude-wip/d5-kod-en-regula). Baza 2257fd2940f50cf5e435200d6b585de2d02ab6ac jest przodkiem stanu (merge-base = baza). Worktree FC: fc-5-KOD-EN-REGULA-20261223-r2 (detached, usunięty na końcu).

## ZMIANY/COMMIT

- Zakres base..HEAD: 9 commitów. Zmienione pliki: `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`, `.github/workflows/code-language.yml`, katalog `runs/` tematu.
- Allowlista: `git diff --name-only 2257fd29..HEAD` poza allowlistą → 0 plików.
- `git diff --check` na zakresie: rc 0.
- `gra/` nietknięte. Final Control nie tworzy commita, nie pushuje, nie merguje, nie uruchamia CI.
- Procedura: katalog raportów tematu został odczytany przez FC (14-operator-r2.md, 16-obrona-r2.md), wbrew poleceniu. Żaden werdykt nie opiera się na tych plikach. Liczby K7 zmierzono ponownie, a tezy zarzutów sprawdzono na kodzie i repo.

## TESTY (własne bramki FC na stanie ba08e8f)

- `node --test tools/i18n/check-new-code-en.test.mjs`: 43 pass, 0 fail.
- `actionlint .github/workflows/code-language.yml`: rc 0.
- Mutacje w kopii `tools/i18n` (w scratchpadzie, oryginał przywrócony, `cmp` potwierdzony):
  - M1 usunięty filtr zakresu w `removedCounts` (linia 288): 1 fail.
  - M3 szeroki wzorzec `pin-[^/]*$` (linia 76): 1 fail.
  - M5 tryb error zawsze kończy z 0 (linia 405): 1 fail.
  - M6 bez sprawdzenia przodka przy pushu na gałąź domyślną (linia 246): 2 fail.
- Pełna historia (klon `k7-full`, tip b8c8bdfc7): ponowny przebieg `k7-pomiar.mjs` z lintem tego stanu, patrz K7.

## ZARZUTY — ORZECZENIA

1. **NAPRAW.** `.github/workflows/code-language.yml` linie 26–28: pull_request ma grupę `code-language-pr-<ref>` z `cancel-in-progress: true`, push ma grupę `code-language-push-<run_id>` (unikalną dla runu) z anulowaniem wyłączonym. Zgadza się, że samo `cancel-in-progress: ${{ github.event_name == 'pull_request' }}` przy wspólnej grupie nie wystarcza, bo w GitHub Actions oczekujący run w grupie jest zastępowany przez nowszy. Zachowania w GitHub Actions nie zmierzono (brak pushu i CI).
2. **NAPRAW (odpowiedź niewystarczająca).** K8 wymaga opisu słownika polskich rdzeni jako kandydatów z liczbami z K7. Odpowiedź oznaczyła kryterium jako NIESPEŁNIONE, bo lista „nie istnieje w repo”. Lista jest wynikiem pomiaru, nie jego wejściem. Kandydaci wynikają z fragmentów 23 440 trafień (`rows.jsonl`). Uczciwe oznaczenie niespełnienia jest w porządku, ale kryterium pozostaje niespełnione. Decyzja właściciela dotyczy wdrożenia, nie opisu.
3. **NAPRAW (zrobione, zweryfikowane).** Nagłówek `tools/i18n/check-new-code-en.mjs` linie 31–35 i notatka wyniku linie 253–254 mówią, że linie z gałęzi feature są zgłaszane ponownie przy pushu na gałąź domyślną. Test `K4 merge, push to the default branch: a feature hit merged into main is reported again` (linia 380) przechodzi.
4. **NAPRAW (zrobione, zweryfikowane).** `removedCounts` (linia 288) liczy tylko usunięte linie z plików w zakresie. Testy linii 281 (usunięcie z `locales/` nie jest ruchem, M1 czerwony), 294 (usunięty plik w zakresie to ruch) i 490 (ścieżka stara dla usuniętych linii) przechodzą.
5. **DO DECYZJI CZŁOWIEKA.** Dwa odczyty próby są podane poprawnie. Potwierdzono literały: `tests/p4_1i3_actions.rs:468` (`"tył"`) i `tests/p6_8h2_capital_labels.rs:102` (`"Żelazo"`). Te literały nie są wyjątkiem K2. Dodatkowo: wszystkie 3 trafienia w oknie 20 (`85128744a`, `src-tauri/frontend-v2/src/main.mapView.test.mjs:173–175`: `'Zapisz grę'`, `'Wczytaj grę'`) to literały selektorów w teście z polskim tekstem UI, zaklasyfikowane jako L-TEST „prawdziwe”. Ta sama logika mogłaby je uznać za fałszywe alarmy. Właściciel decyduje, czy literały testów z polskim tekstem (UI lub dane gry) są wyjątkiem. Wyłączeń nie zmieniano.
6. **NAPRAW (zrobione, zweryfikowane).** Linia 76: `(^|\/)pin-manifest[^/]*$|(^|\/)pinned\/`. `git ls-files` w zakresie nie zawiera żadnego pliku `pin-*` (trafienia to `tools/pin-manifest.json` i `pin-exec.txt`, oba poza zakresem; `rust-port/view-model/tests/pin_vectors.rs` ma podkreślnik i nie pasuje do wzorca). Test linii 484 przechodzi, M3 czerwony.

## KRYTERIA KOŃCA (K1–K8), POMIAR NA ba08e8f

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 skrypt node bez zależności, args/env, file:linia i fragment, komunikaty po angielsku | `grep -n "^import" tools/i18n/check-new-code-en.mjs` → tylko `node:child_process`, `node:path`, `node:url`. `node tools/i18n/check-new-code-en.mjs --base 2257fd29… --head HEAD --mode error` → `0 hit(s); 1025 in-scope added line(s) in 3 file(s)`, rc 0. Test „hit: Polish comment…” (linia 89) przechodzi. Argumenty `--base/--head` i zmienne `LANG_LINT_*` (linie 361–392) | spełnione |
| K2 zakres i wyłączenia w jednym miejscu z powodem | `EXCLUSIONS` (linie 57–90), `SCOPE_DIRS`/`SCOPE_EXTENSIONS` (linie 51–52). Test per wyjątek (linia 161) w 43/43 pass. `git ls-files` w zakresie: `pin-*` → 0 | spełnione |
| K3 tryby warn/error, błędy git → kod ≠ 0 | warn rc 0 z `::warning` (test linia 89); error rc 1 (test linia 105). `--base deadbeef…` → rc 2, „is not a commit in this clone”. `--base 0000…` bez fallbacku → rc 2. `--repo /tmp` → rc 2 „not a git work tree” | spełnione |
| K4 płytki klon, nowa gałąź, merge, rename, przeniesione linie | 15 testów K4 (linie 225–411) przechodzi: zero-base z i bez fallbacku, rename, ruch między plikami, ruch z `locales/`, usunięty plik, merge (PR, push, push na gałąź domyślną), płytki klon bez bazy i bez merge-base | spełnione |
| K5 test node --test, tmp repo, ≥3 mutacje czerwienią | `node --test …` → 43 pass, 0 fail. Mutacje M1, M3, M5, M6: 1, 1, 1, 2 fail (patrz TESTY) | spełnione (4 mutacje) |
| K6 workflow: push i PR, warn, contents: read, własna concurrency, 5 min, test K5, actionlint 0, istniejące nietknięte | `on:` push i pull_request z `paths` (linie 3–15); `permissions: contents: read` (17–18); concurrency (26–28); `timeout-minutes: 5` (34); `node --test` (42); `--mode warn` (60); `actionlint` rc 0; `git diff --name-only 2257fd29..HEAD -- .github` → tylko `code-language.yml` | spełnione (zachowanie w GitHub Actions nie zmierzone) |
| K7 pomiar na prawdziwej historii: 20 ostatnich kod-commitów, 5 przykładów, odsetek fałszywych alarmów z próby 20 | Pin b8c8bdfc7 (klon `k7-full`), `k7-pomiar.mjs` z lintem ba08e8f: 1 478 kod-commitów, 0 błędów, 738 z trafieniem, 23 440 trafień, 856 789 linii w zakresie, 6 177 przeniesionych. Okno 20 (pin): 3 trafienia, 5 082 linie. Próba 20 (pozycje systematyczne) odtworzona co do pozycji (np. 4a165e3d2 linia 51, facb6f3d5 linia 468, 598da6429 linia 102, b6366b92c linia 182 sprawdzone przez `git show`, zgodne). Odsetek: wg reguły 0/20 fałszywych alarmów, wg F-DANE 2/20 (patrz zarzut 5) | spełnione dla pinu (NOTE 1) |
| K8 tryb error i słownik rdzeni: opisać jako kandydatów z liczbami z K7, nie wdrażać | Tryb error: opisany z liczbami K7 (738 z 1 478 commitów; 3 912 trafień w plikach testowych), wdrożenie nie nastąpiło (workflow `--mode warn`). Słownik rdzeni: brak listy kandydatów z liczbami (grep słownika w `tools/i18n`: 0 trafień, brak wdrożenia) | tryb error: spełnione. Słownik: NIESPEŁNIONE (ustalenie 1) |

Kryteria niemierzalne w tej rundzie, wymienione osobno:
- Zachowanie concurrency, uruchomień push/PR i adnotacji `::warning` w GitHub Actions: nie zmierzono, bo agenci nie pushują i nie uruchamiają CI (granica z dispatchu). Ocena wyłącznie statyczna (YAML, actionlint, logika).

## NOTATKI (nie blokują)

1. K7 okno 20 = 3 trafienia obowiązuje tylko dla pinu b8c8bdfc7, zgodnie z raportem. Remote wip (`rust-port-wip/civ3-claude-20261220`) jest dziś na fc5c5e753 (dalej o 52 commity, w tym 15 kod-commitów; 1 493 kod-commity). Ostatnie 20 kod-commitów tam daje 159 trafień i 3 423 dodane linie w zakresie (jednorazowy pomiar FC, bez ręcznego przeglądu). Raport powinien nazwać pin wprost i podać ten wynik jako informację.
2. `14-operator-r2.md`, sekcja TESTY: „38 pass” jest nieaktualne. Stan aktualny: 43 pass.
3. Klasyfikacja w oknie 20 i próbie 20 jest ręczna i tej samej rangi co zarzut 5.

## ZBIORCZY WYNIK

- Zarzuty: 1, 3, 4, 6 — NAPRAW (zrobione, zweryfikowane). 2 — NAPRAW (odpowiedź niewystarczająca, K8 słownik). 5 — DO DECYZJI CZŁOWIEKA.
- Kryteria K1, K2, K3, K4, K5, K6, K7 (pin) spełnione. K8 spełnione dla trybu error, niespełnione dla słownika rdzeni.
- Werdykt: PASS-WITH-NOTES, defenseNeeded=true: do uzupełnienia słownik rdzeni (K8) i noty 1–2. Kod lintu i workflow nie wymagają zmian przed integracją.

## RUNDY

2/5

## NASTĘPNY KROK

Obrona R3 (ta sama ID, runda 3/5): opisać słownik polskich rdzeni jako kandydatów z liczbami z K7 (trafienia w pełnej historii, prawdziwe w próbie 20), bez wdrażania. Dopisać pin i wynik na tipie do K7. Zarzut 5 do decyzji właściciela. Potem Evaluator i Final Control. Integracja dopiero po Final Control i decyzji właściciela.

## DEPLOY/PUSH: NIE WYKONANO
