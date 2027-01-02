STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101
GOAL: Poz. 243 (uzupełnienie): (1) U09 rozbić na rozłączne części po ok. 400 trafień (zakresy linii), suma 851; (2) trafienia D5 przypisać wg katalogu kodu do działów (D1 renderer, D2 okno, D3 DTO/most, D4 mapgen, D6 rozgrywka); D5 zostaje z tools, CI i i18n; sprawdzić trafienia z reguły domyślnej (8348) i podać podział. Tylko raport i skrypt w katalogu runu.
ZMIANY/COMMIT: allowlista = katalog runu `dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101/`. Nowe pliki: `d5-dzialy.sh` (odtwarza wszystkie liczby tego raportu) i `10-operator-r1.md` (ten raport). Baza: b2830a7fef; commit dispatchu 8ef63f3928 (gałąź claude-wip/d5-jddz). Poprawki rundy 1 (odpowiedzi na zarzuty 1–3 w `12-obrona-r1.md`) są w commicie obrony na tej gałęzi. Poza katalogiem runu: brak zmian; `gra/` nietknięte; kod produktu nietknięty. Źródło materiału: origin/rust-port-wip/claude-d5-jdlp-fc (commit e4c5cfdb2b), katalog R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101 (d5-partie.sh użyty jako wzór; nowy skrypt liczy inaczej, patrz sekcja 2).
TESTY: (a) `bash dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101/d5-dzialy.sh` z korzenia worktree: exit 0, `CHECK OK` dla sumy działów (29582 = suma bramki), sumy D5 (21897 = suma klasyfikacji), U09 (851 = suma części), części ≤ 400. (b) `git diff --check` czysto; bramka języka `node tools/i18n/check-new-code-en.mjs --base b2830a7fef --head 0d5f29cbe8 --mode error`: 0 trafień, 0 plików w zakresie (sekcja 6). Cargo i npm nie uruchamiano (brak zmian w kodzie); nie powstał żaden CARGO_TARGET_DIR do usunięcia.
BLOKADY: brak blokad technicznych. Decyzje właściciela (sporne, nie rozstrzygane tutaj): sekcja 5.
RUNDY: 1/10
NASTĘPNY KROK: orkiestrator: (1) rozstrzygnąć przypisanie testów silnika `rust-port/engine/tests/*` (5763 trafień, status sporne: D5 czy D6) i pozostałych przeniesień z sekcji 3; (2) rozstrzygnąć 7 plików z identyfikatorami 3D (529 trafień, sekcja 5 pkt 1), zanim partie frontu trafią do D2 lub D5; (3) zaplanować partie U09-a/b/c jako osobne tematy.
DEPLOY/PUSH: NIE WYKONANO

## 1. Polecenie i wejście

Pomiar: `node tools/i18n/check-new-code-en.mjs --report` (kod 0) w worktree na b2830a7fef + dispatch. Sekcja D5 raportu: 21897 trafień, 6996 ostrzeżeń (ostrzeżenia nie są liczone, jak w poprzednim planie). Pozostałe działy bramki bez zmian: D1 142, D2 8, D3 93, D4 11, D6 7431. Suma 29582.

