> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 13 — Final Control, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-COMPARE-TREND-20261225
GOAL: Trend web_compare względem ostatniego zielonego przebiegu na wip (scena i ROI, było/jest/różnica, jedno ostrzeżenie), progi i wynik joba bez zmian (dispatch, GOAL).
ZMIANY/COMMIT: Final Control nic nie zmienił i nie commitował. Zweryfikowany stan: `d048e453b2b53382e48a6c53b853db94d28adf79` (claude-wip/d5-wc-trend); baza `c30a5820539ef0788df415a3f3cdd7f370e09ce6` jest przodkiem HEAD (merge-base = baza). Zakres 10 plików, wszystkie w allowliście: `.github/workflows/rust-renderer.yml`, `tools/web-compare-podsumowanie.mjs`, `tools/web-compare-podsumowanie.test.mjs`, `tools/bramki-przed-push.map.json`, katalog runu (00-dispatch, 10-operator-r1, 12-obrona-r1 + 3 pliki pomocnicze). `gra/`: 0 zmian. Worktree FC usunięty po raporcie.
TESTY: patrz tabela K1 poniżej. Skrócone: `node --test tools/web-compare-podsumowanie.test.mjs` 31/31; `node --test tools/*.test.mjs tools/i18n/*.test.mjs` 372/372; actionlint exit 0; `git diff --check` exit 0; KOD-EN `--base c30a58…` 0 trafień; bramki szybkie (runner `tools/bramki-przed-push.mjs --base c30a58…`) zielone, w tym rust-testy-po-lint, check-web-compare-high, web-compare-podsumowanie-skrypt/-testy, bramki-testy; frontend (typecheck, check, harness:i18n, newgame-rust-path) uruchomione ręcznie po `npm ci` w worktree, exit 0.
BLOKADY: brak blokad wykonawczych. Nie da się zmierzyć: (a) treści decyzji T1 (koszt/ryzyko) i wpisów rund w katalogu raportów — zgodnie z zakazem z dispatchu nie czytałem katalogu raportów; (b) cargo-testów renderera (nie ma w planie szybkim, zmiany nie dotykają `rust-port/`); (c) długich bramek frontendu (`frontend-v2-testy-node`, harnessy Playwright) — tylko CI. Dispatch (00-dispatch.md z gałęzi) nie zawiera dopisków rund; kryteria K1 są więc zestawem T1–T7 i ALLOWLISTA/GRANICE z dispatchu.
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora (FC nie integruje). READY_FOR_DEPLOY dopiero po integracji. Uwagi 2 i 5 poniżej są opcjonalne, nie blokują.
DEPLOY/PUSH: NIE WYKONANO

