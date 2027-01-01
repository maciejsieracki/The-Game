STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101
GOAL: Poz. 243 (uzupełnienie): (1) U09 rozbić na rozłączne części po ok. 400 trafień (zakresy linii), suma 851; (2) trafienia D5 przypisać wg katalogu kodu do działów (D1 renderer, D2 okno, D3 DTO/most, D4 mapgen, D6 rozgrywka); D5 zostaje z tools, CI i i18n; sprawdzić trafienia z reguły domyślnej (8348) i podać podział. Tylko raport i skrypt w katalogu runu.
ZMIANY/COMMIT: allowlista = katalog runu `dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101/`. Nowe pliki: `d5-dzialy.sh` (odtwarza wszystkie liczby tego raportu) i `10-operator-r1.md` (ten raport). Baza: b2830a7fef; commit dispatchu 8ef63f3928 (gałąź claude-wip/d5-jddz). SHA commita tego etapu: pole `commit` wyniku. Poza katalogiem runu: brak zmian; `gra/` nietknięte; kod produktu nietknięty. Źródło materiału: origin/rust-port-wip/claude-d5-jdlp-fc (commit e4c5cfdb2b), katalog R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101 (d5-partie.sh użyty jako wzór; nowy skrypt liczy inaczej, patrz sekcja 2).
TESTY: (a) `bash dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101/d5-dzialy.sh` z korzenia worktree: exit 0, `CHECK OK` dla sumy działów (29582 = suma bramki), sumy D5 (21897 = suma klasyfikacji), U09 (851 = suma części), części ≤ 400. (b) `git diff --check` i bramka języka na zakresie commita: wynik w sekcji 6. Cargo i npm nie uruchamiano (brak zmian w kodzie); nie powstał żaden CARGO_TARGET_DIR do usunięcia.
BLOKADY: brak blokad technicznych. Decyzje właściciela (sporne, nie rozstrzygane tutaj): sekcja 5.
RUNDY: 1/10
NASTĘPNY KROK: orkiestrator: (1) zatwierdzić przypisanie testów silnika do D6 (5763 trafień) i pozostałych przeniesień z sekcji 3; (2) rozstrzygnąć 7 plików z identyfikatorami 3D (529 trafień, sekcja 5 pkt 1), zanim partie frontu trafią do D2 lub D5; (3) zaplanować partie U09-a/b/c jako osobne tematy.
DEPLOY/PUSH: NIE WYKONANO

## 1. Polecenie i wejście

Pomiar: `node tools/i18n/check-new-code-en.mjs --report` (kod 0) w worktree na b2830a7fef + dispatch. Sekcja D5 raportu: 21897 trafień, 6996 ostrzeżeń (ostrzeżenia nie są liczone, jak w poprzednim planie). Pozostałe działy bramki bez zmian: D1 142, D2 8, D3 93, D4 11, D6 7431. Suma 29582.

Zasada przypisania (DZIALY.md, sekcje D1–D6): pierwszy pasujący wzorzec wygrywa, w tej kolejności:
1. `rust-port/engine/tests/p6_d4_*` → D4 (heurystyka: nazwa testu generatora map; DZIALY D4 = testy mapgen).
2. `rust-port/engine/tests/suite_*`, `parity_suite*`, `*.sh` → D5 (infrastruktura testów silnika; DZIALY D5 „wolne testy (tylko ich infrastruktura)”).
3. `rust-port/engine/tests/data_*`, `derived_values*`, `assets_manifest*` → D5, status SPORNE (testy danych: treść gry czy infrastruktura).
4. `rust-port/engine/tests/r3d_*`, `view_*` → D3 (heurystyka: nazwa DTO/widoku 3D).
5. pozostałe `rust-port/engine/tests/*` → D6 (katalog rust-port/engine = D6 poza DTO i mapgen, DZIALY).
6. `rust-port/view-model/*`, `rust-port/client/*` → D3, SPORNE (DTO i most silnik-UI; DZIALY nie nazywa tych katalogów).
7. `rust-port/spike-gpu-embed/*` → D2, SPORNE (osadzenie GPU w oknie).
8. `src-tauri/src/render_payload*.rs` → D3 (DZIALY D3 wprost).
9. `src-tauri/frontend-v2/src/rendering/renderPayload*` → D3, SPORNE (DTO renderu w froncie).
10. wszystko inne → D5, regula domyslna (tools, CI, harnessy, i18n frontu; DZIALY D5). Dotyczy też `src-tauri/frontend-v2/src/ui/**` (7377 trafień): DZIALY przypisuje D2 tylko wywołania 3D frontu; patrz sekcja 5 pkt 1.

## 2. Wynik podziału (suma = 29582 = suma bramki)

| Dział | Przed (bramka) | Po podziale | Zmiana |
|---|---:|---:|---:|
| D1 RENDERER | 142 | 142 | 0 |
| D2 OKNO | 8 | 14 | +6 (sporne) |
| D3 SILNIK-DTO | 93 | 590 | +497 (katalog 3, heurystyka 191, sporne 303) |
| D4 MAPGEN | 11 | 25 | +14 (heurystyka, p6_d4_*) |
| D5 CI-NARZEDZIA-I18N | 21897 | 15617 | −6280 |
| D6 ROZGRYWKA | 7431 | 13194 | +5763 (katalog/DZIALY) |
| Razem | 29582 | 29582 | 0 |

