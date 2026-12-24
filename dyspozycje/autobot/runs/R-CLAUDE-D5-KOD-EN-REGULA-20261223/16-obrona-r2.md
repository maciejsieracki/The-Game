# 16-obrona-r2 — R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu.
RUNDA: 2/5 (obrona po zarzutach Evaluatora z 15-evaluator-r2.md; baza commitu obrony: c684dc336)

## ZMIANY/COMMIT

- Commit kodu i poprawek: `cd6d18800` (gałąź `claude-wip/d5-kod-en-regula`). Pliki: `.github/workflows/code-language.yml`, `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`, `dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/14-operator-r2.md` (sekcja K7/K8 i tabela F-DANE).
- Commit tego raportu: osobny commit `runs:` po `cd6d18800`; SHA końcowego commita podany w polu `commit` wyniku.
- Allowlista (`tools/i18n/**`, `.github/workflows/code-language.yml`, katalog `runs/`): spełniona. Stage po nazwie, bez `git add -A`. `gra/` nietknięte. Plik `15-evaluator-r2.md` (untracked, artefakt Evaluatora) nie został dodany do żadnego commita.
- Trailery: użyto wersji z wytycznych systemowych (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session`), a nie wersji z dispatchu (`Co-Authored-By: Claude <noreply@anthropic.com>`). To samo odstępstwo co w R1 i w operatorze R2; do potwierdzenia przez orkiestratora.

## ODPOWIEDZI NA ZARZUTY EVALUATORA

1. PRZYJMUJĘ — concurrency w CI gubił zakresy pushy. Poprawka w `.github/workflows/code-language.yml`, linie 20–28: pull_request dostaje grupę `code-language-pr-<ref>` z `cancel-in-progress: true` (nowszy push do PR zastępuje starszy run, a jego zakres base..head pokrywa nowszy run). Push dostaje grupę unikalną dla runu, `code-language-push-<run_id>`, i `cancel-in-progress: false`, więc żaden push nie jest anulowany ani zastępowany. Uzasadnienie wprost w komentarzu nad blokiem `concurrency`. Świadome odstępstwo od podanej poprawki: samo `cancel-in-progress: ${{ github.event_name == 'pull_request' }}` nie wystarcza, bo według dokumentacji GitHub Actions oczekujący run w tej samej grupie jest zastępowany przez nowszy, nawet bez anulowania działającego. Dowód: `actionlint .github/workflows/code-language.yml` exit 0. Zachowanie w GitHub Actions nie zostało uruchomione (agenci nie pushują i nie uruchamiają CI); to ocena składni i dokumentacji.

2. PRZYJMUJĘ — słownik polskich rdzeni był opisany bez liczb z K7. Poprawka: w `14-operator-r2.md`, sekcja „Wnioski dla K8”, kryterium K8 dla słownika jest jawnie oznaczone jako NIESPEŁNIONE w tej rundzie, z powodem: K8 wymaga liczb z K7, a pomiar wymaga listy rdzeni, której nie ma w repo i której zawartość jest decyzją produktową. Lista nie została zdefiniowana ani zmierzona. Liczby K7 dla trybu `error` (738 z 1 478 kod-commitów z trafieniem) zostają, bo one są dostępne. Decyzja, czy lista powstaje, należy do właściciela. Nic nie wdrożono.

3. PRZYJMUJĘ — linie scalone z gałęzi feature są zgłaszane ponownie przy pushu na gałąź domyślną (duplikat ostrzeżenia, nie pominięcie). Wybrano doprecyzowanie, nie lintowanie łańcucha first-parent. Zmiany: nagłówek `tools/i18n/check-new-code-en.mjs`, linie 31–35 (opis kosztu fallbacku na base, „duplikat, nie pominięcie”); notatka wyniku przy kotwicy na base, linie 253–254 („Lines merged in from other branches are reported again here (duplicates of the pull request run)”). Nowy test `K4 merge, push to the default branch: a feature hit merged into main is reported again (duplicate, by design)`, `tools/i18n/check-new-code-en.test.mjs` linia 380. Test ma trafienie w gałęzi feature (`tools/feature.mjs:2`), a scenariusz zawiera bezpośredni commit na main, żeby merge nie był fast-forward. Wynik: 1 trafienie, notatka zawiera oczekiwany tekst. Wcześniejszy test „default = head” pozostał bez zmian.

4. PRZYJMUJĘ — `removedCounts` liczyło usunięte linie ze wszystkich plików, także z wykluczonych. Poprawka w `check-new-code-en.mjs`: pętla po `removed` pomija wpisy, dla których `!entry.file || outOfScopeReason(entry.file)` (linie ok. 283–294). Dodatkowo `parseUnifiedDiff` (linie 124–168) przypisuje usuniętym liniom ścieżkę starą z nagłówka `---`, a dodanym nową z `+++`. Nie wybrano prostego filtra `file != null`, bo usunięty plik ma `+++ /dev/null` i wtedy ścieżka jest null; naiwny filtr gubi ruchy z usuniętych plików w zakresie (mutacja M2 poniżej czerwieni test 27 i 29). Testy: `K4 line removed from an excluded file is not a move: the same text added to code is a hit` (linia 281) — dokładnie przypadek z zarzutu, oczekiwane 1 trafienie w `tools/a.mjs:2`; `K4 line removed from a deleted in-scope file is a move: not a hit` (linia 294); `parseUnifiedDiff: removed lines carry the old path, added lines the new path` (linia 490). Mutacja M1 (usunięcie filtra) czerwieni test z linii 281. K7 przeliczono ponownie (patrz niżej): trafienia bez zmian, linie przeniesione 6 371 → 6 177 (różnica to niepolskie linie wcześniej liczone jako przeniesione, trafień nie zmieniła).

5. PRZYJMUJĘ — podano dwa odczyty próby F-DANE w `14-operator-r2.md`, sekcja „Wynik próby” oraz wiersze 5 i 9 tabeli (wiersze oznaczone „trafienie wg reguły; fałszywy alarm wg F-DANE (kandydat)”). Wg reguły jak napisano: 20/20 trafień zgodnych z regułą, fałszywe alarmy 0/20 (K2 nie wyklucza literałów testów z polskimi danymi, cytat: `"tył"` w `rust-port/engine/tests/p4_1i3_actions.rs:468`, `("zelazo", "Żelazo")` w `rust-port/engine/tests/p6_8h2_capital_labels.rs:102`). Wg klasyfikacji F-DANE: 2/20 = 10%. Który odczyt jest miarą, zależy od tego, czy literały danych gry w testach mają być wyjątkiem. DO DECYZJI CZŁOWIEKA: ta decyzja należy do właściciela, wytwór jej nie rozstrzyga; nie zmieniono wyłączeń (reguła przeciw samooszukiwaniu).

6. PRZYJMUJĘ — wzorzec `(^|\/)pin-[^/]*$` był za szeroki. Poprawka w `check-new-code-en.mjs`, linia 76: `(^|\/)pin-manifest[^/]*$|(^|\/)pinned\/`. Dowód skutku: `git ls-files | grep -E '(^|/)pin-[^/]*$'` daje tylko `src-tauri/frontend-v2/tools/pin-manifest.json` (poza zakresem z powodu rozszerzenia .json) i `dyspozycje/.../r2-pomiary/pin-exec.txt` (poza zakresem). Nowy test `exclusion pinned-web-copies is narrowed: other pin-* names are in scope` (linia 484) sprawdza `tools/pin-helper.mjs` i `rust-port/engine/src/pin-exec.rs` jako zakres. Mutacja M3 (szeroki wzorzec) czerwieni ten test.

## WYNIKI BRAMEK

- `node --test tools/i18n/check-new-code-en.test.mjs`: 43 pass, 0 fail (przed obroną 38; dodano 5 testów).
- Mutacje na działającym pliku, każda przywrócona bitowo (`cmp`/`git diff --stat` puste po pętli):
  - M1 usunięty filtr zakresu w removedCounts → 1 fail (test linii 281).
  - M2 naiwny filtr `file == null` pomija też usunięte pliki w zakresie → 2 fail (testy „K4 moved line between files” i linii 294).
  - M3 szeroki wzorzec `pin-` → 1 fail (test linii 484).
  - M4 ścieżka nowa zamiast starej dla usuniętych linii → 1 fail (test linii 490).
- `actionlint .github/workflows/code-language.yml`: exit 0, 0 błędów.
- `git diff --check`: czysto.
- Skan polskich liter w trzech plikach kodu (skrypt, test, workflow): 0.
- Samosprawdzenie lintu w trybie error na zakresie `c684dc336..cd6d18800` (`--base c684dc336 --head HEAD --mode error`): `new-code-en: 0 hit(s); 112 in-scope added line(s) in 3 file(s) checked`, exit 0.
- K7 przeliczono na `k7-full` (pełna historia, tip `b8c8bdfc7`) skryptem `k7-pomiar.mjs` z poprawionym lintem, wyjście w scratchpadzie (`k7-r3-rows.jsonl`, `k7-r3-summary.txt`). Wynik: 1 478 kod-commitów zlintowanych, 0 błędów; 23 440 trafień; 738 commitów z trafieniem; 856 789 linii w zakresie; okno 20: 20 commitów, 3 trafienia, 5 082 linie; linie przeniesione 6 177 (było 6 371); próba systematyczna 20 trafień ta sama co w R2 (te same SHA i pozycje), więc klasyfikacja ręczna z 14-operator-r2.md pozostaje ważna.

## TESTY (rozpisane)

- Czas: pełny przebieg K7 około 12 min, uruchomiony w tle; nie ma wpływu na czas bramek lokalnych.
- Cargo i npm: nie dotyczy (zakres to skrypt Node i workflow YAML). Nie uruchomiono natywnej aplikacji. Nie użyto `CARGO_TARGET_DIR`, nie było czego czyścić.

## BLOKADY

- Brak blokad po stronie tematu.
- Nie wykonywano push, PR, merge ani rerunów CI. Worktree tematu nie usunięto.
- Lokalny klon `/home/user/The-Game` jest nadal płytki; pomiar K7 wykonano na `k7-full`.
- Decyzje właściciela (poza wykonaniem tej rundy): wyjątki testów i18n (3 912 trafień w testach), literały danych gry (zarzut 5), wymagalność checka przy force-pushu, tryb `error`, lista słownika rdzeni (zarzut 2).

## NOTATKI DLA EWALUATORA

1. Ponowna weryfikacja potrzebna dla: workflow (zarzut 1, składnia i logika grup), testów 281/294/380/484/490, oraz liczb K7 po poprawce 4 (6 177 przeniesione, reszta bez zmian).
2. Evaluator w tekście wspomina „Obronę R3”. Ten raport jest obroną w rundzie 2/5 (baza c684dc336), zgodnie z dispatchem; numeracja plików `16-obrona-r2.md` wynika z dispatchu.
3. Zmiany w `14-operator-r2.md` są poprawkami dokumentacji tego samego wytworu (sekcje K7/K8 i tabela F-DANE), nie zmianą wyników, poza przeliczoną linią „linie przeniesione”.

## RUNDY

2/5

## NASTĘPNY KROK

Evaluator weryfikuje poprawki 1–6 (zwłaszcza workflow i liczby K7), potem Final Control decyduje o zamknięciu rundy 2. Decyzje właściciela: zarzut 5 (który odczyt F-DANE jest miarą), zarzut 2 (lista słownika), wymagalność checka przy force-pushu, tryb `error`, wyjątki testów i18n. Po Final Control integracja przez orkiestratora.

## DEPLOY/PUSH: NIE WYKONANO
