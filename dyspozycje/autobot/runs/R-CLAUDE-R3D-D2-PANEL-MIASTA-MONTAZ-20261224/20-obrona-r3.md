# Obrona, runda 3

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224
GOAL: gracz otwiera panel własnego miasta jak w web i widzi dane silnika, a tam, gdzie ich nie ma, jawne „brak danych”.
ZMIANY/COMMIT: ff8b8a22555042159d3c9e4bee698c94a99237f0 (harness, lista wyjątków, mutacje, dwa testy); ten raport w następnym commicie. Tylko pliki z allowlisty rundy. Kod gry bez zmian.

## Wynik

`npm run harness:i18n` jest zielone. Żadnego z 7 widoków gracz nie może dziś zobaczyć w panelu miasta: panel wczytuje ich moduły, ale ich nie wywołuje. Harness mówi to teraz wprost i nadal czerwienieje, gdy ktoś zacznie taki widok pokazywać.

## Odpowiedzi

1. PRZYJMUJĘ — kryteria 16 i 17 spełnione.
   - Sprawdzenie: test na prawdziwym `main.ts` liczy wywołania funkcji tych widoków (`main.cityPanel.test.mjs:133`, test `:632`). Otwiera panel, przechodzi 9 zakładek, najeżdża na każdy element i klika go. Wynik: 0 wywołań każdej funkcji we wszystkich 17 testach pliku. Licznik działa, bo widok naprawdę pokazywany (`renderCityIconRightRail`) ma wynik powyżej zera.
   - Skoro widoki są niewidoczne, wyjątki „stale” zostają, z prawdziwym powodem (tabela niżej). `appWiring` byłby nieprawdą.
   - Reguła K2 nie jest osłabiona. `i18n-panels.exceptions.json:4` (`importedNotShown`) podaje dla każdego z 7 widoków dokładną listę plików, które go importują. Nowy importer, zbędny wpis albo inny plik lub symbol niż w `SCENE_MOUNT` to czerwień (`i18n-panels.mjs:295-324`). Pozostałe widoki działają po staremu.
   - Teksty, które panel naprawdę pokazuje, zmieniają się od razu PL → EN → PL w każdej zakładce, także przy otwartej karcie garnizonu (`main.cityPanel.test.mjs:606`). Poprzedni test klikał zakładkę po zmianie języka, więc nie wykryłby braku odświeżenia.
   - Mutacje: było 29, jest 32, wszystkie czerwone. M30: panel importuje listę budowy. M31: panel wywołuje ją bez nowego importu. M32: panel bez odświeżenia po zmianie języka. Dla M31 i M32 ten sam test jest najpierw sprawdzany na kopii bez mutacji i musi być zielony.
2. PRZYJMUJĘ — kryterium 18: przejrzane wszystkie workflow, które obejmują pliki tematu. Kroki i wyniki w tabeli niżej. Trzech rzeczy nie da się tu sprawdzić: Windows, Rust 1.88 i zadania CI dla crate'ów, których temat nie zmienia.
3. PRZYJMUJĘ — kryterium 19: scalenie z `claude-wip/d2-lista-dyplomacji` (39a21ace77) w osobnym worktree jest bez konfliktu i zielone: harness:i18n, 32 z 32 mutacji czerwone, typecheck:harness, tsc, check, node --test 686 ok, 0 błędów, 1 pominięty. Lista dyplomacji nie wymaga żadnej zmiany w harnessie. Musi tylko dostać ten commit.

## Dlaczego widoki są niewidoczne (kryterium 16)

| Wpis | Kto importuje | Dlaczego gracz go nie widzi |
|---|---|---|
| hud-bottom-bar | ui/hud.ts | pasek tworzy `showHud`, którego w porcie nic nie wywołuje |
| city-section-title | 7 sekcji K08 (k08b-purchase, k08c-podzial, k08d-religia, k08d-slider, k08d-wealth, k08e-karty-b, k08e-magazyn) | sekcje rysuje `cityPanelSections.ts`, nie K08 |
| city-build-list | k09a-rerender.ts | wywołanie jest tylko w rysowaniu bez ramki, a panel zawsze ma ramkę |
| city-build-list-rival | k09a-rerender.ts | jak wyżej; panel obcego miasta się nie otwiera |
| stock-resource-labels | k05b-host.ts | karty podziału i jednostek nie są pokazywane |
| stock-resource-k05a | cityPanelK06bDelegates.ts | listy budowy i rekrutacji nie są pokazywane |
| stock-resource-building-card | k05b-karty.ts, entityCards/renderer.ts | budynki są listą nazw, bez karty |