Zasada przypisania (DZIALY.md, sekcje D1–D6): pierwszy pasujący wzorzec wygrywa, w tej kolejności:
1. `rust-port/engine/tests/p6_d4_*` → D4, status treść, gdy plik importuje moduł mapgen (plik:linia); bez importu → sporne (9 trafień w 4 plikach: `p6_d4_biome_stats.rs`, `p6_d4_golden_maps.rs`, `p6_d4_golden_maps_108x74.rs`, `p6_d4_civ_capacity_data/uruchom-mape.sh`). `p6_d4_terrain8_state.rs` → D6, sporne (importuje `civ_engine::domain::ai_turn`, plik:linia 11, oraz moduły bitew i pathfinding; gate podaje go tylko jako ostrzeżenie, raport linia 4359, więc 0 trafień).
2. `rust-port/engine/tests/suite_*`, `parity_suite*`, `*.sh` → D5 (infrastruktura testów silnika; DZIALY D5 „wolne testy (tylko ich infrastruktura)”).
3. `rust-port/engine/tests/data_*`, `derived_values*`, `assets_manifest*` → D5, status SPORNE (testy danych: treść gry czy infrastruktura).
4. `rust-port/engine/tests/r3d_*`, `view_*` → D3, status treść, gdy plik importuje `bridge::`, `civ_view_model`, `overlays_view`, `city_view` lub `render_frame` (plik:linia); bez takiej linii → sporne (`view_overlays_siege_wonder_save.rs`, 4 trafienia). Treść: 187 trafień w 10 plikach.
5. pozostałe `rust-port/engine/tests/*` → D6, status sporne (DZIALY D6 wymienia `rust-port/engine/src`, nie `tests`; decyzja właściciela).
6. `rust-port/view-model/*`, `rust-port/client/*` → D3, SPORNE (DTO i most silnik-UI; DZIALY nie nazywa tych katalogów, więc przypisanie jest wnioskiem z nazwy katalogu, nie z treści).
7. `rust-port/spike-gpu-embed/*` → D2, SPORNE (osadzenie GPU w oknie; wniosek z nazwy katalogu `gpu`, DZIALY go nie nazywa).
8. `src-tauri/src/render_payload.rs` → D3, katalog/DZIALY (DZIALY D3 wymienia ten plik wprost); `src-tauri/src/render_payload*.rs` (testy, np. `render_payload_fog_tests.rs`) → D3, status treść (`render_payload_fog_tests.rs:10` importuje `civ_view_model`; 3 trafienia).
9. `src-tauri/frontend-v2/src/rendering/renderPayload*` → D3, SPORNE (DTO renderu w froncie).
10. `src-tauri/frontend-v2/src/controller/*`, `viewmodel/*`, `rendering/*`, `battlePanels/*` i pliki bezpośrednio w `src/` → D5, SPORNE (polskie komentarze i literały kodu frontu = i18n frontu, DZIALY D5 linia 10; sporne tylko co do działu wg katalogu; runda 3, pkt 6 sekcji 5).
11. wszystko inne → D5, regula domyslna (tools, CI, harnessy, i18n frontu; DZIALY D5). Dotyczy też `src-tauri/frontend-v2/src/ui/**` (7377 trafień; 289 z nich w plikach 3D ma status sporne, sekcja 5 pkt 1): DZIALY D5 wymienia „i18n frontu”, a trafienia w `ui/` to polskie komentarze i literały; DZIALY przypisuje D2 tylko wywołania 3D frontu. Ten sam powód (polskie komentarze i literały = i18n frontu, D5) dotyczy trafień w `controller/`, `viewmodel/`, `rendering/`, `battlePanels/` i plikach `src/` (pkt 10); otwarte jest wyłącznie to, czy sam kod tych katalogów ma iść do D2/D3 wg katalogu kodu.

## 2. Wynik podziału (suma = 29582 = suma bramki)

| Dział | Przed (bramka) | Po podziale | Zmiana |
|---|---:|---:|---:|
| D1 RENDERER | 142 | 142 | 0 |
| D2 OKNO | 8 | 14 | +6 (sporne) |
| D3 SILNIK-DTO | 93 | 590 | +497 (treść 190: r3d_/view_ 187 w 10 plikach, render_payload_fog_tests 3; sporne 307: 303 z katalogów i renderPayload + 4 w `view_overlays_siege_wonder_save.rs` bez linii DTO) |
| D4 MAPGEN | 11 | 25 | +14 (treść 5 w 3 plikach z importem mapgen; sporne 9 bez importu: `p6_d4_biome_stats.rs` 4, `p6_d4_golden_maps.rs` 1, `p6_d4_golden_maps_108x74.rs` 1, `uruchom-mape.sh` 3) |
| D5 CI-NARZEDZIA-I18N | 21897 | 15617 | −6280 |
| D6 ROZGRYWKA | 7431 | 13194 | +5763 (sporne: testy silnika, decyzja właściciela) |
| Razem | 29582 | 29582 | 0 |

Trafienia D5 po podziale (`d5-dzialy.sh`, sekcja „by department and status”):
- regula domyslna (D5): 13732, w tym `src-tauri/frontend-v2/src/ui/**` 7088 (i18n frontu, zostaje D5; bez 289 trafień 3D, patrz sekcja 5);
- katalog/DZIALY (D5): 19 (infrastruktura testów silnika);
- sporne (D5): 1866 = testy danych i manifestów zasobów 185 + polskie komentarze i literały frontu (i18n frontu, DZIALY D5 linia 10), status sporne co do katalogu działu 1392 (sekcja 3) + pliki 3D w `src/ui` 289 (sekcja 5).

Trafienia oznaczone sporne we wszystkich działach: 7951 (D2 6, D3 307, D4 9, D5 1866, D6 5763). Status treść (plik:linia w skrypcie): 195 (D3 190, D4 5); dawniej „heurystyka” 208, każde trafienie ma teraz linię albo jest sporne. Katalog/DZIALY: 19 (D5). Kontrola: 7951 + 195 + 19 + 13732 = 21897 = suma sekcji D5 bramki (`d5-dzialy.sh`, „Disputed hits: 7951”, „Default-rule hits after reassignment: 13732”).

## 3. Odpowiedź na pytanie o regułę domyślną (8348)

