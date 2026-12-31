# 16-obrona-r2 — R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231
GOAL: Żaden test nie jest tracony przez limit joba: suma limitów w każdej części mieści się w jej timeout.
ZMIANY/COMMIT: gałąź claude-wip/d5-macierz, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-macierz. Baza 625e500a. Commit kodu 35e7cf1879 (pliki: `.github/workflows/tauri-gpu3d.yml`, `tools/ignorowane-testy.mjs`, `tools/ignorowane-testy.test.mjs`). Ten raport jest w osobnym commicie po kodzie. Allowlista po rundzie 2 wraca do zakresu z dispatchu: wyłącznie job `ignorowane` w workflow, `tools/ignorowane-testy*.mjs` i lista, katalog runu. Job `ignorowane-plan` z 14-operator-r2 został usunięty w tej rundzie; raport 14-operator-r2.md opisuje stan sprzed tej poprawki i jest tu nieaktualny w punkcie o jobie planu. Nie dotknięto gra/, nie użyto git add -A, nie pushowano, nie uruchamiano Cargo ani natywnej aplikacji.
TESTY:
- `node tools/ignorowane-testy.mjs --straznik` = `ignorowane-testy: OK: 17 #[ignore] w zrodle, 17 wpisow na liscie, wszystkie z powodem`, exit 0.
- `node tools/ignorowane-testy.mjs --grupy` = `["src-tauri|gpu3d|lib|dev","src-tauri|gpu3d|lib|release","rust-port/renderer|-|test:pick_terrain_accel|release","rust-port/renderer|-|test:view_frame_objects|release","rust-port/renderer|gpu|test:view_frame_objects|dev"]`, 5 grup, zgodne z listą statyczną w macierzy.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: tests 767, pass 767, fail 0, exit 0.
- Nowe testy `checkMatrix`: prawdziwy workflow = brak problemów; mutacja (brak grupy w macierzy) = czerwono i nazwana grupa; mutacja (grupa dwa razy) = czerwono; mutacja (macierz nie jest listą statyczną, `fromJSON`) = czerwono.
- Testy `checkTimeBudgets` (mutacja timeout 360 → 200) nadal czerwone i nazwane.
- `actionlint .github/workflows/tauri-gpu3d.yml`: exit 0.
- `git diff --check 625e500a..HEAD -- . ':!dyspozycje'`: exit 0.
- `node tools/i18n/check-new-code-en.mjs --base 625e500a8d9f6aa685dfd9642d9dce8fd069f11d` na HEAD 35e7cf1879: `new-code-en: 0 hit(s); 0 warning(s)`, exit 0 (poprzednio 11 ostrzeżeń).
- Nie uruchamiano testów GPU ani natywnej aplikacji; katalog CARGO_TARGET_DIR nie powstał (brak zmian w Rust).
BLOKADY: Brak technicznych. Pierwszy realny przebieg macierzy na runnerze z lavapipe wymaga ręcznego workflow_dispatch z testy_ignorowane=true po integracji (decyzja właściciela). Czasy testów i rezerwa konfiguracji 3600 s są szacunkiem, nie pomiarem (kod: `tools/ignorowane-testy.mjs:72–74`, komentarz "Estimate, not a measurement").
RUNDY: 2/10
NASTĘPNY KROK: Evaluator (runda 3, ten sam ID) sprawdza zgodność allowlisty i odpowiedzi z diffem 625e500a..35e7cf1879; potem Final Control (runda 2 lub 3 wg orkiestratora); integracja dopiero po nich. READY_FOR_DEPLOY nie wystawiono.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora (15-evaluator-r2)

1. PRZYJMUJĘ — allowlista rozszerzona poza dispatch. Naprawa wybrana w wariancie zgodnym z dispatchem: macierz jest statyczna w jobie `ignorowane`, job `ignorowane-plan` usunięty.
   - Dowód: `.github/workflows/tauri-gpu3d.yml:293` = `grupa:` z pięcioma kluczami grup w liście statycznej; `grep -n ignorowane-plan .github/workflows/tauri-gpu3d.yml` = 0 trafień; `grep -n "^    needs" .github/workflows/tauri-gpu3d.yml` = 0 trafień w jobie ignorowane.
   - Strażnik: `tools/ignorowane-testy.mjs` funkcja `checkMatrix` (linia ok. 396) sprawdza, że każda grupa z `planGroups` występuje w macierzy dokładnie raz i że macierz nie zawiera obcej grupy. Wywołanie w `straznik` razem z `checkTimeBudgets` (linia ok. 629).
   - Każdy job matrix uruchamia `--straznik` przed budową (krok "Guard list, matrix and time budgets" w jobie ignorowane).
   - Testy: patrz TESTY (4 testy `checkMatrix`, zielone).

2. PRZYJMUJĘ — nazwy nowego kodu przemianowane na angielskie: `sprawdzBudzety`→`checkTimeBudgets`, `budzety`→`budgets`, `wczytajListe`→`loadList`, `sprawdzListe`→`checkList`, dodatkowo `budzetGrupy`→`groupBudget`, `planGrup`→`planGroups`, `grupaBudowy`→`buildGroupKey`, `filtrujGrupe`→`filterGroup`, `czytajJob`→`readJob`.
   - Dowód: `tools/ignorowane-testy.mjs:377` = `export function checkTimeBudgets(`; `tools/ignorowane-testy.test.mjs` import `checkMatrix` i `checkTimeBudgets` (grep); checker na HEAD 35e7cf1879 = 0 ostrzeżeń (wynik w TESTY).

3. PRZYJMUJĘ (nota, bez poprawki w temacie) — polskie komunikaty sprzed tematu zostają poza diffem. Dowód: w diffie `625e500a..HEAD` każdy dodany komunikat jest po angielsku (`git diff ... | grep -E '^\+.*(blad: `|blad: .)'` pokazuje tylko pole obiektu `{ blad: ... }` z treścią angielską). Polskie `ignorowane-testy: blad:` zostały w liniach sprzed tematu, np. `tools/ignorowane-testy.mjs:603` (`LISTA_PLIK`) i `:617` (brak `#[ignore]`), oba w bazie 625e500a. Pole obiektu `blad` pochodzi z kodu bazowego (np. `:279` w bazie) i nie jest flagowane przez KOD-EN.

4. PRZYJMUJĘ (nota informacyjna, bez zmiany) — czasy są szacunkiem. Dowód: `tools/ignorowane-testy.mjs:72–74`: "Reserve for the steps before the build ... Estimate, not a measurement"; limit 900 s na test jest również z listy, nie z pomiaru (`tools/ignorowane-testy-lista.json` nie ma pola czasu). Koszt +30–40 min pozostaje szacunkiem, oznaczonym jako szacunek w BLOKADACH.
