# 20-obrona-r3 — R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu.
RUNDA: 3/5 (obrona; odpowiedzi na zarzuty 1–4 Evaluatora R3)
BAZA: 1394aa6bebd95612b85f27e2e4bf860590f55cbd (gałąź claude-wip/d5-kod-en-regula)
TIP REMOTE (pomiary K7 okna 20): be1bb4e2b (origin/rust-port-wip/civ3-claude-20261220 po fetch w tej rundzie)
PIN (pomiary K7 pełnej historii i K8): b8c8bdfc7

## ZMIANY/COMMIT

- `tools/i18n/check-new-code-en.mjs`:
  - zarzut 1: wzorzec wyłączenia `fixtures-and-vectors` z `/(^|\/)([\w-]*fixtures|vectors)\//` na `/(^|\/)[\w-]*(fixtures|vectors)\//` (linia 71);
  - zarzut 2: nowa funkcja `unquoteGitPath` (linie 123–151, eksportowana, C-quoting: `\"`, `\\`, `\t`, `\n` i ósemkowe `\ooo` jako bajty UTF-8) oraz jej użycie w `headerPath` (linie 177–178).
- `tools/i18n/check-new-code-en.test.mjs`: import `unquoteGitPath` (linia 12); dwa nowe wpisy w `PATH_EXCLUSIONS` (linie 152–153); test `C-quoted paths` (linia 177); test `unquoteGitPath` (linia 192).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/18-operator-r3.md`: poprawione: sekcja K8 (tabela z nowymi liczbami i nową próbą 20, sumy z etykietą „unia linii, każda linia raz”, wnioski dla `modul` i `regul`), akapit o przeglądzie ręcznym okna 20 (K7), liczba testów (47), wpis o zmianach kodu, tip remote. Decyzje właściciela bez zmian.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/k7-okno20-proba.mjs` (nowy): okno 20 ostatnich kod-commitów, wszystkie trafienia, systematyczna próba 20 do przeglądu ręcznego (ta sama definicja kod-commitu co `k7-okno20-tip.mjs`).
- `20-obrona-r3.md` (ten raport).
- Commit: pełny SHA w polu `commit` wyniku (raport jest częścią tego commita). Pliki dodane po nazwie, bez `git add -A`. Niedodane: `15-evaluator-r2.md` i `17-final-control-r2.md` (untracked, artefakty poprzednich ról).
- Trailery: użyto wersji z wytycznych systemowych (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session`), nie wersji z dispatchu (`Co-Authored-By: Claude <noreply@anthropic.com>`). To samo odstępstwo co w R1–R2; do potwierdzenia przez orkiestratora.
- `gra/` nietknięte. Brak push, PR, merge, rerunów CI. Cargo i npm nie dotyczą (nie uruchamiano, nie tworzono `CARGO_TARGET_DIR`).

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — wzorzec `vectors/` był zbyt wąski. Poprawka: `tools/i18n/check-new-code-en.mjs:71` ma `/(^|\/)[\w-]*(fixtures|vectors)\//`. W `check-new-code-en.test.mjs:152–153` dodano wpisy `excluded: fixtures-and-vectors` dla `rust-port/engine/tests/p6_m08_vectors/gen_m08_vectors.mjs` i `rust-port/engine/tests/p6_repin_unit_replace_vectors/x.rs`. Dowód:
   - testy: `node --test tools/i18n/check-new-code-en.test.mjs` → 47 pass, 0 fail (wcześniej 43);
   - mutacja: stary skrypt (`git show HEAD:tools/i18n/check-new-code-en.mjs`) z tym samym plikiem testów daje 3 niezaliczone testy (`not ok 13` i `not ok 14`: oba wpisy vectors; `not ok 20`: C-quoting). Test wykrywa defekt;
   - K7 pin, pełna historia, lint po poprawce (`rows-fixed.jsonl`): **23 354 trafień** (było 23 440), 730 commitów z trafieniem (było 738), 831 894 linii w zakresie (było 856 789), przeniesione 6 177. Oczekiwane ok. 23 354 potwierdzono;
   - różnica 86 trafień: skryptem porównano wiersze przed i po poprawce; wszystkie 86 usuniętych trafień leży w katalogach `*_vectors/` (największy udział `p6_repin_unit_replace_vectors`, 32), zero poza nimi;
   - K8 powtórzone na pełnej historii (`k8-slownik-pomiar.mjs`, lint po poprawce): 23 350 linii z polskimi diakrytykami vs 23 354 trafień lintu (różnica 4, jak przed poprawką), 6 175 przeniesionych vs 6 177 w lincie. Tabela K8 przeliczona (tabela w `18-operator-r3.md`, sekcja K8); nowe wartości dla `wartosc` 2 012, `kamien` 1 289, `modul` 1 262, `regul` 511 itd.; unia 21 rdzeni 11 788 linii (11 058 bez PL, 975 commitów). Próba 20 wylosowana od nowa po zmianie N (patrz zarzut 4 i sekcja K8 w `18-operator-r3.md`).

2. PRZYJMUJĘ — `headerPath` nie zdejmował C-quotingu. Poprawka: `tools/i18n/check-new-code-en.mjs:131–151` (`unquoteGitPath`), użyta w `headerPath` (linia 178) przed zdjęciem prefiksu `a/` lub `b/`; działa też dla ścieżek usuwanych (linie `---`) przez to samo `headerPath`. Dowód:
   - test end-to-end `C-quoted paths` (`check-new-code-en.test.mjs:177`): pliki `tools/a"b.mjs`, `tools/back\slash.mjs`, `tools/tab<TAB>x.mjs` z polskim komentarzem → `scannedFiles` 3, `hits` 3, exit 0 (wcześniej: scannedFiles 0, po cichu pominięte);
   - test jednostkowy `unquoteGitPath` (`check-new-code-en.test.mjs:192`): `"b/tools/a\"b.mjs"` → `b/tools/a"b.mjs`; `"b/tools/back\\slash.mjs"` → `b/tools/back\slash.mjs`; `"b/tools/tab\tx.mjs"` → TAB; `"b/tools/\303\263.mjs"` → `b/tools/ó.mjs` (bajty UTF-8); zwykła ścieżka bez zmian;
   - mutacja: stary skrypt nie przechodzi `not ok 20` (C-quoting), jak wyżej.

3. PRZYJMUJĘ — etykieta „bez deduplikacji między rdzeniami” była błędna. Poprawka w `18-operator-r3.md` (sekcja K8, akapit „Sumy”): liczby opisano jako unię linii (każda linia raz) i osobno sumy kolumn. Dowód z ponownego przebiegu na zebranym skanie (`scan-hits.jsonl`, lint po poprawce, skrypt porównania w scratchpadzie):
   - unia 21 rdzeni: 11 788 linii, 11 058 bez PL, 975 commitów (zgodna z sumarą `k8-slownik-pomiar.mjs`: `anyRoot` 11 788, `anyRootNoPl` 11 058);
   - suma kolumny „Trafienia” (21 rdzeni): 12 472; kolumny „Bez PL”: 11 720;
   - unia 19 rdzeni (bez `modul` i `regul`): 10 121 linii, 9 450 bez PL, 880 commitów; suma kolumn 19: 10 699 i 10 007.
   Liczby sprzed poprawki (12 121 / 11 388 / 10 378 / 9 704 / 890 oraz sumy 12 815 / 12 060) są zastąpione w raporcie operatora.

4. PRZYJMUJĘ — okno 20 na tipie nie miało przeglądu ręcznego. Wykonano:
   - pomiar okna 20 na aktualnym tipie `be1bb4e2b` skryptem `k7-okno20-proba.mjs` (nowy, w `runs/`): 20 kod-commitów, **159 trafień**, 7 commitów z trafieniem, 3 907 linii w zakresie. Ta sama liczba 159 daje lint sprzed poprawki (okno nie zawiera plików `_vectors/`);
   - próba systematyczna: 20 pozycji `floor((k+0.5)·159/20)` w kolejności od najnowszego, klasyfikacja ręczna każdej z 20 linii (P = polskie słowo w komentarzu, tekście, identyfikatorze lub literale; D = angielski kod z nazwą zgodną z webem; F = fałszywy alarm);
   - wynik: **19 P, 1 D, 0 F**; odsetek fałszywych alarmów **0 %** (0/20); odsetek trafnych 19/20 = 95 %, a z D 20/20 nie-FA;
   - pięć przykładów (plik:linia, commit, klasyfikacja):
     - poz. 1: `rust-port/renderer/tests/unit_era_variant.rs:193` (commit 05f679414), D — komentarz po angielsku, „(Kamień → Brąz → Żelazo), as the web rows do”: polskie nazwy epok zgodne z webem;
     - poz. 4: `src-tauri/frontend-v2/tools/dom-harness/i18n-panels-catalog.ts:7` (3d8e7cf01), P — „// Ten moduł MUSI być PIERWSZYM importem”;
     - poz. 7: `src-tauri/src/render_payload_fog_tests.rs:20` (cb809e899), P — „/// 5 579 B (start, \"Łatwy\", reveal radius 10)”;
     - poz. 12: `src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts:122` (1ca4e65c0), P — `group: 'panel ogólny',` (etykieta literału);
     - poz. 20: `src-tauri/frontend-v2/tools/dom-harness/mutate-i18n-panels.mjs:72` (1ca4e65c0), P — `'ZIELONY — harness NIE wykrył mutacji'`.
   - w raporcie operatora (`18-operator-r3.md`, sekcja K7) dopisano akapit o tym przeglądzie i tipie `be1bb4e2b`. Zmierzone wcześniej tipy (`fc5c5e753`, `c52d09bc2`, `e6bc726a2`) dają te same 159 trafień.
   - Uwaga o próbie 20 dla K8 (poza zarzutem 4, z tej samej przyczyny): pozycje prób K8 zmieniły się po poprawce, bo N każdego rdzenia się zmieniło. Każdą z 420 wylosowanych linii sklasyfikowano od nowa. Wyniki: 19 rdzeni 20/20 P; `modul` 7/20 P (13 F: angielskie `module`, `node_modules`, `module.exports`); `regul` 16/20 P (4 F: angielskie `regular`). Poprzednie wyniki (4/20 dla `modul`, 15/20 dla `regul`) nie są już aktualne.

## TESTY

- `node --test tools/i18n/check-new-code-en.test.mjs` (w worktree, po poprawkach): **47 pass, 0 fail**.
- Mutacja (stary `check-new-code-en.mjs` z `git show HEAD`, nowy plik testów, w katalogu scratchpad): **3 niezaliczone** testy (`not ok 13`, `not ok 14`, `not ok 20`). Test wykrywa oba defekty.
- Lint na zakresie commita (`--base 1394aa6bebd95612b85f27e2e4bf860590f55cbd --head HEAD --mode error`): `new-code-en: 0 hit(s); 72 in-scope added line(s) in 2 file(s) checked`, exit 0.
- `git diff --check` (zmienione pliki): czysto.
- K7 pin pełna historia (`k7-pomiar.mjs`, lint po poprawce): 23 354 trafień, 730 commitów z trafieniem, 831 894 linii w zakresie, 6 177 przeniesionych, 0 błędów lintu.
- K7 okno 20, tip `be1bb4e2b`: 159 trafień, 7 commitów, próba 20 ręczna: 19 P / 1 D / 0 F.
- K8 pełna historia (`k8-slownik-pomiar.mjs`, lint po poprawce, pin `b8c8bdfc7`): 23 350 linii z PL, 6 175 przeniesionych, 155 `web:`, 1 522 commity, 11 788 linii w unii 21 rdzeni.
- K8 próba 20 (`k8-proba20.mjs` na nowym skanie): 420 linii sklasyfikowanych ręcznie.
- actionlint i testy Cargo/npm: nie dotyczy zmian tej rundy (brak zmian w workflow i w kodzie Rust/JS poza `tools/i18n`).

## BLOKADY

- Brak blokad kodu w tej rundzie.
- Otwarte decyzje właściciela (bez zmian względem R3 operatora, nie wdrażano): zarzut 5 (literały testów z polskim tekstem, klucze danych zgodne z webem); wdrożenie słownika K8 i jego zestaw rdzeni (`modul` i `regul` wymagają wyjątków lub wykluczenia); tryb `error`.
- Remote wip porusza się w trakcie rundy (`fc5c5e753` → `c52d09bc2` → `e6bc726a2` → `be1bb4e2b`). Pomiar okna 20 podano dla `be1bb4e2b`.
- Brak push, PR, merge i rerunów CI.

## RUNDY

3/5

## NASTĘPNY KROK

Evaluator R3 weryfikuje poprawki: testy (47 pass), mutacje (3 niezaliczone na starym skrypcie), pomiary K7 (23 354) i K8 (23 350 / 11 788) oraz przegląd okna 20 (`be1bb4e2b`, 0 % FA). Następnie Final Control. Integracja dopiero po Final Control i decyzjach właściciela (zarzut 5, K8, tryb `error`).

## DEPLOY/PUSH: NIE WYKONANO
