# 24-obrona-r4: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (pozycja 29 D6, część a)
GOAL: obrona zarzutów Evaluatora z rundy 4 (zarzuty 1-3) bez zmiany zachowania silnika; każdy zarzut zamknięty dowodem z pinu 07d2fbd72 albo z kodu.
ZMIANY/COMMIT:
- `rust-port/engine/src/domain/player_production.rs` (tylko komentarze nagłówka modułu): zakres odczytu `researched_techs_by_owner` (zarzut 1); sprawdzenie wejść z UI w czasie bitwy oblężniczej (zarzut 2).
- `rust-port/engine/src/domain/playable.rs` (tylko komentarz przy `set_human_researched_techs_for_scenario`): doprecyzowanie zdania o budynkach epoki 1 (zarzut 3).
- Kod wykonawczy, wektory, testy i `bridge.rs` bez zmian.
- Commit kodu: `dc08ad103d6966df0b45e68a09219c7c7a9ef15d` (na `claude-wip/d6-produkcja-kolejka`, baza `e9d22a4f0`). Raport w osobnym commicie; SHA końcowego commita w polu `commit` wyniku.
- Nie dodano: `gen-err.txt` (nieśledzony, sprzed rundy) i `.target/` (usunięty po bramkach).

TESTY (CARGO_TARGET_DIR w worktree, CARGO_INCREMENTAL=0, debug info wyłączone, CARGO_BUILD_JOBS=2):
- `cargo +1.97.0 test --no-fail-fast` (engine), po wszystkich zmianach: exit 0; 605 binarek; 4850 passed, 0 failed.
  - `bridge_contract`: 34 passed, 0 failed.
  - `p6_produkcja_kolejka`: 13 passed, 0 failed.
  - `p6_produkcja_kolejka_vectors`: 1 passed, 0 failed.
- `cargo +1.100.1 clippy --all-targets -- -D warnings`: exit 0.
- `cargo +1.100.1 fmt --check`: exit 0.
- `cargo +1.97.0 fmt --check`: nie uruchomiono; w tym środowisku toolchain 1.97.0 nie ma komponentu rustfmt (`cargo-fmt is not installed`). Clippy na 1.97.0 nie uruchomiono z tego samego powodu (nie instalowano komponentów). Wynik R4 „fmt 1.97.0 exit 0” nie został tu odtworzony.
- `git diff --check`: exit 0.
- Wektory (`gen.mjs`) nie regenerowane: zmiany dotyczą wyłącznie komentarzy w plikach Rust, `vectors.json` nietknięty.

## Odpowiedzi na zarzuty Evaluatora (runda 4)

1. PRZYJMUJĘ — zakres w nagłówku był nieaktualny. Zarzut dotyczył pliku przed wstawieniem ośmiu linii nagłówka w rundzie 4; w bieżącym pliku odczyt jest tu:
   - `player_production.rs:307` `let techs: Vec<String> = state`, `:309` `.researched_techs_by_owner`, `:312` `.unwrap_or_default();` (funkcja `player_available_items`, definicja w linii 291).
   - `player_production.rs:283-290` to komentarz dokumentacyjny tej funkcji (tu wzmianka o `researched_techs_by_owner` w linii 289).
   - Nagłówek (linie 52-55) zapisuje: „odczyt przez `unwrap_or_default` (`player_production.rs` ok. 307-312, w `player_available_items`; ok. 283-290 to komentarz dokumentacyjny tej funkcji)”.
   - Numery 299-304 z zarzutu odpowiadały stanowi sprzed wstawienia nagłówka (przed rundą 4 odczyt był w 299-304, po wstawieniu +8 = 307-312). Dowód: `grep -n '.researched_techs_by_owner'` w bieżącym pliku daje linię 309.

