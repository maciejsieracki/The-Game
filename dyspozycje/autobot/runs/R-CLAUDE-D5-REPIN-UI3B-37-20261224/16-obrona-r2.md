# 16-obrona-r2 — R-CLAUDE-D5-REPIN-UI3B-37-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REPIN-UI3B-37-20261224 (runda 2/5)
GOAL: repin-ui3b kończy się zielono na bazie, a każda pozostała różnica jest jawnie wpisana z przyczyną, więc nowa różnica od razu czerwieni wynik.
ZMIANY/COMMIT: baza 0070bd96d (gałąź claude-wip/d5-repin-ui3b). Commit obrony r2: SHA w polu `commit` wyniku. Zmienione pliki (allowlista: src/ tylko wg K2, tools/**, runs/<ID>/):
- `src-tauri/frontend-v2/src/ui/newGameFlow.ts` (+9 linii, l.517–535): poprawka K4 (przyczyna 2), szczegóły w zarzucie 1.
- `src-tauri/frontend-v2/tools/repin-ui3-manifest.json`: 9 nowych linii onlyPort dla `newGameFlow.ts` (klasy ADAPT-zapis-prefs-po-sync 5, KOMENT-komentarze 2, STRUKT-nawiasy-puste 2); onlyPortCount 467 → 476, wylaczeniaRazem 630 → 639; sha256/bytes portu (postać po pinnedBytes) 06337d43… → d1690e5a…/137897; uzasadnienie RZ-kolejnosc-zapisu-prefs uzupełnione. Bez tego `npm run check` (verify-repin-ui3-copies: SHA, WYŁĄCZENIA-DIFF, DELTA) jest czerwony.
- `src-tauri/frontend-v2/tools/dom-harness/expected-repin-ui3b-diffs.json`: `purpose` (zarzut 4); kategoria ASYNC_QUERY_DEFAULT zamknięta (bez wpisów); odnośniki w `categories.RUST_START_STEP.ref` (l.2456) i `NOT_IMPLEMENTED_DISABLED.ref` (~l.1820) przesunięte o +9 po poprawce.
- `src-tauri/frontend-v2/tools/dom-harness/expected-newgame-diffs.json`: usunięte 2 wpisy NIEAKTUALNE harness:newgame (kategoria ASYNC_QUERY_DEFAULT, ta sama przyczyna co K4): `k4-typ-wyspy` #1ee85c2073e6fab4 i `k4-typ-ziemia` #8559dcd915e5c2b2; opis kategorii zaktualizowany. Cytat „Utwórz grę w silniku” w l.12–13 NIE zmieniony (zarzut 6).
- `src-tauri/frontend-v2/tools/dom-harness/mutate-repin-ui3b.mjs`: trzy linie komunikatów w nowym kodzie po angielsku (l.109, 113, 158; zarzut 2). Logika bez zmian.
- `runs/<ID>/16-obrona-r2.md` (ten raport).
Bez zmian w `gra/`, Rust, locales, workflow. Pliki `11-evaluator-r1.md` i `15-evaluator-r2.md` pozostają untracked, nie są częścią commita.

TESTY (wszystkie na zawartości commita; EXIT 0 chyba że podano inaczej):

| Bramka | Wynik |
|---|---|
| `run-repin-ui3b` ×3 pod rząd (po wszystkich zmianach, web = `git archive 9b019a7d8 gra/src gra/data`, Chromium 159) | EXIT 0 ×3: `BAZA-ODSTEPSTW: zaobserwowano=39 dopasowano=39 nieoczekiwanych=0 nieaktualnych=0`; `scen=173 kroków=1049 zrzutów=22 PIX_różnych=9 asercji_pokrycia=55/55 błędów_strony=0 różnic=0 webVectorsSha256=08e0c960…` |
| `run-repin-ui2c` (pin 9b019a7d8) | EXIT 0, `różnic=0`, sha e8441162… |
| `run-repin-ui3d` (pin 9b019a7d8) | EXIT 0, `różnic=0`, asercje 40/40 |
| `run-repin-ui3c` (web `fc-r3-web86u3`) | EXIT 0, `różnic=0`, `PIX_różnych=0`, asercje 14/14 |
| `harness:newgame` | EXIT 0, `oczekiwane=139 known_bug=6 nieoczekiwane=0 nieaktualne=0` (przed usunięciem 2 wpisów: EXIT 1, `nieaktualne=2`; to ta sama różnica, która została naprawiona) |
| `harness:i18n` | EXIT 0, `WYNIK: PASS` |
| `node --test tools/dom-harness/*.test.mjs` | EXIT 0, `# pass 29`, `# fail 0` |
| `npm run check` | EXIT 0 (po aktualizacji manifestu; przed nią EXIT 1 z `SHA`, `WYŁĄCZENIA-DIFF`, `DELTA` dla newGameFlow.ts) |
| `npm run typecheck` / `typecheck:harness` | EXIT 0 / EXIT 0 |
| `npm run test:i18n` | EXIT 0, `# pass 7`, `# fail 0` |
| `tools/i18n/check-new-code-en.mjs --base 372845a3b131f4e74d55e2bd1ce5ba11034c22d6` (na zawartości commita) | `new-code-en: 0 hit(s); 117 in-scope added line(s) in 6 file(s) checked; mode=warn`, EXIT 0; tryb `--mode error` EXIT 0 |
| `git diff --check` | EXIT 0 |

Nie uruchamiano ponownie 27 mutantów `mutate-repin-ui3b` (ok. 1 h): zmiana w tym pliku dotyczy wyłącznie tekstów komunikatów, `node --check` OK. Cargo nie uruchamiano, katalog `.target` nie powstał.

BLOKADY: (a) zarzut 5 r2: akceptacja ograniczenia pokrycia N1/N4 — DO DECYZJI CZŁOWIEKA; (b) zarzut 5 r1: blokada `auto_build_enabled` w `unsupportedStartSetting` — DO DECYZJI CZŁOWIEKA, bez zmiany (r1, pkt 5); (c) cytat „Utwórz grę w silniku” w `expected-newgame-diffs.json` l.12–13 — do przeniesienia do tematu harness:newgame (zarzut 6). Wynik repin-ui3b jest zielony, bez wpisów wyjątków dodanych w tej rundzie.
RUNDY: 2/5
NASTĘPNY KROK: Evaluator r3 (ten sam ID, ta sama gałąź) powtarza K4 (trzy przebiegi) i bramki K6 z tabeli; potem Final Control. Decyzje (a), (b) należą do właściciela.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora (runda 2)

1. PRZYJMUJĘ — przyczyna `ng-k4-ziemia` #0 ustalona i naprawiona.
   - Pomiar (kopia pomiarowa w worktree: tymczasowy log `LANDSAVE pct=… custom=… world=…` w `saveNewGamePrefs`; plik przywrócony z kopii, `cmp` OK; nic nie zacommitowano). Zapisy w porcie przy kolejnych kliknięciach „Typ świata →” niosły udział POPRZEDNIEGO typu: zapis 1 `pct=30 world=Pangea` (Kontynenty), zapis 2 `pct=60 world=Wyspy` (Pangea), zapis 3 `pct=50 world=Ziemia` (Wyspy). Web zapisuje 20 (udział nowego typu), bo `resetAdvLandOnWorldTypeChange` w webie ustawia `landFractionPercent` przed `markNewGamePrefsDirtyAndSave` (web `newGameFlow.ts` l.469–473 i l.1688–1690, pin 9b019a7d8).
   - Mechanizm w porcie (plik przed poprawką): `resetAdvLandOnWorldTypeChange` (l.523–526) zeruje tylko `landFractionCustom`; handler `ch` (l.1792–1794) zapisuje prefs przed renderem; przeliczenie `syncAdvLandFromWorldType` (l.2150 w `renderSettStep`, l.2536 w `load`) nie zapisuje prefs. W pamięci wartość po renderze jest już poprawna (20, zgodnie z webem); różni się tylko zapisana zawartość `civ-new-game-prefs-v1`.
   - Klasyfikacja: (2) zmiana w porcie bez decyzji. Komentarz l.532 uzasadnia odroczenie przeliczenia do snapshotu Rust, nie pozostawienie w prefs wartości poprzedniego typu; nie ma wpisu decyzji. Dodatkowo: rejestr manifestu (klasa RZ-kolejnosc-zapisu-prefs) opisywał tę samą różnicę jako „niepotwierdzone”, a baza harness:newgame miała te same dwa wpisy ASYNC_QUERY_DEFAULT (`k4-typ-wyspy`, `k4-typ-ziemia`) z tym samym mechanizmem.
   - Poprawka (`src/ui/newGameFlow.ts`): flaga `landFractionPrefsResavePending` (l.517–519), ustawiana w `resetAdvLandOnWorldTypeChange` (l.535); `syncAdvLandFromWorldType` (l.525–528), po przeliczeniu udziału lądu, zeruje flagę i wywołuje `markNewGamePrefsDirtyAndSave()`. Uzasadnienie K2: przywraca zapisaną zawartość prefs zgodną z webem; wygląd bez zmian (wartość w pamięci i render jak przed poprawką, zmienia się tylko zapis w localStorage); nie zmienia świadomej decyzji (brak takiej decyzji). Ścieżka harnessu (synchroniczna, bez `prepareQueries`) i ścieżka async (`load`) przechodzą przez tę samą synchronizację.
   - Dowód: `run-repin-ui3b` ×3 EXIT 0, `zaobserwowano=39 dopasowano=39 nieoczekiwanych=0`; `ng-k4-ziemia` nie występuje już w obserwowanych różnicach; `harness:newgame` EXIT 0 `nieaktualne=0`; `npm run check` EXIT 0.

2. PRZYJMUJĘ — literały w nowym kodzie zamienione na angielskie w `mutate-repin-ui3b.mjs`: l.109 `BASELINE --kinds … (expected 0 or 1)`, l.113 `BASELINE --kinds … differences=…`, l.158 `vs baseline: new=… removed=…` (wcześniej `BAZA`, `rozbieżności=`, `vs baza: nowe=`, `zniknęły=`). Dowód: `check-new-code-en` na zawartości commita: `0 hit(s); 117 in-scope added line(s) in 6 file(s) checked`, EXIT 0 (tryb warn i error). Liczby z raportu 14 (`0 hit(s), 60 dodanych linii w 4 plikach`) były z innego zakresu; zdanie „Nowe komunikaty konsoli są po polsku” było błędne i nie obowiązuje. Inne linie pliku, których nie dotyczy zakres nowych linii (np. etykiety WYKRYTA/PRZEŻYŁA z bazy), nie zmieniano.

3. PRZYJMUJĘ — tabela K1 dla obecnego stanu (po poprawce 1 zaobserwowane różnice = 39, nie 40):

| Kategoria (`expected-repin-ui3b-diffs.json`) | Wpisy w bazie | Dopasowane w biegu | Rodzaj |
|---|---|---|---|
| NOT_IMPLEMENTED_DISABLED | 9 | 9 | DOM |
| RUST_START_STEP | 21 | 21 | DOM |
| PIX_DERIVED | 6 | 6 | PIX |
| PIX_TEXT_DIVERGENCE | 3 | 3 | PIX |
| ASYNC_QUERY_DEFAULT (`ng-k4-ziemia` #0) | 0 (usunięte: różnica naprawiona) | — | — |
| Razem | 39 | 39 (DOM 30, PIX 9) | nieoczekiwanych 0, nieaktualnych 0 |

   Przypisanie do kategorii zgodne z liczbami wpisów; sumy: 39 = 39 = 30 DOM + 9 PIX. Pełny zrzut obserwowanych różnic: `scratchpad/defense-r2/final-out/` (log) i `scratchpad/defense-r2/gates-out/ui3b-3-diffs.json` (39 wpisów). Tabela z 10-operator-r1.md (37 wierszy) zostaje jako stan rundy 1 (historyczny, nie nadpisywany). Przyczyna nieustalona: brak; przyczyna (1), (3), (4): brak pozycji w tej rundzie.

4. PRZYJMUJĘ — `purpose` (l.5 `expected-repin-ui3b-diffs.json`): „Utwórz grę w silniku” zamienione na „Utwórz grę”; `grep -c "w silniku" expected-repin-ui3b-diffs.json` = 0. Zgodne z `src/ui/newGameFlow.ts` l.2456 (`t('ng-create-session')`, po przesunięciu o +9) i `locales/pl/newgame.ftl` l.234 (`ng-create-session = Utwórz grę`). Odnośnik w `RUST_START_STEP.ref` zaktualizowany na l.2456.

5. DO DECYZJI CZŁOWIEKA — czy ograniczenie pokrycia (driver nie klika startu, więc parametry `onStart` portu, w tym `autoBuildEnabled`, nie są porównywane; mutanty N1 #15 i N4 #18 przeżywają) jest akceptowane w tym temacie, czy ma osobny temat albo jest DECISION_REQUIRED. Wytwór udokumentował ograniczenie (`purpose`, akapit „Ograniczenie pokrycia”; opis RUST_START_STEP mówi wprost, że to ograniczenie pokrycia, a nie zgodność), ale nie rozstrzyga akceptacji. Kryterium K5 (zmiana tekstu, koloru i wymiaru daje czerwień) jest spełnione: N3, Z4, N2 wykryte; kolor — mutacja Evaluatora daje EXIT 1 z 31 nowymi różnicami. Bez poprawki w tym temacie.

6. PRZYJMUJĘ (zakres) — `expected-newgame-diffs.json` l.12–13 nie zmieniono w tej rundzie (cytat „Utwórz grę w silniku” nadal w tych dwóch liniach, potwierdzone grep). Zgłoszone do tematu harness:newgame. Jedyna zmiana w tym pliku to usunięcie dwóch wpisów NIEAKTUALNYCH wynikających z poprawki 1 (patrz „ZMIANY/COMMIT”), bez tego K6 (harness:newgame) byłby czerwony.

## Uwagi

- Atrybucja commita: użyto linii `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS` zgodnie z przypomnieniem systemowym (dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`); tak samo jak w rundach 1 i 2.
- Numery linii w opisach manifestu sprzed tej rundy (np. `@2544-2562` w onlyPortUzasadnienia) są po l.520 przesunięte o +9; nie są sprawdzane bramkami i nie zostały przepisane.
- Wcześniejszy pomiar Evaluatora (`check-new-code-en` 2 trafienia, 108 linii/5 plików) dotyczył stanu bez poprawek tej rundy.

DEPLOY/PUSH: NIE WYKONANO