## 1. Tabela K1 (kryteria z dispatchu, zmierzone ponownie na d048e453)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| T1 źródło bazy: artefakt przez API albo plik w repo; decyzja z kosztem i ryzykiem w raporcie; `permissions` najwyżej `actions: read`, tylko w jobie | `git show d048e45:.github/workflows/rust-renderer.yml`: poziom workflow `contents: read` (l.36–37). Job `web-compare` ma `permissions: contents: read, actions: read` (l.178–181). Jedyne nowe kroki używające `gh`/`github.token` są w tym jobie (l.367–404, 436–470). Wybrany wariant (a): artefakt `web-compare-baseline-<run_id>` z ostatniego zielonego push na wip (`gh run list --status success --event push`, l.376; nazwa artefaktu l.469). | Spełnione w części mierzalnej. Treść decyzji (koszt/ryzyko) niezmierzona: patrz BLOKADY (a). |
| T2 szum z co najmniej 5 przebiegów wip przez gh api, linie MASKED i ROI; progi uzasadnione liczbami | `gh run view <id> --job <job> --log` dla 6 ostatnich zielonych push na wip: 51719566092, 51696516916, 51686292978, 51682977901, 51670077299, 51657566815. Własny parser (`/tmp/claude-0/s/978716030049/scratchpad/fc-r1-tools/noise.py`, klucz = krok + scena + etykieta ROI + nr wystąpienia). MASKED: 114, 114, 114, 112, 112, 112. ROI: 1566 ×3, 1496 ×3. Para 51686292978 / 51696516916: 114 scen i 1566 ROI, 0 różnic. Sześć przebiegów: 112 kluczy scen wspólnych dla wszystkich (0 różnic); 1496 kluczy ROI wspólnych (2 klucze MAE, maks. 0,01; 1 klucz SSIM, maks. 0,0001). Progi w skrypcie: MAE 0,05 i SSIM 0,001 (l.45–46), opisane jako przyjęte (l.39–44). | Spełnione. |
| T3 tabela „Worse than the last green run” (scena/ROI, było, jest, różnica); jedno `::warning::`; poprawa i brak zmian bez wierszy; brak bazy = jedno zdanie z powodem; nowa scena osobno | Symulacja summary z `--baseline` (7 scenariuszy pobrania + wysyłka): nagłówek l.259, kolumny `Scene | Item | Metric | Was | Now | Diff` (l.275), jedno ostrzeżenie trendu (l.314–317), „No baseline: <powód>” (l.261), „New scenes without a baseline” (l.285–287). Testy 368–501 zielone, w tym poprawa i szum poniżej progu (421). | Spełnione. Odstępstwo kosmetyczne: tekst „No baseline” to dwa zdania, nie jedno (uwaga 5). |
| T4 wynik joba bez zmian: pogorszenie w progach nie czerwieni, błąd pobrania nie czerwieni | Werdykt liczony tylko z FAIL (l.330–332); trend nie wchodzi do `verdict`. `main()` zwraca 0 (l.389–407). Krok pobrania: wszystkie ścieżki kończą `exit 0` (l.367–404). Symulacja 7 scenariuszy: exit 0 w każdym. Wysyłka bazy: `continue-on-error: true` (l.439, 466). `compare.mjs`, `run.sh`: 0 zmian. | Spełnione (uwaga 2). |
| T5 numer przebiegu i commit bazy w podsumowaniu | Symulacja z `info.json`: `Baseline: run x, commit y (last green run of the wip branch)` (l.265–266), powtórzone w ostrzeżeniu (l.316). | Spełnione. |
| T6 próbki: brak zmian, pogorszenie sceny, pogorszenie ROI przy dobrej scenie, poprawa, nowa scena, brak bazy, uszkodzona baza, szum poniżej progu; mutacja usuwająca porównanie ROI czerwieni | `node --test tools/web-compare-podsumowanie.test.mjs`: 31/31 pass. Testy: 368 (brak zmian), 380 (scena), 393 (ROI przy dobrej scenie), 411 (MAE), 421 (poprawa, szum), 433 (nowa scena), 447 (brak bazy), 450 i 471 (uszkodzone info.json i scena). Mutacja na kopii pliku: pętla porównania ROI (l.247) zastąpiona `[]` → `node --test`: 2 czerwone (21 i 29), 29 zielonych. | Spełnione. |
| T7 actionlint | `actionlint .github/workflows/rust-renderer.yml` → exit 0 | Spełnione. |
| T7 `node --test tools/*.test.mjs tools/i18n/*.test.mjs` | 372/372 pass, exit 0 | Spełnione. |
| T7 rust-testy-po-lint | `node --test tools/rust-testy-po-lint.test.mjs && node tools/rust-testy-po-lint.mjs` → zielone (runner). Testy cargo nie uruchamiane (BLOKADY (b)). | Spełnione (straznik). |
| T7 check-web-compare-high | `node tools/check-web-compare-high.mjs` i `node --test tools/check-web-compare-high.test.mjs` → zielone (runner). | Spełnione. |
| T7 mapa bramek | `node --test tools/bramki-przed-push.test.mjs` zielone (bramki-testy); `node tools/bramki-przed-push.mjs --base c30a58… --plan` poprawnie wybiera bramki; uruchomienie szybkich bramek: 15 zielonych. | Spełnione. |
| T7 KOD-EN z `--base <BAZA>` | `node tools/i18n/check-new-code-en.mjs --mode error --base c30a58…` → „0 hit(s); 462 in-scope added line(s) in 3 file(s)”, exit 0. | Spełnione. |
| T7 `git diff --check` | `git diff --check c30a58… d048e45` → exit 0. | Spełnione. |
| Allowlista i granice | `git diff --name-only c30a58… d048e45` → 10 plików, wszystkie w allowliście. `grep '^gra/'` → 0. Brak merge, PR, push; `web_compare` nie uruchamiany; natywnej aplikacji Tauri nie uruchamiano. | Spełnione. |
| Dodatkowo: bramki frontendu z planu (poza listą T7) | W worktree `npm ci` (53 pakiety). `npm run typecheck && typecheck:harness && check && harness:i18n && harness:i18n:mutate` → exit 0 (czerwienie w `mutate` są oczekiwane przez skrypt). `harness:newgame-rust-path --pin-dir` z pinem edb8fb56 (już lokalnie) → exit 0, 24/24. | Spełnione. |

## 2. Orzeczenie per zarzut