Przy okazji poprawiony powód pięciu innych scen (city-list, city-exit-footer, diplomacy-placeholder, stock-cost-chips, stock-resource-empire). Mówił, że ich moduł jest nieosiągalny z `main.ts`; dziś moduł jest osiągalny, a funkcja nadal nie jest importowana.

TESTY:

| Workflow | Krok | Wynik |
|---|---|---|
| frontend-v2 | node --test (wszystkie) | 669 ok, 0 błędów, 1 pominięty |
| frontend-v2 | npm run check | ok |
| frontend-v2 | harness:i18n | PRZED: kod 1, 7 naruszeń; PO: kod 0 |
| frontend-v2 | typecheck:harness, typecheck | ok |
| frontend-v2 | harness:i18n:mutate | kod 0, 32 z 32 czerwone, 2 min |
| frontend-v2 | harness:newgame-rust-path | ok, 24 przypadki |
| frontend-v2 | harness:mapa-duza (Chromium) | ok |
| frontend-v2 | harness:newgame (Chromium) | ok, 0 nieoczekiwanych różnic |
| frontend-v2 | npm ci, pobranie pinów, instalacja Playwright | pominięte: użyte lokalne paczki i piny |
| bridge-contract | node tests/bridge_contract.cjs, repo bez zmian po teście | ok |
| tauri-gpu3d | cargo test --features gpu3d, szeregowo, REQUIRE_GPU=1 | 265 ok, 0 błędów, 7 oznaczonych jako ignored; adapter llvmpipe, test e2e ok |
| rust-lint | strażnik pokrycia; src-tauri: fmt, clippy bez cechy i z gpu3d | ok |
| rust-lint | view-model, client, web-compare-engine-inputs | NIESPRAWDZONE: temat nie zmienia tych crate'ów |
| msrv | strażnik deklaracji (test i repo) | ok |
| msrv | cargo check na Rust 1.88 | NIESPRAWDZONE: w kontenerze jest tylko 1.97 |
| msrv, rust-lint | build frontendu | ok (`vite build` do katalogu poza repo) |
| tauri-windows-check | strażnik wersji w Cargo.lock | ok |
| tauri-windows-check | cargo check na Windows | NIESPRAWDZONE: brak Windows |
| code-language | dwa testy własne, lint dodanych linii (względem bazy rundy) | ok, 0 trafień |
| (dispatch) | git diff --check | ok |

Pozostałe workflow nie obejmują plików tematu (actionlint, cargo-locked, rust-engine, rust-renderer) albo działają tylko na innej gałęzi (tauri-windows).
Żaden test nie został usunięty ani osłabiony.

## Próbne scalenia (kryterium 19)

- `claude-wip/d2-lista-dyplomacji` (39a21ace77): bez konfliktu, bramki frontu zielone (odpowiedź 3).
- `claude-wip/d2-nowa-gra-blad` (310080a20d): bez konfliktu. Po scaleniu harness:i18n zielony, `src/main*.test.mjs` 108 ok.

## Uwagi

- Lista dyplomacji i ekran błędu nowej gry kolidują ze sobą w `src/main.ts`, gdy scalić obie na ten temat. To nie wina tego tematu, ale druga z nich będzie wymagała ręcznego scalenia.
- Licznik wywołań dowodzi tylko drogi przez panel miasta. Inny ekran, który pokaże kartę budynku przez `entityCards/renderer.ts`, nie doda nowego importera, więc wymaga własnego sprawdzenia.
- Pierwszy bieg bridge_contract przerwał mój limit 9 minut (część silnika 66 ok). Drugi, z dłuższym limitem, przeszedł w całości.
- NIE_ZMIERZONO: natywne okna Tauri.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