Trafienia D5 poza `rust-port/engine/tests/**` i `src-tauri/frontend-v2/src/ui/**` wynoszą 8348 (= 21897 − 6172 − 7377). Podział:
- do D3 (sporne): 303 = `rust-port/view-model` 253 (src 213, tests 40), `rust-port/client` 35, `src-tauri/frontend-v2/src/rendering/renderPayload*` 15;
- do D3 (treść): 3 = `src-tauri/src/render_payload_fog_tests.rs:10` (import `civ_view_model`; DZIALY wymienia wprost tylko `render_payload.rs`, którego w trafieniach nie ma);
- łącznie do D3 z tej grupy: 306 (sporne 303 + treść 3);
- do D2 (sporne): 6 = `rust-port/spike-gpu-embed` (src 4, app 2);
- zostaje w D5, status regula domyslna: 6644 = `src-tauri/frontend-v2/tools/**` (harnessy, dom-harness 5334, tools 909, native-harness 118) 6361, `tools/**` 137, `.github/workflows` 69, `src-tauri/frontend` (main.js) 67, `src-tauri/frontend-v2/src/i18n` 8, `rust-port/i18n/tests` 2. Suma 6644;
- zostaje w D5, status sporne (polskie komentarze i literały frontu = i18n frontu, DZIALY D5 linia 10; sporne tylko co do katalogu działu; poprawka rundy 3): 1392 = `src-tauri/frontend-v2/src/controller` 948 (w tym 240 trafień w 6 plikach z identyfikatorami 3D), `src-tauri/frontend-v2/src/viewmodel` 216, pliki bezpośrednio w `src-tauri/frontend-v2/src/` 196 (16 plików wg skryptu, m.in. `main.ts`, `viewRefresh.ts` i testy `main.*.test.mjs`), `src-tauri/frontend-v2/src/rendering` (bez renderPayload) 25, `src-tauri/frontend-v2/src/battlePanels` 7. Suma 1392 (reguły `dept_of`: `controller/*|viewmodel/*`, `rendering/*|battlePanels/*`, `src/<plik>`).

Suma: 303 + 3 + 6 + 1392 + 6644 = 8348 (= 21897 − 6172 − 7377).

Wniosek: z 8348 tylko 312 trafień ma adres w innym dziale (D3 306, D2 6). 1392 trafień to polskie komentarze i literały kodu frontu (controller, viewmodel, pliki src/, rendering 2D, battlePanels): to i18n frontu, czyli dług językowy, który DZIALY.md:10 przypisuje D5 (nie narzędzia ani CI). Status pozostaje sporne, bo otwarte jest wyłącznie pytanie właściciela, czy sam kod tych katalogów (controller, viewmodel, rendering, battlePanels, pliki src/) ma iść do D2/D3 wg katalogu kodu. 6644 to narzędzia, CI i i18n (zakres D5 z DZIALY).
Uzasadnienie zostawienia `src-tauri/frontend-v2/src/ui/**` (7377) w D5: DZIALY.md:10 przypisuje D5 „i18n frontu”; trafienia w `ui/` to polskie komentarze i literały (np. `ui/aiCivPicker.ts:5–7` komentarze; `ui/` w raporcie bramki), czyli dług językowy frontu. 289 trafień w `ui/entityCards/renderer.ts` i innych plikach z identyfikatorami 3D ma status sporne (sekcja 5 pkt 1).

Uwaga do liczby 8348 z dispatchu: zgadza się dokładnie z arytmetyką bramki (21897 − 6172 − 7377), więc nie jest przybliżeniem.

## 4. Partie U09 (empireDetailPanel.ts, 851 trafień, jeden plik)

Podział po kolejności trafień (linii), na części o równym rozmiarze, maks. 400 (skrypt, sekcja „U09 split”):

| Część | Zakres linii | Trafienia |
|---|---|---:|
| U09-a | 3 – 1645 | 284 |
| U09-b | 1657 – 3160 | 284 |
| U09-c | 3161 – 4432 | 283 |
| Suma | | 851 |

Części są rozłączne (każdy trafiony wiersz w dokładnie jednej części, zakresy nie nachodzą na siebie). Plik nie jest zmieniany; podział to lista do przyszłych partii tłumaczenia, nie zmiana kodu. Uwaga: zakresy linii dotyczą pozycji trafień, a nie bloków kodu; przed tłumaczeniem części trzeba przejrzeć granice komentarzy wieloliniowych.

## 5. Sporne (DO DECYZJI; nie przenoszone na siłę)

