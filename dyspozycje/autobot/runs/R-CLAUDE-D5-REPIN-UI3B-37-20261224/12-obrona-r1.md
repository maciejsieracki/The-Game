# 12-obrona-r1 — R-CLAUDE-D5-REPIN-UI3B-37-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REPIN-UI3B-37-20261224 (runda 1/5)
GOAL: repin-ui3b kończy się zielono na bazie, a każda pozostała różnica jest jawnie wpisana z przyczyną, więc nowa różnica od razu czerwieni wynik.
ZMIANY/COMMIT: baza 7204a1ffb (gałąź claude-wip/d5-repin-ui3b). Commit obrony: SHA w polu `commit` wyniku. Zmienione pliki (allowlista `src-tauri/frontend-v2/tools/**` i `runs/<ID>/`): `tools/dom-harness/expected-repin-ui3b-diffs.json`, `tools/dom-harness/run-repin-ui3b.mjs`, `tools/dom-harness/pix-text-divergence.mjs`, `tools/dom-harness/pix-text-divergence.test.mjs`, `tools/dom-harness/run-repin-ui2c.mjs` (tylko komentarz nagłówka), `runs/<ID>/12-obrona-r1.md`. Bez zmian w `src/`, `gra/`, Rust, locales, workflow. Plik `11-evaluator-r1.md` (untracked) nie jest częścią tego commita.
TESTY: patrz sekcja „Testy i bramki” (wynik repin-ui3b: EXIT 1, celowo — zarzut 1).
BLOKADY: (a) przyczyna różnicy `ng-k4-ziemia` #0 nieustalona — wynik czerwony zgodnie z zarzutem 1; (b) pkt 5 (blokada `auto_build_enabled`) — DO DECYZJI CZŁOWIEKA.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator r2 (ten sam ID, ta sama gałąź) ocenia poprawki 1–4 i powtarza bramki K6 wskazane w sekcji „Testy i bramki”. Zielony wynik repin-ui3b wymaga ustalenia przyczyny `ng-k4-ziemia` #0 (poza zakresem tej obrony); decyzja o pkt 5 należy do właściciela.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — wpis `ng-k4-ziemia` #0 (kategoria ASYNC_QUERY_DEFAULT, id ddd20be0…) usunięty z listy wyjątków. Przyczyna jest oznaczona jako NIEUSTALONA, a zastrzeżenie „Do potwierdzenia w natywnym biegu (nie w harnessie)” przywrócone w `categories.ASYNC_QUERY_DEFAULT.desc` (`expected-repin-ui3b-diffs.json`). Dowód: w pliku nie ma już wpisu z `"scenario": "ng-k4-ziemia"` i `"part": "#0"`; `entries` 37 → 39 (−1 ASYNC, +3 PIX). Przy tym kod nie potwierdza mechanizmu z poprzedniego opisu. Harness wywołuje `showNewGameFlow` bez `prepareQueries` (`run-repin-ui3b.mjs` l.455), więc idzie ścieżką synchroniczną (`newGameFlow.ts` l.2517–2521, `render()` → `renderReady()`). Zapis prefs przy zmianie typu świata jest w `ch` (l.1792–1794: `resetAdvLandOnWorldTypeChange()`, potem `markNewGamePrefsDirtyAndSave()`), a przeliczenie udziału lądu `syncAdvLandFromWorldType()` następuje później: w `renderSettStep` (l.2150) i w ścieżce asynchronicznej (l.2536). Różnica więc występuje także bez asynchroniczności. Hipoteza do sprawdzenia w r2: zapisane prefs zawierają wartość sprzed przeliczenia. Nie zmierzono wartości w pamięci, więc przyczyny nie wpisuję jako (1), (2), (3) ani (4). Wynik jest czerwony: `NIEOCZEKIWANA ng-k4-ziemia DOM #0`, `BAZA-ODSTEPSTW: zaobserwowano=40 dopasowano=39 nieoczekiwanych=1 nieaktualnych=0`, EXIT 1.

