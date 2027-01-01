STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-KOLEJKA-GALEZIE-20261231
GOAL: push na rust-port-wip/claude-* nie uruchamia pełnego CI; CI na rust-port-wip/civ3-claude-20261220 bez zmian; każdy workflow uruchamialny ręcznie (workflow_dispatch); brak fałszywej zieleni.
ZMIANY/COMMIT: runda 2 obrony. Baza rundy: e69560e61d64d9484e770d51dd5d729a520c285d (gałąź claude-wip/d5-kgal). Zmiany kodu: brak (.github/workflows/**, tools/**, src-tauri/frontend-v2/tools/** i gra/ nietknięte). Zmiana: dopisanie tego raportu (16-obrona-r2.md) z tabelą K1 i zapisem K2/K1 oraz korektą liczby commitów (zarzut 4). Commit zawiera wyłącznie 16-obrona-r2.md. Pliki 10-13 i 15 pozostają nieśledzone i nie są w commicie.

## Odpowiedzi na zarzuty Evaluatora r2 (15-evaluator-r2.md)

1. PRZYJMUJĘ — brakujący artefakt K1. Tabela 14 workflowów z wyzwalaczami przed i po (plik:linia) jest w sekcji „Tabela K1” poniżej, w katalogu runu. Dowód: `git diff 7a578196ce e69560e61d -- .github/workflows/` pokazuje wyłącznie dodane linie `branches-ignore` i `workflow_dispatch` (plus dwie zmienione linie: code-language.yml:74 i komentarz tools-testy.yml). Tabela jest zweryfikowana przez `grep -nE` na obu stanach (przed: 7a578196ce, po: e69560e61d). tauri-windows.yml ujęty jako bez zmian (linie 4-6).

2. PRZYJMUJĘ — zapis weryfikacji K2 w raporcie. Punkty i wyniki w sekcji „Weryfikacja K2” poniżej: code-language.yml:74 (fallback na zerowy SHA, bramka w trybie zerowej bazy w tej rundzie: 0 trafień, 1134 linie w 22 plikach, rc=0), code-language.yml:31-32 (grupa współbieżności per run_id dla zdarzeń innych niż pull_request, cancel-in-progress: false), tauri-gpu3d.yml:313 (warunek `github.event_name == 'workflow_dispatch' && inputs.testy_ignorowane`, linia poza diffem, istniał przed zmianą).

3. DO DECYZJI CZŁOWIEKA — luka w bramce KOD-EN dla gałęzi claude-*. Zarzut jest trafny co do faktów (potwierdzone, patrz sekcja „Luka KOD-EN przy scaleniu”), ale wybór między akceptacją luki, dodaniem kroku na civ3 a innym rozwiązaniem należy do orkiestratora. Tego nie zmieniam w tej rundzie (brak zmiany w code-language.yml bez decyzji). Uwaga: opcja „integracja wyłącznie przez PR” NIE zamyka luki w całości (patrz sekcja poniżej).

4. PRZYJMUJĘ — liczba commitów. Operator r2 podawał 3 dla stanu 9e18f5fcbc (gałąź w chwili pisania raportu); Evaluator r2 sprawdzał e69560e61d, gdzie dochodzi commit z raportem, więc 4. Polecenie i wyniki dla obu stanów (ta sama komenda, ta runda):
   `node tools/i18n/check-new-code-en.mjs --mode error --fallback-base origin/main --base-candidate refs/remotes/origin/rust-port-wip/civ3-* --own-branch rust-port-wip/claude-d5-kgal --push --base 7a578196ce`
   - HEAD 9e18f5fcbc: `0 hit(s); 303 in-scope added line(s) in 15 file(s) checked; own commits 3; ... rc=0`
   - HEAD e69560e61d: `0 hit(s); 303 in-scope added line(s) in 15 file(s) checked; own commits 4; ... rc=0`
   Liczba 3 odpowiada commitom bez merge na 7a578196ce..9e18f5fcbc: cfd153a055 (dispatch), bc75adce64, 9e18f5fcbc. Liczba 4 dodaje e69560e61d (raport).

## Tabela K1: wyzwalacze przed i po

Przed = 7a578196ce, po = e69560e61d. Numery linii: plik:linia w danym stanie. „ignore” = linie `branches-ignore` (po), dodane w tej zmianie. Zmiany pull_request i paths nie istnieją w diffie (diff dotyczy wyłącznie wstawionych linii branches-ignore/workflow_dispatch oraz code-language.yml:74 i komentarza w tools-testy.yml). Brak `schedule:` we wszystkich 14 plikach (grep: pusty wynik).

| Plik | push przed → po | branches-ignore (po) | pull_request przed → po | workflow_dispatch przed → po |
|---|---|---|---|---|
| actionlint.yml | 14 → 14 | 16-17 | 18 → 21 | 22 → 25 |
| bridge-contract.yml | 40 → 40 | 42-43 | 27 → 27 | 53 → 56 |
| cargo-locked.yml | 17 → 17 | 19-20 | 9 → 9 | 25 → 28 |
| code-language.yml | 10 → 10 | 12-13 | 4 → 4 | brak → 19 (nowy) |
| dependency-audit.yml | 20 → 20 | 22-23 | 14 → 14 | 26 → 29 |
| frontend-v2.yml | 44 → 44 | 46-47 | 18 → 18 | 70 → 73 |
| msrv.yml | 18 → 18 | 20-21 | 4 → 4 | 32 → 35 |
| rust-engine.yml | 12 → 12 | 14-15 | 4 → 4 | 20 → 23 |
| rust-lint.yml | 16 → 16 | 18-19 | 4 → 4 | 28 → 31 |
| rust-renderer.yml | 19 → 19 | 21-22 | 4 → 4 | 34 → 37 |
| tauri-gpu3d.yml | 100 → 100 | 102-103 | 87 → 87 | 113 → 116 |
| tauri-windows-check.yml | 44 → 44 | 46-47 | 15 → 15 | 73 → 76 |
| tools-testy.yml | 39 → 39 | 42-43 | 40 → 44 | 41 → 45 |
| tauri-windows.yml | 5-8 (branches: autobot/real24-staging, paths) bez zmian | brak (bez zmian) | brak | 4 bez zmian |

Wnioski K1:
- push na rust-port-wip/claude-*: wykluczony we wszystkich 13 plikach z pushem (glob `rust-port-wip/claude-*` pasuje do rust-port-wip/claude-d5-kgal, nie pasuje do rust-port-wip/civ3-claude-20261220, main, autobot/real24-staging; sprawdzone skryptem fnmatch w tej rundzie).
- push na civ3-claude-20261220: zachowany, paths bez zmian (diff), uruchamia się jak przedtem.
- pull_request i schedule: bez zmian (brak schedule w żadnym pliku).
- main, parity-v2, autobot/*: zachowanie bez zmian (branches-ignore wyklucza tylko claude-*).
- Nowe wyzwalacze: workflow_dispatch w code-language.yml:19 (jedyna nowość; pozostałe już go miały lub dostały tylko w tabeli).
- tools-testy.yml ma `push:` bez filtra gałęzi przed zmianą; po zmianie `branches-ignore` z claude-* — bez wpływu na inne gałęzie.

## Weryfikacja K2 (zdarzenia ręczne, workflow_dispatch)

- code-language.yml:74 `BASE_SHA: ${{ github.event.pull_request.base.sha || github.event.before || '000...0' }}`. Przy workflow_dispatch `github.event.before` jest puste, więc wybierana jest ścieżka zerowej bazy. Wynik tej rundy (HEAD e69560e61d): `node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --own-branch rust-port-wip/claude-d5-kgal` → `new-code-en: 0 hit(s); 0 warning(s); 1134 in-scope added line(s) in 22 file(s) checked; own commits 20; merges not linted 2; ... mode=error`, rc=0. Nie ma fałszywej zieleni: tryb error, 0 trafień przy 1134 sprawdzonych liniach.
- Grep `github.event.before|github.event.pull_request` po .github/workflows: jedyne wystąpienie w wyrażeniu to code-language.yml:74; code-language.yml:24 i :67 to komentarze. Inne workflowy tych wyrażeń nie używają.
- code-language.yml:31-32 `concurrency: group: ${{ github.event_name == 'pull_request' && ... || format('code-language-push-{0}', github.run_id) }}`, `cancel-in-progress: ${{ github.event_name == 'pull_request' }}`. Dla workflow_dispatch grupa zawiera run_id, a cancel-in-progress ma wartość false: ręczny run nie anuluje innych runów i nie jest anulowany przez późniejszy push.
- tauri-gpu3d.yml:313 `if: github.event_name == 'workflow_dispatch' && inputs.testy_ignorowane` — warunek istniał przed zmianą (hunk diffu tylko przy linii 98-102), nie zmieniany.
- Nie uruchamiano runów na GitHubie (brak pusha i rerunów zgodnie z dispatchem). Faktyczne zachowanie Actions (czy push na claude-* nie startuje, czy push na civ3 startuje, czy dispatch działa w UI/API) pozostaje do sprawdzenia po integracji; to ograniczenie raportowane jako NIEZMIERZONE LOKALNIE.

## Luka KOD-EN przy scaleniu (zarzut 3, fakty)

- code-language.yml:68-70 (komentarz przy kroku „Lint added lines”): krok działa bez `--check-merged-side`; lokalna bramka ten flagę przekazuje, CI nie.
- tools/i18n/check-new-code-en.mjs:96-97: „Merge heads, only with --check-merged-side (the local gate passes it; CI does not)”; :108-109: bez flagi merge jest sprawdzany tylko na ścieżce pierwszego rodzica, druga strona nie jest sprawdzana.
- tools/bramki-przed-push.test.mjs:1057-1058: test potwierdza, że lokalne flagi zawierają `--check-merged-side`, a CI-owe nie.
- Przed zmianą push na claude-* uruchamiał tę bramkę na własnych commitach claude-*. Po zmianie commity claude-* nie są sprawdzane na pushu; sprawdzane są na pull_request (gdy ścieżki pasują) i na workflow_dispatch.
- Integracja w dokumentacji: docs/decyzje/R-PROC-AUTOBOT.md:699 (pkt 9) mówi o scalaniu `git merge --no-ff`; nie ma tam wymogu PR. Bezpośredni push scalenia na civ3 jest więc możliwy i nie sprawdzi linii wniesionych z claude-*.
- Korekta względem zarzutu 3: „integracja wyłącznie przez PR” nie zamyka luki w całości. Przy scaleniu --no-ff w gałęzi PR linie z drugiej strony scalenia też nie są sprawdzane (tryb bez flagi, patrz check-new-code-en.mjs:108-109). Luka zamyka się dopiero przy commitach claude-* nieprzeniesionych przez merge (rebase/ff) albo lokalnej bramce z --check-merged-side, która jest jedyną blokującą kontrolą tych linii.

Opcje do decyzji orkiestratora (nie wybrane przeze mnie):
(a) zaakceptować lukę i zapisać warunek: linie claude-* są kontrolowane lokalnym gate z --check-merged-side przed pushem na claude-*;
(b) dodać na civ3 (push i pull_request) krok z --check-merged-side; zmiana w .github/workflows/code-language.yml, wymaga nowego testu w tools/;
(c) przywrócić wykluczenie claude-* tylko dla pushu na claude-* w innym, osobnym tematie.

## Testy i bramki w tej rundzie

- `node tools/ci-wyzwalacze.mjs` → `ci-wyzwalacze: OK`, rc=0 (przy poprzednim uruchomieniu rc=0).
- `node --test tools/ci-wyzwalacze.test.mjs` → `# pass 11`, `# fail 0`.
- `node tools/i18n/check-new-code-en.mjs ...` (zero-base, HEAD e69560e61d) → 0 trafień, 1134 linii w 22 plikach, rc=0 (wynik powyżej).
- KOD-EN push (--base 7a578196ce --push): 9e18f5fcbc → 303 linie, own commits 3; e69560e61d → 303 linie, own commits 4; rc=0 w obu.
- `git diff --check 7a578196ce e69560e61d` → rc=0.
- Fnmatch `rust-port-wip/claude-*` względem gałęzi: claude-d5-kgal → true; civ3-claude-20261220, main, autobot/real24-staging → false.
- Cargo: nie uruchamiano (brak zmian w kodzie Rust, brak natywnej aplikacji Tauri); CARGO_TARGET_DIR nie tworzono, nic do usunięcia.
- Worktree tematu nie usunięto; gałąź claude-wip/d5-kgal przywrócona do stanu wejściowego (HEAD na gałęzi, nie detached).

## BLOKADY

- Zarzut 3 (luka KOD-EN przy scaleniu): DO DECYZJI CZŁOWIEKA / orkiestratora; opcje (a)-(c) powyżej. Nie blokuje bramek tego tematu, blokuje READY_FOR_DEPLOY, dopóki decyzja nie zostanie zapisana.
- Niezmierzone lokalnie: faktyczne zachowanie GitHub Actions (wymaga runu na GitHubie, poza zakresem tego tematu).
- Ograniczenie z bc75adce64 (bez zmian): istniejące gałęzie claude-* bez tej zmiany dalej uruchamiają CI, bo GitHub czyta workflow z wypychanej gałęzi.

RUNDY: 2/10 (obrona r2)
NASTĘPNY KROK: Evaluator r3 sprawdza tabelę K1 i zapis K2 oraz poprawione liczby (zarzut 4). Orkiestrator rozstrzyga zarzut 3 (opcja a/b/c), decyzja zapisana w raporcie przed READY_FOR_DEPLOY. Final Control r3 po Evaluatorze.
DEPLOY/PUSH: NIE WYKONANO