1. Pliki z identyfikatorami 3D/kamery w froncie (status sporne, kolumna D5, 529 trafień w 7 plikach; 289 z nich dawniej w reguli domyślnej, 240 w `controller/` już w sporne wg pkt 6): `src-tauri/frontend-v2/src/ui/entityCards/renderer.ts` 289, `src-tauri/frontend-v2/src/controller/bridgeTypes.ts` 114, `controller/turnEvents.ts` 46, `controller/siegeEnd.test.mjs` 34, `controller/commands.ts` 31, `controller/cityAttack.test.mjs` 14, `controller/cityPick.test.mjs` 1. Odpowiedź, czy to „wywołania 3D” z DZIALY D2, wymaga decyzji właściciela dla każdej pozycji. Sprawdzone w treści: `ui/sceneTimingReport.ts` to raport czasu mapy bez sond WebGL, więc zostaje D5 (nie jest w zbiorze 7 plików).
6. Polskie komentarze i literały kodu frontu (i18n frontu, DZIALY D5 linia 10; status sporne co do katalogu działu; 1392 trafień; reguły `dept_of` w `d5-dzialy.sh`): `controller/*` 948, `viewmodel/*` 216, pliki bezpośrednio w `src/` 196, `rendering/*` (bez renderPayload) 25, `battlePanels/*` 7. Decyzja właściciela: czy kod tych katalogów przenieść do D2/D3/D1 wg katalogu kodu, czy zostawić w D5 (i18n).
2. `rust-port/view-model` (253) i `rust-port/client` (35) jako D3: DZIALY nie wymienia tych katalogów; przypisanie jest wnioskiem z nazwy katalogu (DTO/most), nie z treści plików; właściciel decyduje.
3. `rust-port/engine/tests/data_*`, `derived_values*`, `assets_manifest*` (185): zostają D5; mogą być treścią gry (D6).
4. `rust-port/engine/tests/r3d_*`, `view_*` jako D3 (treść: 187 trafień w 10 plikach z importem DTO/widoku, plik:linia w skrypcie; sporne 4 w `view_overlays_siege_wonder_save.rs`) i `p6_d4_*` jako D4 (treść: 5 w 3 plikach z importem mapgen; sporne 9 bez importu). Pozycje ze statusem treść nie wymagają decyzji właściciela.
5. `rust-port/engine/tests/*` → D6 (5763, status sporne): zgodne z zasadą „katalog kodu” z dispatchu, ale DZIALY D6 wymienia `rust-port/engine/src`, a DZIALY D5 wymienia testy silnika jako infrastrukturę (`wolne testy (tylko ich infrastruktura)`, DZIALY.md:10). Przypisanie do D6 nie ma podstawy w DZIALY.md; to decyzja właściciela.

## 6. Kontrola K1–K3 i bramki

- K1: skrypt odtwarzalny (`d5-dzialy.sh`, exit 0); suma działów = suma bramki (29582); każdy katalog ma podstawę (DZIALY albo treść plików, np. sceneTimingReport.ts sprawdzony w treści); sporne oznaczone (sekcja 5).
- K2: U09 rozbite na trzy rozłączne części ≤ 400, suma 851 (sekcja 4).
- K3: zmiany tylko w katalogu runu; `git add` konkretnych plików; `git diff --check` czysty.
- Bramka języka (wynik zmierzony w rundzie 1, po poprawkach obrony): `node tools/i18n/check-new-code-en.mjs --base b2830a7fef --head 0d5f29cbe8 --mode error` → `new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked`, rc 0. Zakres jest pusty, bo zmienione pliki (`.md`, `.sh` w `dyspozycje/`) leżą poza zakresem bramki. Wynik dla commita obrony: w `12-obrona-r1.md`. Komentarze i komunikaty skryptu po angielsku; etykiety danych (nazwy działów DZIALY, „regula domyslna”, „sporne”) zostają po polsku, bo są identyfikatorami działów i statusów z DZIALY.md i bramki.

## 7. Ograniczenia

- Klasyfikacja per katalog i nazwa, nie per trafienie; trafienia w plikach mieszanych (np. `bridgeTypes.ts`) mogą wymagać przeglądu przy przenoszeniu.
- Nie czytano treści wszystkich 1227 plików; treść sprawdzono wybiórczo (pkt 5.1 i sceneTimingReport.ts).
- Nie rozstrzygano, czy U09 ma być rozbijane po zakresach linii w kodzie; to tylko podział listy.

## 8. Granice

- Nie zmieniano `gra/` ani żadnego pliku spoza katalogu runu. Bez push, merge, PR, deployu i rerunów CI.
- Worktree tematu `/tmp/claude-0/s/978716030049/scratchpad/wt-jddz` nie usunięto (zgodnie z poleceniem).
- Skrypt wymaga node i bramki w worktree; nie korzysta z CARGO_TARGET_DIR ani node_modules.