2. PRZYJMUJĘ (z korektą cytatu) — luka jest rzeczywista. Driver `run-repin-ui3b.mjs` l.457 klika tylko `.nav .nb.next`, nigdy „Utwórz grę w silniku”, więc `onStart` portu nie jest wywoływany (w logu brak `onStart(`). Asercje pokrycia (`coverage()`, l.654–660) sprawdzają wyłącznie wektory weba (`NG(sc.name, …)`). Korekta: zdanie „harness klika go i porównuje parametry onStart” nie występuje w `expected-repin-ui3b-diffs.json`. Występuje w bazie `expected-newgame-diffs.json` l.12 (inny temat, nie zmieniany). W ui3b opis `RUST_START_STEP` (l.13) mówił tylko „przed wywołaniem onStart”, co sugerowało pokrycie. Poprawka: opis `categories.RUST_START_STEP.desc` przepisany tak, by mówił wprost, że driver nie klika startu i parametry onStart nie są porównywane (ograniczenie pokrycia, nie zgodność). `purpose` uzupełnione o akapit „Ograniczenie pokrycia” z mutantami N1 i N4. Luki nie domykam (poza zakresem, wymaga ponownej klasyfikacji 21 wpisów RUST_START_STEP). Przeżycie N1 i N4 pochodzi z raportu Operatora (`10-operator-r1.md`, Uwagi 1) i nie zostało powtórzone w tej rundzie.

3. PRZYJMUJĘ — trzy pary PNG 360×640 nie były porównywane. Przyczyną była semantyka `pixCountsAsDiff` w `pix-text-divergence.mjs`, która dla scen z mapy zwracała `equal` (różnica tylko przy identycznych PNG). Poprawka: `pixCountsAsDiff(equal)` zwraca `!equal` dla każdej pary, a mapa `PIX_TEXT_DIVERGENCE` tylko opisuje etykiety. W `run-repin-ui3b.mjs` l.727–733 każda para o różnych bajtach jest obserwowana (`observed.push(... kind: 'PIX' ...)`). Dodano trzy wpisy PIX w kategorii `PIX_TEXT_DIVERGENCE` z id z `--dump-diffs` tej rundy:
   - `siege-m7-g40-s0.08@360x640` id d66202790e9099ef91bf968877da886fa14b6bd1e2dde64f442d81c37d207956
   - `siege-m0-g0-snull@360x640` id 61535adc2b6a3dba65447b24c2fe25da1f9fdf401d80475555879f493eeb80ff
   - `siege-m0-g40-s0.08@360x640` id beb96aa2d595754c880c2ce5ec128960d099cb4e8dc6846fdb27a9e5e0003128
   Test `pix-text-divergence.test.mjs` przepisano pod nową semantykę (5 → 3 testy; usunięto dwa testy przypadku „listed”). Obserwowanych różnic jest 40 (zob. pomiar). Obejrzano zrzut `siege-m7-g40-s0.08@360x640` (web i port, PNG zapisane przez `--png-dir` w `scratchpad/defense-r1-png/`): podtytuł opcji „Szturm” to web „preBattle · bitwa z murem”, a port „ekran przed bitwą · bitwa z murem”; reszta ekranu wygląda identycznie. Dwóch pozostałych par nie oglądano. Ich opis opiera się na tym samym wpisie B2 (`i18n-web-divergence.json`, `smpl-prebattle-bitwa-z-murem`), co jest opisem zakresu, a nie dowodem pikselowym.

4. PRZYJMUJĘ — nagłówek `run-repin-ui2c.mjs` l.15–21 podawał „15 różnic” dla pinu `9b019a7d8`. Ta wartość pochodzi z komentarza dodanego w commicie a9121eb66 (2026-12-23), który nie zapisuje wersji Chromium. Pomiar dziś na tym samym pinie (`git archive 9b019a7d8 gra/src gra/data`, `--web-dir` = katalog nadrzędny nad `gra/`): `run-repin-ui2c: ... różnic=0 ... webVectorsSha256=e8441162d9269b9eaae2dd6688b28e6a53d2d806a4979c40f764875e2ceab00c`, EXIT 0, `HeadlessChrome/159.0.0.0`. Zgadza się z pomiarami Operatora r1 i Ewaluatora r1. Nagłówek skorygowano: wartość 15 jest datowana (2026-12-23), wynik 0 z 2026-12-24 jest podany z dowodem, a przyczyna zmiany 15 → 0 jest oznaczona jako NIEUSTALONA (nie przypisuję jej Chromium bez dowodu). Pin `86d510c66` pozostawiono bez zmian. Zmiana dotyczy tylko komentarza (kod nie zmieniony; `node --check` OK).