2. PRZYJMUJĘ — ścieżki UI sprawdzone; wynik zapisany w nagłówku `player_production.rs` (linie 37-50). Ustalenia z pinu 07d2fbd72 i z worktree:
   - `main.ts:6742` (`if (isBattleSceneOpen()) return false;`) jest w `isWorldMapUnitMode` (`main.ts:6733`). Steruje kamerą (`edgePanActive`, `main.ts:2219`) i trybem jednostek mapy, nie panelami HUD. Poprzednie zdanie „nakładka blokuje wejście do mapy (`main.ts:6742`)” było więc za szerokie; zastąpione opisem fizycznej blokady.
   - Blokada fizyczna: `gra/src/battle/battleScene.ts` ok. 2820-2832 — nakładka `overlay` ma `position: 'fixed'`, `inset: '0'`, `zIndex: '9999'`, tło `rgba(0,0,0,0.88)`, dołączona do `document.body`, bez `pointerEvents: 'none'`.
   - Warstwy pod nią: pasek HUD `gra/src/ui/hud.ts:2102` `zIndex` 310 (lub 404 przy `mapChromeSuppressed`); lista miast `gra/src/ui/sideListHud.css.ts:32` `z-index:311`; panel zdarzeń `gra/src/ui/sidePanelHud.ts:185` `z-index:305`. Każda warstwa jest poniżej 9999.
   - Ścieżki z zarzutu: `onSelectCity` `main.ts:26533-26537` (`openCityPanelForPlayer`); linki zdarzeń `main.ts:17253` (`cityIdFromRevoltEventId`/`cityIdFromProdEmptyEventId`) i `main.ts:27074` (`cityIdFromProdEmptyEventId`, klik w zdarzenie). Wszystkie leżą pod nakładką, więc klik nie dociera do handlera.
   - Ograniczenia zapisane w nagłówku: sprawdzenie jest statyczne (bez uruchomienia przeglądarki; zakaz natywnej aplikacji i brak testu wizualnego w tej rundzie); wejście klawiaturą nie zostało sprawdzone; pozostałe wywołania `openCityPanelForPlayer` (`main.ts:19011`, `27083`, `30149`, `30387`, `32630`) nie zostały sprawdzone pojedynczo.
   - DO DECYZJI WŁAŚCICIELA (pozostaje, nie wynika z kodu): czy bramka `ensure_no_siege_battle` w `enqueue`/`remove`/`promote`/`pause` ma zostać jako świadome odstępstwo od webu, skoro web tych akcji nie blokuje przy oblężeniu. Nagłówek to opisuje i nie rozstrzyga.
   - Test odmowy w czasie bitwy nadal nie dodany (opcjonalny; pole `siege_battle` jest prywatne).

3. PRZYJMUJĘ — zdanie w `playable.rs:2225-2228` (doc `set_human_researched_techs_for_scenario`) było nieprecyzyjne. Nowy tekst: „w stolicy dostępny jest tylko `palac`. Z trzech budynków epoki 1 bez technologii (`palac`, `dom_starszyzny`, `garnizon`; web `gra/data/buildings.json`, pin 07d2fbd72: `techUnlock` `-`) `dom_starszyzny` i `garnizon` mają `lokalizacja` `region` i w stolicy odpadają.”
   - Dowód z pinu (`git show 07d2fbd72:gra/data/buildings.json`): `palac` — `epokaWejscia` 1, `wymagania` `-`, `techUnlock` `-`, `lokalizacja` `stolica`; `dom_starszyzny` — `epokaWejscia` 1, `wymagania` pusty, `techUnlock` `-`, `lokalizacja` `region`; `garnizon` — `epokaWejscia` 1, `wymagania` pusty, `techUnlock` `-`, `lokalizacja` `region`.
   - Zestawienie wszystkich wpisów z `epokaWejscia` 1 i `techUnlock` `-` lub pusty daje dokładnie te trzy pozycje, więc „tylko `palac`” w stolicy jest poprawne.
   - Zgodnie z tym test `tests/p6_produkcja_kolejka.rs:466` (komentarz „Jedyna dozwolona pozycja w stolicy to `palac`”) pozostaje spójny.
   - Numer linii setter `set_human_researched_techs_for_scenario` w `playable.rs` zmienił się z 2226 na 2228; odwołanie w nagłówku `player_production.rs:59` zaktualizowano.

BLOKADY: brak techniczny. Pozostaje pytanie właściciela z odpowiedzi 2 (bramka oblężnicza jako odstępstwo od webu) oraz niesprawdzona statycznie ścieżka klawiaturowa i pięć wywołań `openCityPanelForPlayer` (nie wpływa na kod; zapisane w nagłówku).

RUNDY: 4/5

NASTĘPNY KROK: Evaluator (runda 5 ze zmianami wyłącznie komentarzy) i Final Control z tym samym ID. Decyzja właściciela o bramce oblężniczej jako odstępstwie od webu do potwierdzenia przed `READY_FOR_DEPLOY`.

DEPLOY/PUSH: NIE WYKONANO