1. **NAPRAW (zrobione, zweryfikowane).** Warunki `now.mae === null` (l.209) i `now.ssim === null` (l.212), różnica „n/a” (l.277). Skrypt sprzed poprawki (1e3a2ca8d) z nowymi testami: test 29 czerwony; obecnie zielony. Teza odpowiedzi prawdziwa.
2. **NAPRAW (zrobione, zweryfikowane).** ROI bez pary: l.242–246 (`newRois`), l.289 (linia „New ROI without a baseline (not compared)”). Test 548; skrypt sprzed poprawki: test 31 czerwony.
3. **NAPRAW (zrobione).** `grep -rn "Measured on the wip" tools/` → 0 trafień. Nagłówek l.39–44: „adopted, not measured”, z liczbami z logów.
4. **NAPRAW (zrobione, liczby odtworzone niezależnie).** Para 51686292978 / 51696516916: 114 scen i 1566 ROI, 0 różnic. Drzewa pary identyczne: `rust-port/renderer` 9275a921, `rust-port/engine` 9ab7b980, `rust-port/view-model` aea691d4. Sześć przebiegów: 112 wspólnych kluczy scen (0 różnic), 1496 kluczy ROI (2 MAE ≤0,01; 1 SSIM ≤0,0001). Mesa 26.2.4 we wszystkich sześciu logach. Nagłówek skryptu l.40–42 ma poprawne liczby. Powtórzenia etykiet w logach wynikają z tej samej sceny w krokach medium i high (potwierdzone dla `clouds_medium` i `fog_edge`); w obrębie jednego kroku powtórzeń nie ma. Uwagi: sześć przebiegów obejmuje trzy różne drzewa renderera (652461c9c, 9275a921, 1dfb1ed31) — rozrzut jest więc między wersjami kodu, co jest konserwatywne (uwaga 4). Treści `10-operator-r1.md` nie czytałem, więc nie potwierdzam, czy stare liczby zostały tam oznaczone jako zastąpione.
5. **NAPRAW (zrobione, zweryfikowane symulacją).** Atrapa `gh` w 7 scenariuszach: błąd listy (l.379), brak przebiegu (l.383), błąd API odczytu artefaktów (l.392), brak artefaktu (l.396), wygasły (l.397), obecny i pobrany (`baseline: run 111`), obecny z błędem pobrania (l.403). Każdy ma inny powód, exit 0 we wszystkich. Filtr jq: `missing`/`expired`/`present` zgodnie z oczekiwaniem.
6. **NAPRAW (zrobione, zweryfikowane symulacją).** Zero plików `metrics.json`: `scenes=0`, brak `info.json`, ostrzeżenie, brak wysyłki (warunek l.465 `steps.baseline-out.outputs.scenes > 0`; przy pominiętym kroku wyjście jest puste, więc warunek też daje false). Dwa pliki: `scenes=2`, w artefakcie `info.json` plus 2 `metrics.json`. Semantykę wyrażenia oceniono, nie uruchamiano w CI, zgodnie z odpowiedzią.

## 3. Uwagi (nie blokują integracji; nie wymagają kolejnej rundy)

1. (l.271 z l.222) Komunikat „Nothing was compared: no scene of this run has a counterpart in the baseline” pojawia się też wtedy, gdy wszystkie bieżące sceny są „no data” (wiersze „no data” są pomijane przed liczeniem `compared`). Lepsze brzmienie: „no scene with data”. Kosmetyka.
2. (l.367–404) Krok pobrania bazy nie ma `continue-on-error: true`. Zapewnienie „nie wywala joba” opiera się na tym, że wszystkie ścieżki kończą `exit 0`. Błąd systemu plików w `rm`/`mkdir` (l.368–370) przy `bash -e` wywali job przed `exit 0`. Dodanie `continue-on-error: true` na tym kroku uczyniłoby T4 gwarancją strukturalną. Tanie, opcjonalne.
3. (l.239) `baseRois` zachowuje pierwsze wystąpienie etykiety. W sześciu logach nie ma powtórzonych etykiet w obrębie sceny i kroku (sprawdzone: 0), więc obecnie bez skutków. Teoretycznie drugie wystąpienie porównuje się z pierwszym wpisem bazy.
4. (l.41–42) „Six runs of wip agree” — sześć przebiegów ma trzy drzewa renderera. Warto dopisać, że rozrzut obejmuje zmiany kodu (konserwatywne oszacowanie szumu dla tego samego kodu). Bez tego nagłówek jest poprawny, ale mylący.
5. (l.261) Tekst „No baseline” to dwa zdania, a T3 mówi o jednym. Kosmetyka.
6. Runner bramek w pierwszym przebiegu zgłosił „NIEPELNY” (brak `node_modules` i pinu dla dwóch bramek frontendu). Po `npm ci` i lokalnym pinie obie są zielone (patrz tabela K1). Długich bramek frontendu i cargo nie uruchamiano.

## 4. Pliki pomocnicze FC (poza katalogiem runu)

- Parser i zestawienie szumu: `/tmp/claude-0/s/978716030049/scratchpad/fc-r1-tools/noise.py`
- Logi sześciu przebiegów (tekst komunikatów): `/tmp/claude-0/s/978716030049/scratchpad/fc-r1-logs/`
- Worktree FC usunięty po zapisaniu raportu (`git worktree remove`).
