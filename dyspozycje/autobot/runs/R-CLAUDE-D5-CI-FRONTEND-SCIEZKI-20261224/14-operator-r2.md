# 14-operator-r2 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
GOAL: Zmiana każdego pliku, który czytają kroki frontend-v2.yml, uruchamia ten workflow, a test pilnuje tego na przyszłość.
ZMIANY/COMMIT: poprawka Operatora r2 na gałęzi claude-wip/d5-frontend-sciezki (baza: commit r1 361864d31; SHA końcowy w polu commit odpowiedzi StructuredOutput). Allowlista zmian (tylko te pliki):
  - src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs (skaner: szablony i konkatenacje jako argumenty API plików, pin git przez listę argumentów wywołania, normalizacja ścieżki katalogu)
  - src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs (35 testów: fixtury F2, g3, mutacje wyjątków)
  - src-tauri/frontend-v2/tools/check-frontend-ci-paths.exceptions.json (9 nowych wpisów, 1 wpis stale usunięty)
  - dyspozycje/autobot/runs/R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224/10-operator-r1.md, 12-obrona-r1.md (korekty liczb i opisów, pkt 1-5 oceny)
  - dyspozycje/autobot/runs/R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224/11-evaluator-r1.md (wynik Ewaluatora r1 dodany do commitu, pkt 6 oceny; treść bez zmian)
  - dyspozycje/autobot/runs/R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224/14-operator-r2.md (ten raport)
  Nie zmieniono: .github/workflows/* (paths bez zmian, 25 wpisów, push = pull_request), tools/bramki-przed-push.map.json, kroków workflow, gra/, pinów weba, WERSJE.md, package.json. Cargo: nie kompilowano; CARGO_TARGET_DIR nie utworzono, więc nic do usunięcia.

## Odpowiedzi na ustalenia Final Control r1 (numeracja jak w dispatchu r2)

1. (fałszywa liczba, F1) Poprawiono w 10-operator-r1.md ("Skutek", metoda B) i w 12-obrona-r1.md (pkt 6, BLOKADY 2). Pomiar ponowiony tą samą metodą (`git rev-list --first-parent -n 100 FETCH_HEAD`, diff względem pierwszego rodzica, globy z `paths` trzech wersji workflow: 290eb9f81 = 8 wpisów, c48938ad8 = 14, obecny = 25):
   - metoda B: stary zestaw 23 / paths r1 23 (0 dodatkowych) / paths po korekcie 36 (+13). Dodatkowe commity: 1fcfbac51667 3264ae0c5183 426836fa988e 63f633d5bd24 686fe3107505 6893740900a7 7c048fb4d61e 96355669ad5c b31bb02942cb cd9674686c75 cdc84f39c377 d001530e916b fd0740bcd4c8 (13 z 100).
   - metoda A (`--no-merges`, diff względem rodzica): 8 / 8 / 9 (+1: 98d20563ef8c, rust-renderer.yml). Zgodne z 10-operator-r1.md.
   - Liczby 67 / 67 / 72 i +5 usunięto jako nieodtwarzalne tą metodą.
2. (fałszywy opis kroku) Zdanie "krok node --test czyta 3: code-language, msrv, tauri-windows" jest błędne. Sprawdzono wykonaniem: `loadRepoInputs()` z tools/check-dom-harness-ci.mjs zwraca 12 tekstów (wszystkie .github/workflows/*.yml, także frontend-v2.yml). Krok "Testy frontend-v2 (node --test)" uruchamia check-dom-harness-ci.test.mjs, którego testy "real repo" wywołują loadRepoInputs, więc czyta wszystkie 12. Poprawiono zdanie w 12-obrona-r1.md (odpowiedź 4) i sekcję "Pomiar PO" w 10-operator-r1.md.
3. (luka F2, szablon i konkatenacja) Luka potwierdzona na commicie r1 i zamknięta. Scratch repo z prawidłowym ROOT (`resolve(dirname(fileURLToPath(import.meta.url)), '../../..')`, docs/x.md i gra/src/x.ts poza paths):
   - `readFileSync(\`${ROOT}/docs/x.md\`)` i `readFileSync(ROOT + '/docs/x.md')`: r1 reads: (brak), unresolved: 0 (cicho zielono). r2: reads docs/x.md, a test czerwieni się "read outside the paths".
   - Poprawka: szablon lub konkatenacja będące pierwszym argumentem wywołania API plików (FILE_API_RE: readFileSync, readdirSync, existsSync, statSync, import(), ...) są wyliczane tak jak argument konstruktora ścieżki (evalExpr: szablon z `${}`, `+` przez splitConcat, toText). Część nieznana = nierozstrzygnięte (wpis z celem i powodem, albo czerwień).
   - Wykryte przy tym dwa błędy poza listą: (a) `fileURLToPath` katalogu daje ścieżkę z końcowym '/', więc sprawdzenie przodka (`feDir` w `abs`) nie działało i skaner przechodził cały repo (r1: `new URL('../../../', import.meta.url)` dawał fałszywe odczyty wszystkich plików). Naprawiono: `abs = path.resolve(abs)` w classify, fixtura "trailing slash" (test 33). (b) szablon `gra/...${x}` był pomijany przez regułę gra/ dla literałów; teraz jest odczytem z dysku, a pinem tylko w git.
   - Wyjątki: 9 nowych wywołań (main.mapView.test.mjs: tmp; dom-harness/png-diff-map.test.mjs: tmp (2); i18n-engine-values.test.mjs: locales; verify-repin-r4-exclusions.test.mjs: src (2); check-no-logic-imports.mjs: [src-tauri/frontend-v2, locales] (sonda istnienia, zmierzona hakiem existsSync); check-frontend-ci-paths.mjs: none (2), normalizacja i łączenie ścieżek bez odczytu). Usunięto 1 wpis stale (`fileURLToPath(value.url)` w skanerze, już nieobecny). Razem: 291 wpisów w 78 plikach (r1: 283 w 74). Wpisy nie zmieniły istniejących celów.
   - Dowód mutacjami na kopiach (oryginał nietknięty): usunięcie obsługi wywołań API plików -> 11 czerwonych testów (w tym fixtury 27-30, 32); pin dla każdego gra/ -> 9 czerwonych (w tym 24, 25, 32); usunięcie normalizacji ścieżki -> 7 czerwonych (w tym 33). W kopiach dodatkowo czerwienią testy "real repo" (inny układ katalogów kopii), co nie zależy od mutacji.
4. (zawężenie pinu gra/) Zrobione. `isGitCall` (wiersz) zastąpiono przez `gitCallSpans` i `isPinAt`: pin tylko wewnątrz listy argumentów wywołania git (execFile/execFileSync/spawn/spawnSync/exec/execSync, program `git` albo komenda `git …`, a w liście słowo show/archive/ls-tree/cat-file). Odczyt gra/ w tej samej linii poza taką listą jest czerwienią.
   - Dowód g3 na r1 i r2: `execFileSync('git',['show','HEAD:gra/src/x.ts']);readFileSync(join(ROOT,'gra/src/x.ts'));` -> r1: reads (brak), pin (cicho zielono); r2: reads gra/src/x.ts (czerwień "read outside the paths"). Test: "objection 5 (gra)", "gitCallSpans: ..." (testy 25, 32).
   - Luka otwarta jawnie (BLOKADY 3): pin obejmuje każde odwołanie gra/ w liście argumentów wywołania git, także w opcjach (np. `{ cwd: join(ROOT,'gra') }`); wymuszenia "tylko literał argumentu" nie wprowadzono.
   - BLOKADY 3 w 10-operator-r1.md, odpowiedź 5 i opis pinu gra/ w 12-obrona-r1.md poprawione (pin nie "w tej samej linii").
5. (nit) 10-operator-r1.md: "16/16" oznaczono jako stan przed korektą r1 (po r1: 27/27, po r2: 35/35). "745 dodanych linii w 3 plikach" to stan commita c48938ad8 i cb70b9b84; na 361864d31: 1003 w 3 plikach; 0 trafień we wszystkich trzech (`check-new-code-en.mjs --base 290eb9f81 --head <sha>`). Liczba dla commita tej rundy: w polu summary odpowiedzi (liczona po commicie). Dodatkowo "669 testów" oznaczono jako stan c48938ad8 (po r1: 680/679, po r2: 688/687/0/1).
6. (nit, proces) 11-evaluator-r1.md (wynik Ewaluatora r1, STATUS: FAIL, pkt 1-8) dodany do commitu w runs/<ID>, treść bez zmian.

## Pozostałe ustalenia tej rundy

- Pozostała luka F2 (jawna, BLOKADY 1): argument API plików będący nazwą zmiennej bez znanej wartości (np. `readFileSync(file)` w pętli) nie jest sprawdzany przez skaner. Zmierzono w kopii (nie w repo): 114 takich wywołań w 45 plikach, głównie zmienne pętli i parametry pomocników. Obsługa wymagałaby 114 wpisów z celami albo przepisania wywołań na jawne ścieżki; nie wykonano w tej rundzie, bo to decyzja zakresu (także dla Final Control). Pozostają też stałe przypisane do `const` i czytane później (np. `const p = \`${dir}/x\`; readFileSync(p)`), które nie są wyliczane, gdy wartość nieznana.
- Literały ścieżek poza prefiksami TOP_DIRS/./ ../ poza wywołaniem nie są odczytami (stan r1, bez zmiany).

## Testy i bramki (commit r2 = working tree tej rundy, po ostatniej edycji komentarza)

- node --test tools/check-frontend-ci-paths.test.mjs: 35/35 (r1: 27/27; r1 przed korektą: 16/16).
- Pełny krok "Testy frontend-v2 (node --test)" odtworzony poleceniem z workflow (find src tools -name '*.test.mjs' | sort; 74 pliki): 688 testów, 687 zielonych, 0 czerwonych, 1 pominięty (r1: 680 / 679 / 0 / 1).
- node tools/check-frontend-ci-paths.mjs (CLI): exit 0, "files scanned: 450; reads outside frontend-v2: 88 (wszystkie w paths); gra/ pin references: 65; unresolved calls (with exceptions): 352". Liczby odczytów i pinów bez zmian względem r1.
- node --test tools/bramki-przed-push.test.mjs (repo root): 44/44.
- actionlint .github/workflows/*.yml: exit 0. tools/cargo-locked-check.mjs: naruszeń=0.
- git diff --check (drzewo i indeks): OK.
- tools/i18n/check-new-code-en.mjs --base 290eb9f81: 0 trafień (zob. pkt 5).
- npm run typecheck: exit 0. npm run check: exit 0 (verify-pin-copies, verify-repin-ui2/ui3/r4-exclusions, verify-port-completeness OK, check-no-logic-imports z targetami src index.html vite.config.ts).
- Harnessy Playwright (harness:mapa-duza, harness:newgame) nie uruchomione (wymagają Chromium; poza bramkami dispatchu). F6 (przebieg CI po pushu): NIE WYKONANO.

## BLOKADY / ograniczenia (jawnie)

1. Skaner nie rozstrzyga argumentów API plików będących nazwami zmiennych bez znanej wartości (114 wywołań, pkt "Pozostałe") oraz stałych z nieznaną częścią czytanych później. To luka wobec F2; zamknięcie wymaga decyzji zakresu (wpisy vs przepisanie).
2. Cele odczytu w wyjątkach są deklaracjami z przeglądu (r1, BLOKADY 1), nie dowodem statycznym. Dodane w r2: check-no-logic-imports.mjs cel sprawdzony hakiem existsSync (10 sond poza src/: locales/ w repo root); verify-repin-r4-exclusions: 33 ścieżki ledgera pod src/ (sprawdzone).
3. Pin gra/: obejmuje każde odwołanie gra/ w liście argumentów wywołania git (także opcje, np. cwd); literał-only nie wymuszony (pkt 4).
4. Lokalne bramki dla nowych ścieżek (node --test i npm run check dla plików frontend-v2 czytanych przez workflow) nadal tylko w CI (r1, BLOKADY 3, DO DECYZJI właściciela; mapa bramek bez zmian).
5. Koszt CI objęcia 11 plików workflow: +13 uruchomień w 100 ostatnich commitach wip (metoda B), +1 (metoda A); zakres to decyzja właściciela.
6. Atrybucja commitu: system wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`, dispatch żąda literalnie `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano wersję systemową (jak w r1); zmiana wymaga decyzji właściciela (DO DECYZJI).

## RUNDY
2/5 (Operator r2). Po Evaluatorze r2 i Final Control: kolejne rundy tylko przy FAIL.

## NASTĘPNY KROK
Evaluator r2 na nowym SHA (ten sam ID i gałąź; wynik zapisać i zacommitować w runs/<ID>), potem Final Control. Bez merge, PR, push i deployu bez osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