5. DO DECYZJI CZŁOWIEKA — pytanie, czy blokada UI `auto_build_enabled` jest zamierzona, zależy od intencji właściciela, której wytwór nie rozstrzyga. Dowody w obu kierunkach: `newGameFlow.ts` l.1808–1809 mówi „These WEB settings are intentionally not represented in Rust StartGameParams”, a `unsupportedStartSetting` (l.1811–1818) zawiera `auto_build_enabled`. Przeciw temu: docstring `run-repin-ui3b.mjs` l.11–13 mapuje to ustawienie na `NewGameParams.autoBuildEnabled`, a port nadal wysyła pole `autoBuildEnabled` w onStart (wg Operatora: PORT_ONLY_FIELD w bazie newgame). Nie zmieniono klasyfikacji (przyczyna 1 w tabeli) ani docstringu. Jeśli właściciel uzna blokadę za błąd, jest to przyczyna (2) i osobny temat.

## Pomiar po poprawkach

- `run-repin-ui3b.mjs --web-dir <git archive 9b019a7d8>` z `--png-dir` (bieg końcowy): EXIT 1 (celowo, zarzut 1). `BAZA-ODSTEPSTW: zaobserwowano=40 dopasowano=39 nieoczekiwanych=1 nieaktualnych=0`; `NIEOCZEKIWANA ng-k4-ziemia DOM #0`. `scen=173 kroków=1049 zrzutów=22 PIX_różnych=9 asercji_pokrycia=55/55 błędów_strony=0 różnic=1 webVectorsSha256=08e0c960de6171b1f0c53bf2b148a557b82212fcfa1670958d535ff58fe95623` (bez zmiany względem Operatora r1). Czas real 2m30.2s, user 23.6s (inne tematy działały równolegle).
- Bieg diagnostyczny po zmianie `pixCountsAsDiff`, z wpisem ASYNC i bez wpisów PIX: `zaobserwowano=40 dopasowano=37 nieoczekiwanych=3` (trzy × PIX png). Potwierdza, że pary 360×640 są teraz obserwowane.
- `run-repin-ui2c.mjs` na pinie `9b019a7d8`: EXIT 0, `różnic=0` (zob. zarzut 4).

## Testy i bramki

| Bramka | Wynik |
|---|---|
| `node --test tools/dom-harness/*.test.mjs` | 29/29 pass (przed: 31/31; różnica to dwa testy usunięte z `pix-text-divergence.test.mjs` przy przepisaniu na nową semantykę) |
| `node --check` `run-repin-ui2c.mjs`, `run-repin-ui3b.mjs` | OK |
| `npm run typecheck:harness` | EXIT 0 |
| `tools/i18n/check-new-code-en.mjs --base 372845a3b` (z korzenia worktree) | EXIT 0, `0 hit(s)`, 41 dodanych linii |
| `git diff --check` | EXIT 0 |
| `harness:repin-ui2c` (pin 9b019a7d8) | EXIT 0, `różnic=0` (po zmianie wyłącznie komentarza nie powtarzano) |

Nie uruchamiano ponownie: `harness:repin-ui3c`, `harness:repin-ui3d`, `harness:newgame`, `harness:i18n`, `npm run check`, `typecheck`, `test:i18n`. Zmienione są tylko pliki w `tools/dom-harness/`. Nic poza `run-repin-ui3b.mjs`, `pix-text-divergence.mjs` i ich testem nie importuje zmienionych modułów (grep: ui3c i ui3d wspominają `run-repin-ui2c.mjs` tylko w komentarzach). Ewaluator r2 powinien powtórzyć bramki K6 zgodnie z tabelą Operatora.

Cargo: nie uruchamiano, więc nie było katalogu `CARGO_TARGET_DIR` do usunięcia. Node_modules worktree nie zmieniano.

## Uwagi

- Atrybucja commita: użyto linii `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z systemowym przypomnieniem o atrybucji, a nie dosłowną linią `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Tak samo postąpił Operator r1 (`10-operator-r1.md`, Uwagi 4). Linia `Claude-Session` jest zgodna z dispatchem.
- Poza zakresem tematu, do zgłoszenia: `expected-newgame-diffs.json` l.12 (baza harness:newgame, `RUST_START_STEP`) ma ten sam nieprecyzyjny opis („harness klika go i porównuje parametry onStart”). Nie zmieniano go w tej obronie.
- Scratchpad (`scratchpad/defense-r1-*`) zawiera logi, dump różnic i PNG tej rundy. Nie są częścią commita.

DEPLOY/PUSH: NIE WYKONANO
