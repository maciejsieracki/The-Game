STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-KOLEJKA-GALEZIE-20261231
GOAL: Push na gałęziach rust-port-wip/claude-* nie uruchamia pełnego CI; CI na rust-port-wip/civ3-claude-20261220 bez zmian; każdy workflow uruchamialny ręcznie (workflow_dispatch); brak fałszywej zieleni przy ręcznym uruchomieniu.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Zbadany stan: 08c532dc48fe94bfeb67b7ce337443d80c7ceef8 (gałąź claude-wip/d5-kgal). Merge-base z 7a578196ce: 7a578196ce. Zakres diff 7a578196ce..08c532dc48 mieści się w allowlistcie (.github/workflows/**, tools/**, src-tauri/frontend-v2/tools/**, katalog runu): 18 plików, 445 wstawień, 2 usunięcia; gra/ bez zmian (0 plików). Poza allowlistą: 0 plików.
TESTY: patrz tabela poniżej (K1-K4) oraz sekcja „Weryfikacja zarzutów”.
BLOKADY: brak blokad technicznych. Nie da się zmierzyć w GitHub Actions (push i uruchomienie CI są poza zakresem tej sesji): zachowanie wyzwalaczy na żywym GitHubie, czytanie workflow z wypychanej gałęzi, skutek dla gałęzi już istniejących. Zmierzono statycznie (diff, grep, parser strażnika, symulacja skryptu lokalnie).
RUNDY: 2/10 (kolejna runda dopiero po decyzji orkiestratora w sprawie zarzutu 3)
NASTĘPNY KROK: Orkiestrator rozstrzyga zarzut 3 (opcje a/b/c z obrony r2). Po decyzji: integracja orkiestratora (poza FC), potem osobna autoryzacja deploy/push.
DEPLOY/PUSH: NIE WYKONANO

## Kryteria końca (dispatch 00-dispatch.md, K1-K4) — pomiar ponowny na 08c532dc48

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: tabela wyzwalaczy przed/po (plik:linia) | `git diff 7a578196ce 08c532dc48 -- .github/workflows/`: tylko wstawione `branches-ignore` (+ `rust-port-wip/claude-*`), `workflow_dispatch:` w code-language.yml:19, zmiana code-language.yml:74 i komentarz tools-testy.yml. Spot-check `grep -nE '^  (push\|pull_request\|workflow_dispatch):'` na HEAD i 7a578196ce dla actionlint, code-language, tools-testy, tauri-gpu3d, tauri-windows: numery w tabeli 16-obrona-r2.md zgodne. Tabela 14 plików obecna w 16-obrona-r2.md, sekcja „Tabela K1”. Brak `schedule:` we wszystkich plikach (grep: 0). | spełnione |
| K1: push na claude-* nie uruchamia | `branches-ignore: "rust-port-wip/claude-*"` w 13 plikach z pushem; `node tools/ci-wyzwalacze.mjs` rc=0 (`ci-wyzwalacze: OK`). Glob sprawdzony testem: pasuje do claude-*, nie pasuje do civ3-claude-20261220. | spełnione (statycznie) |
| K1: push na civ3-claude-20261220 jak przedtem (te same paths) | Diff nie zmienia żadnej linii `paths:`; strażnik „push does not cover rust-port-wip/civ3-claude-20261220” nie zgłasza naruszeń dla żadnego pliku. tauri-windows.yml (branches: autobot/real24-staging) bez zmian. | spełnione (statycznie) |
| K1: pull_request i schedule bez zmian | Diff: brak zmian w blokach pull_request; schedule: 0 wystąpień we wszystkich 14 plikach. | spełnione |
| K1: main, parity-v2, autobot/* bez zmiany zachowania | Dodany tylko filtr `branches-ignore` ograniczony do claude-*; glob nie obejmuje tych gałęzi (sprawdzone testem strażnika). | spełnione (statycznie) |
| K2: workflow_dispatch obecny wszędzie | `grep -c '^  workflow_dispatch'` = 1 w każdym z 14 plików. | spełnione |
| K2: code-language.yml:74 (zerowy SHA, zdarzenia ręczne) | `node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --own-branch claude-wip/d5-kgal`: rc=0, „0 hit(s); 1134 in-scope added line(s) in 22 file(s)”. Bez fałszywej zieleni: skrypt wykonał pełny przebieg. | spełnione |
| K2: code-language.yml:31-32 (współbieżność ręcznie) | `group` zależy od run_id dla zdarzeń innych niż pull_request; `cancel-in-progress: ${{ github.event_name == 'pull_request' }}` = false dla workflow_dispatch. Odczyt z pliku. | spełnione |
| K2: tauri-gpu3d.yml:313 (warunek ręczny) | Linia 313 w HEAD = `if: github.event_name == 'workflow_dispatch' && inputs.testy_ignorowane`; w 7a578196ce ta sama linia jest na 310; input `testy_ignorowane` zdefiniowany (linia 118). Przesunięcie o 3 wiersze wynika z wstawki w tym samym pliku (hunk :98), nie ze zmiany warunku. | spełnione |
| K2: brak innych odwołań do github.event.before | `grep` po .github/workflows i .github/scripts, tools: jedyne odwołania to code-language.yml:69/74 (HEAD: 74). | spełnione |
| K3: strażnik w tools/ z mutacją | tools/ci-wyzwalacze.mjs + tools/ci-wyzwalacze.test.mjs: `node --test tools/ci-wyzwalacze.test.mjs` 11/11 ok, w tym mutacje: nowy workflow z pushem obejmującym claude-* (test 7), brak workflow_dispatch (test 8), push z listą gałęzi obejmującą claude-* (test 9), usunięcie wykluczenia z istniejącego workflow (test 11). | spełnione |
| K4: actionlint rc=0 | `actionlint .github/workflows/*.yml`: rc=0, brak wyjścia. | spełnione |
| K4: tools/**/*.test.mjs zielone | `node --test` na 27 plikach tools/**/*.test.mjs: tests 902, pass 902, fail 0, skipped 0. | spełnione |
| K4: src-tauri/frontend-v2/tools/*.test.mjs (po npm ci) | `npm ci --ignore-scripts` w worktree src-tauri/frontend-v2 (ścieżka worktree FC, usunięta): rc=0, 0 vulnerabilities. `node --test` na 35 plikach: tests 339, pass 334, fail 0, skipped 5 (wskazane przez runner jako pominięte, nie błędy). | spełnione (5 pominiętych, 0 błędów) |
| K4: ci-logi-guard rc=0 | `node tools/ci-logi-guard.mjs`: rc=0, „ci-logi-guard: ok (14 workflows, 34 jobs)”. | spełnione |

Kryteria niemierzalne w tej sesji: rzeczywiste zachowanie GitHub Actions po wypchnięciu (push na claude-* bez uruchomienia, push na civ3 z uruchomieniem, ręczne uruchomienie przez workflow_dispatch) wymaga pusha i GitHub, a push jest zakazany. Zmierzono równoważnie przez diff, strażnik i symulację skryptu.

## Weryfikacja zarzutów (numer = numer zarzutu)

1. NAPRAW (wykonane w obronie r2, zweryfikowane). Tabela K1 jest w 16-obrona-r2.md, sekcja „Tabela K1”, i w katalogu runu; plik 14-operator-r2.md jest w repo. Spot-check numerów linii zgodny z HEAD i 7a578196ce. Plik 17 (niniejszy raport) zapisany w katalogu runu poza commitem.

2. NAPRAW (wykonane w obronie r2, zweryfikowane). Sekcja „Weryfikacja K2” w 16-obrona-r2.md obejmuje code-language.yml:74, code-language.yml:31-32 i tauri-gpu3d.yml:313. Wyniki zgodne z pomiarem powyżej (zerowa baza: rc=0, 0 trafień, 1134 linie w 22 plikach).

3. DO DECYZJI CZŁOWIEKA (orkiestrator). Fakty potwierdzone na 08c532dc48:
   - code-language.yml:68-70: krok uruchamiany bez --check-merged-side (komentarz w pliku, linia 68 „The step runs without --check-merged-side”).
   - tools/i18n/check-new-code-en.mjs:96-97 (flaga tylko dla lokalnej bramki, CI jej nie używa) i komentarz linii 108-110 („CI runs without the flag”; w obronie podano 108-109, właściwa linia to 110).
   - tools/bramki-przed-push.test.mjs:1057-1058: test potwierdza, że CI nie przekazuje --check-merged-side.
   - R-PROC-AUTOBOT.md:699: scalanie `git merge --no-ff`.
   - code-language.yml:11-13: wykluczenie claude-* dotyczy też push, więc linie z gałęzi claude-* nie są już lintowane przy ich push. Przed zmianą (7a578196ce) push na claude-* uruchamiał lint. Zmiana otwiera lukę: po bezpośrednim pushu integracyjnym do civ3 linie scalone z claude-* nie są sprawdzane przez żadne zdarzenie.
   Uwaga do wyboru opcji (nie jest to ustalenie FC): obrona twierdzi, że integracja przez PR też nie zamyka luki. Dla PR, którego head jest gałęzią claude-*, zdarzenie pull_request liczy commity z zakresu base..head jako własne (gałąź nie jest kandydatem civ3-*), więc jego linie są lintowane. Luka dotyczy głównie scalenia lokalnego (merge --no-ff) wypchniętego na gałąź, która nie jest claude-*. Nie zweryfikowano tego przypadku symulacją. Orkiestrator powinien to uwzględnić przy wyborze opcji (a) akceptacja z warunkiem lokalnej bramki, (b) krok na civ3 z --check-merged-side, (c) inne rozwiązanie. Nie zmieniono code-language.yml.

4. NAPRAW (wykonane w obronie r2, zweryfikowane). Ponownie zmierzono tą samą komendą (`--mode error --push --base 7a578196ce --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --own-branch claude-wip/d5-kgal`):
   - HEAD 9e18f5fcbc: rc=0, 0 trafień, 303 linie w 15 plikach, own commits 3.
   - HEAD e69560e61d: rc=0, 0 trafień, 303 linie w 15 plikach, own commits 4.
   Liczby zgodne z obroną.

## Wniosek
Kryteria K1-K4 spełnione w zakresie mierzalnym statycznie i lokalnie. Zarzuty 1, 2 i 4 wykonane i zweryfikowane. Zarzut 3 (luka KOD-EN dla scaleń z claude-*) jest rzeczywisty i wymaga decyzji orkiestratora przed integracją; nie wymaga kolejnej rundy obrony, bo obrona nie ma kodu do poprawy bez decyzji. Werdykt PASS-WITH-NOTES, defenseNeeded=false.