Trafienia D5 po podziale (`d5-dzialy.sh`, sekcja „by department and status”):
- regula domyslna (D5): 15413, w tym `src-tauri/frontend-v2/src/ui/**` 7377 (i18n frontu, zostaje D5);
- katalog/DZIALY (D5): 19 (infrastruktura testów silnika);
- sporne (D5): 185 (testy danych i manifestów zasobów).

## 3. Odpowiedź na pytanie o regułę domyślną (8348)

Trafienia D5 poza `rust-port/engine/tests/**` i `src-tauri/frontend-v2/src/ui/**` wynoszą 8348 (= 21897 − 6172 − 7377). Podział:
- do D3 (sporne): 306 = `rust-port/view-model` 253 (src 213, tests 40), `rust-port/client` 35, `src-tauri/frontend-v2/src/rendering/renderPayload*` 15, `src-tauri/src/render_payload_fog_tests.rs` 3;
- do D2 (sporne): 6 = `rust-port/spike-gpu-embed` (src 4, app 2);
- zostaje w D5 (regula domyslna): 8036 = `src-tauri/frontend-v2/tools/**` (harnessy, dom-harness, native-harness, tools) 6361, `src-tauri/frontend-v2/src/controller` 948 (w tym 240 trafień w 6 plikach z identyfikatorami 3D, sekcja 5), `src-tauri/frontend-v2/src/viewmodel` 216, pozostałe `src-tauri/frontend-v2/src/*` 236 (main*, viewRefresh, newGameWizard 196; rendering 2D 25; i18n 8; battlePanels 7), `tools/**` 137, `.github/workflows` 69, `src-tauri/frontend` (main.js) 67, `rust-port/i18n/tests` 2. Suma 8036.

Wniosek: z 8348 tylko 312 trafień ma wyraźny adres w innym dziale; reszta to narzędzia, CI i i18n, czyli zakres D5 z DZIALY.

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

1. Pliki z identyfikatorami 3D/kamery w froncie (zostają D5, 529 trafień w 7 plikach): `src-tauri/frontend-v2/src/ui/entityCards/renderer.ts` 289, `src-tauri/frontend-v2/src/controller/bridgeTypes.ts` 114, `controller/turnEvents.ts` 46, `controller/siegeEnd.test.mjs` 34, `controller/commands.ts` 31, `controller/cityAttack.test.mjs` 14, `controller/cityPick.test.mjs` 1. Odpowiedź, czy to „wywołania 3D” z DZIALY D2, wymaga decyzji właściciela dla każdej pozycji. Sprawdzone w treści: `ui/sceneTimingReport.ts` to raport czasu mapy bez sond WebGL, więc zostaje D5.
2. `rust-port/view-model` (253) i `rust-port/client` (35) jako D3: DZIALY nie wymienia tych katalogów; przypisanie to DTO/most, nie nazwa.
3. `rust-port/engine/tests/data_*`, `derived_values*`, `assets_manifest*` (185): zostają D5; mogą być treścią gry (D6).
4. `rust-port/engine/tests/r3d_*`, `view_*` (191) jako D3 i `p6_d4_*` (14) jako D4: heurystyka po nazwie.
5. `rust-port/engine/tests/*` → D6 (5763): zgodne z zasadą „katalog kodu” z dispatchu, ale DZIALY przy D5 wymienia testy silnika (infrastruktura). To jest decyzja właściciela.

## 6. Kontrola K1–K3 i bramki

- K1: skrypt odtwarzalny (`d5-dzialy.sh`, exit 0); suma działów = suma bramki (29582); każdy katalog ma podstawę (DZIALY albo treść plików, np. sceneTimingReport.ts sprawdzony w treści); sporne oznaczone (sekcja 5).
- K2: U09 rozbite na trzy rozłączne części ≤ 400, suma 851 (sekcja 4).
- K3: zmiany tylko w katalogu runu; `git add` konkretnych plików; bramka języka: patrz wynik commita w polu `summary`; `git diff --check` czysty. Komentarze i komunikaty skryptu po angielsku; etykiety danych (nazwy działów DZIALY, „regula domyslna”, „sporne”) zostają po polsku, bo są identyfikatorami działów i statusów z DZIALY.md i bramki.

## 7. Ograniczenia

- Klasyfikacja per katalog i nazwa, nie per trafienie; trafienia w plikach mieszanych (np. `bridgeTypes.ts`) mogą wymagać przeglądu przy przenoszeniu.
- Nie czytano treści wszystkich 1227 plików; treść sprawdzono wybiórczo (pkt 5.1 i sceneTimingReport.ts).
- Nie rozstrzygano, czy U09 ma być rozbijane po zakresach linii w kodzie; to tylko podział listy.

## 8. Granice

- Nie zmieniano `gra/` ani żadnego pliku spoza katalogu runu. Bez push, merge, PR, deployu i rerunów CI.
- Worktree tematu `/tmp/claude-0/s/978716030049/scratchpad/wt-jddz` nie usunięto (zgodnie z poleceniem).
- Skrypt wymaga node i bramki w worktree; nie korzysta z CARGO_TARGET_DIR ani node_modules.
