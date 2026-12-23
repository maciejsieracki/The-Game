# 12-obrona-r1 — R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu.
RUNDA: 1/5 (Obrona R1)
BAZA: 2e7aa438812243bf86d27eac5f194ff2169b9f95 (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-regula`, gałąź `claude-wip/d5-kod-en-regula`)

## ZMIANY/COMMIT

- Kod poprawek: `ad8ba58cec0af4e33d051d853e972e6b4a8d6c47` (`obrona R1`): `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`, `.github/workflows/code-language.yml`, korekta liczb w `dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/10-operator-r1.md`.
- Commit tego raportu: końcowy SHA w polu `commit` wyniku (commit `runs:` po `ad8ba58ce`).
- Allowlista: `tools/i18n/**`, `.github/workflows/code-language.yml`, katalog `runs/` tematu. `gra/` nietknięte. Dodane pliki stage'owane po nazwie, bez `git add -A`. `git diff --cached --check` czysto.
- Nie usunięto worktree. Cargo i npm nie dotyczą (brak `.target`).

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — push po merge. `lintRange` dostaje opcję `defaultBranch`. Gdy `git rev-list --merges base..head` daje wynik, kotwica diffu to `merge-base(defaultBranch, head)`, a nie base (`check-new-code-en.mjs`, blok `let anchor = baseSha`, około linii 214–240). Notatka w wyniku: „contains a merge; linting against merge-base with …”. Opcja jest w `VALUE_OPTIONS` i w env `LANG_LINT_DEFAULT_BRANCH`. Workflow przekazuje `--default-branch "origin/$DEFAULT_BRANCH"`. Testy: „K4 merge, push (base = pre-merge tip): merged-in main line is reported without --default-branch” (hits = `tools/feature.mjs`, `tools/main.mjs`) oraz „… with --default-branch the merged-in line is not reported” (hits = `tools/feature.mjs`). Test PR-owy przemianowany na „K4 merge, PR base (base = main tip): a Polish line already on main is not re-reported”, więc „nie zgłaszana ponownie” dotyczy tylko bazy PR. Test „--default-branch on a range without a merge changes nothing” potwierdza brak zmiany. Mutacja M2 (kotwica wyłączona) → 1 fail.

2. PRZYJMUJĘ — TAB w linii `+++`. Potwierdzone w git 2.43: `git diff` dla ścieżki `sub dir/a.mjs` daje `+++ b/sub dir/a.mjs^I$` (końcowy TAB). Poprawka: `parseUnifiedDiff`, `const target = line.slice(4).replace(/\t$/, '')` (linia ok. 124). Testy: „parseUnifiedDiff: a path with a space loses the TAB git appends to the +++ line” oraz „scope: a path with a space is still scanned (git TAB after the name)” (plik `tools/sub dir/a.mjs` z polskim komentarzem daje 1 trafienie). Mutacja M1 (bez obcinania) → 2 fail. Uwaga: w śledzonych ścieżkach zakresu nie ma spacji ani cudzysłowów (`git ls-files` w `rust-port src-tauri tools .github`: 0 wyników dla spacji i dla `"`, `\`, TAB). Ścieżki z tymi znakami git cytuje w `+++` jako `"…"`; nie obsługuję tego w tej rundzie, bo nie występuje w repo. Zapisuję jako ograniczenie.

3. PRZYJMUJĘ — wyłączenia były nieosiągalne dla `gra/`, `dyspozycje/`, `docs/`. Poprawka: w `outOfScopeReason` sprawdzanie `EXCLUSIONS.paths` jest przed `SCOPE_DIRS`, więc każdy wpis zwraca własne id (`excluded: outside-port-scope`). Testy `PATH_EXCLUSIONS` sprawdzają dokładną wartość (`assert.equal(outOfScopeReason(file), reason)`), nie `notEqual(null)`, a etykiety testów zawierają id. Mutacja M3 (kolejność jak w R1) → 3 fail.

4. PRZYJMUJĘ — brak pokrycia. Dodano `['excluded: outside-port-scope', 'docs/guide/a.mjs']` i `['excluded: fixtures-and-vectors', 'tools/i18n/vectors/v.mjs']`. Dodano test „line exclusion: web citation is recognized after #, -- and /* comment markers too” (pliki `.sh`, `.yml`, `.mjs`, `webSkipped` = 3, hits = 0). Przypadek `//` pozostaje w poprzednim teście.

5. PRZYJMUJĘ — katalogi tymczasowe. `tempDir()` zapisuje każdy katalog w `tempDirs`, a `after(() => rmSync(dir, {recursive, force}))` czyści je po przebiegu. Użyte w `makeRepo`, w klonach i w `notRepo`. Dowód: przed uruchomieniem testów w `/tmp` było 287 katalogów `new-code-en-*` (pozostałości po R1); po jednym przebiegu testów nadal 287, czyli test nie dodał nowych. Pozostałości z R1 usunięte (287 → 0).

6. PRZYJMUJĘ — opis ryzyka w workflow. Komentarz w `code-language.yml` mówi teraz, że „warn” nie zmienia wyniku joba, a błąd git (kod 2) go czerwieni, w tym push po force-pushu, gdy `github.event.before` nie jest już w historii. Zachowanie nie zmieniono (K3: brak obiektu = błąd, nie cichy sukces). Ścieżkę pokrywa test „K4 shallow clone: base missing from the clone fails loudly” (kod 2, „not a commit in this clone”). Nie wykonano na GitHub Actions (brak push).

7. PRZYJMUJĘ — liczby w `10-operator-r1.md` skorygowane ponownie zmierzonym skryptem (wynik identyczny po poprawkach: 13 trafień, 14 226 linii):
   - w całej gałęzi 260 commitów bez merge; 52 zmieniające kod w ścieżkach zakresu; 47 z rodzicem zmierzonych (`base = commit^`); 5 commitów bez rodzica pominiętych przez metodę (było: 51 / 42);
   - suma linii w zakresie 14 226 (było 14 070);
   - ostatnie 20 commitów (pozycje 1–20, wszystkie z rodzicem) dają 3 trafienia w `85128744a` (pozycja 2) i 4415 linii (było „z 22 przeskanowanych” i 5082). Hity w `c9e8d9484` są na pozycji 49 z 52, czyli poza oknem 20.

8. DO DECYZJI CZŁOWIEKA — słownik polskich rdzeni (K8). Kod się nie zmienia. Raport operatora oznacza liczby dla słownika jako NIE zmierzone, a K8 wymaga liczb z K7 przed decyzją. Czy dokonać pomiaru słownika przed decyzją właściciela i jak zdefiniować listę rdzeni, rozstrzyga właściciel. Wyłączeń nie rozszerzano.

## TESTY

- `node --test tools/i18n/check-new-code-en.test.mjs`: 37 pass, 0 fail (R1 operatora: 29/29).
- Mutacje (każda na kopii, przywrócenie `cmp` identyczne): M1 bez obcięcia TAB → 2 fail; M2 bez kotwicy `defaultBranch` → 1 fail; M3 wyjątki ścieżek po zakresie → 3 fail. Wcześniejsze mutacje R1 (M1–M6) nie były powtarzane.
- Samosprawdzenie commitu poprawek: `--base 2e7aa4388 --head HEAD --mode error` → 0 trafień, 172 linie w zakresie w 3 plikach, kod 0.
- Pomiar K7 po poprawkach: 47 commitów z rodzicem, 13 trafień, 14 226 linii (taki sam wynik jak przed poprawkami).
- `actionlint` v1.7.7 (`/tmp/claude-0/s/978716030049/scratchpad/tools-bin/actionlint`): `code-language.yml` czysty. YAML parsuje się (PyYAML).
- `node --check` na skrypcie: OK. Pliki poprawek bez polskich liter (sprawdzone skanem).
- `git diff --check`: czysto.

## BLOKADY / OGRANICZENIA

- Lokalny klon jest płytki (`git rev-parse --is-shallow-repository` = true). `origin/main` i `origin/rust-port-wip/civ3-claude-20261220` nie mają wspólnego przodka w tym klonie (`git merge-base` zwraca 1). Dlatego przebieg `--default-branch` na prawdziwej historii nie był możliwy. Zachowanie sprawdzają testy na tymczasowych repozytoriach. W tym klonie skrypt dla zakresu z merge'em kończy się kodem 2 („no merge base”), co zgadza się z K3.
- Trailer w commitach: dispatch podaje `Co-Authored-By: Claude <noreply@anthropic.com>`, a systemowe wytyczne atrybucji podają `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto wersji systemowej (plus `Claude-Session`). Operator zrobił tak samo; orkiestrator może to potwierdzić.
- Nie wykonywano push, PR, merge ani rerunów CI.

## NASTĘPNY KROK

Evaluator weryfikuje odpowiedzi 1–8, mutacje M1–M3 i pomiar K7. Decyzja K8 (słownik, tryb `error`, wyjątki) należy do właściciela. Po Final Control integracja przez orkiestratora.

## DEPLOY/PUSH: NIE WYKONANO
