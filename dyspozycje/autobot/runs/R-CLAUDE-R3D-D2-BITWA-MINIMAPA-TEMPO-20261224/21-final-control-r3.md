# 21-final-control-r3: R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224 (D2-52 węzeł B, D2-41)
GOAL: w trakcie szturmu gracz widzi w oknie 3D minimapę bitwy z rzędem Tempo jak w web; klik i przeciągnięcie na minimapie przesuwają kamerę bitwy, a przyciski pauzują i zmieniają prędkość.

Kod i testy bez wad; gałąź scala się z wip bez konfliktu i na scalonym drzewie testy `gpu3d` są zielone. Jedno kryterium jest niespełnione formalnie: stopka 4 commitów tej rundy zawiera nazwę modelu. Nie wymaga to kolejnej rundy.

## ZMIANY/COMMIT

Oceniany stan: `909646f80e`. Final Control nic nie zmienił ani nie zatwierdził.

- merge-base z `b1d2b1c387` = `b1d2b1c387`; z `d04d36141f` = `d04d36141f`. Oba są w całości scalone.
- Pliki własne tematu (różnica wobec czystego scalenia `d04d36141f` + `b1d2b1c387`): 38, wszystkie na allowliście: katalog runu, `locales/{pl,en}/battle-panels.ftl`, `battlePanels/**`, `ui/battleMinimap.ts`, `gpu3d/{battle_camera,battle_panels,mod,panel_window,runtime,siege_lead,siege_tests,state_event}.rs`, `testdata/**`. `gra/`, `lib.rs` i `capabilities` bez zmian tematu.

## ORZECZENIE

**Zarzut 1: NAPRAW — wykonane w tej rundzie, nic nie zostaje do zrobienia.** Tezy odpowiedzi sprawdzone osobno:

| Teza | Wynik sprawdzenia |
|---|---|
| dwa scalenia `--no-ff`, historia nieprzepisana | prawda: `3ff76f9f05` (rodzice `f87a55aeef`, `b1d2b1c387`), `2e22e70f54` (rodzice `3ff76f9f05`, `d04d36141f`); `f87a55aeef` jest przodkiem |
| konflikt tylko w `runtime.rs`, obie strony zachowane | prawda: `git show --remerge-diff` pokazuje tylko `tick_frame`; zostały odczyt paneli po kamerze i czas pulsu. Drugie scalenie bez ręcznych zmian |
| tryb budowy w całości z D2-35+56 | prawda: różnica `map_ui.rs`, `build_ghost.rs`, `map_ui_tests.rs` wobec `b1d2b1c387` jest pusta |
| web nie patrzy na numer przycisku, port też nie | prawda: pin `battleScene.ts:11835-11875` i `tempoMinimap.ts:113-141` |
| 10 kroków fixture policzonych kodem pinu | prawda: fixture wygenerowany od nowa (szturmy z silnika, potem generator) jest identyczny bajt w bajt |
| test Escape z panelem miasta | prawda: porównuje wszystkie stany minimapy i kamerę w 60 klatkach, z panelem i bez |
| bramki i liczby testów | potwierdzone własnym przebiegiem, tabela niżej |
| żaden test nie usunięty przez gałąź | prawda: wobec `d04d36141f` nie brakuje żadnej nazwy. Wobec `f87a55aeef` i `b1d2b1c387` brakuje tylko nazw testów JS, które zmienił sam wip (moje wyszukiwanie znalazło 7, odpowiedź podaje 9; wniosek ten sam) |
| testów na drzewie z nowym wip nie uruchamiano | uzupełnione tutaj: 331 zielonych na scaleniu z `1c2ee2c157` |

Mutacje własne: 6/6 czerwonych.

| Mutacja | Czerwone testy |
|---|---|
| `runtime.rs`: panele nie są wysyłane | 8 |
| `runtime.rs:1299`: usunięty czas pulsu | 3 w `build_ghost` (w samym `siege_tests` 0) |
| `window_keys.rs`: bitwa zatrzymuje klawisze otwartego panelu miasta | 1, nowy test Escape |
| strona: tylko lewy przycisk | 1 |
| strona: koniec przeciągania po puszczeniu lewego | 2 |
| strona: próg 3 px zamiast 6 px | 1 |

## KRYTERIA KOŃCA

Skróty: LIB = `cargo test --features gpu3d --lib` bez filtra, 1.100.1: 331 zielonych, 0 czerwonych, 11 pominiętych. NODE = `node --test` z jawną listą: 783 zielone, 0 czerwonych, 1 pominięty. CHR = `chromium-minimapa.mjs` na świeżym buildzie: kod 0, różnic 0, błędów stron 0.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| R1-1 tabela web → port; przycisk bez funkcji nie udaje | odczyt `tabela-minimapa.md`: elementy, dane, akcje, widoczność ze stanem i odnośnikami; AUTO wyłączony i opisany jako RÓŻNICA; próba okien: klik w AUTO → nic | spełnione |
| R1-2 obraz, położenie i rozmiar jak w web, DPI 1 i 2 | CHR: 9 układów (szerokości 230-1920, DPI 1, 1,5 i 2), po 14/14 stanów zgodnych: DOM, prostokąty, style, piksele okna i minimapy | spełnione |
| R1-3 klik, przeciąganie, próg, ograniczenia, prostokąt widoku | CHR: 8 gestów w 3 układach zgodnych z kodem pinu; LIB: `clicks_and_drags_of_the_page_work_like_in_the_web`, `the_minimap_shows_what_the_web_draws`; regeneracja fixture z pinu: `cmp` kod 0 | spełnione |
| R1-4 pauza i prędkość tą samą drogą co P i V | LIB: te same testy, fixture ma kroki z klawiszami V i P oraz przyciskami; NODE: wygląd i krańce drabiny | spełnione |
| R1-5 mysz i fokus | CHR: przeciąganie poza panel zgodne; NODE: `preventDefault` tylko przy naciśnięciu. Część okienkowa: zapis próby Xvfb z rundy 1 (klik obok i kółko → `map3d`, V i P po kliku w minimapę → `map3d`) | spełnione, część okienkowa na dowodzie rundy 1 |
| R1-6 zamknięta lista wejść, odmowy | LIB: `inputs_of_the_page_are_a_closed_list`, `the_page_of_the_panels_runs_only_its_own_command`, `the_page_of_the_panels_cannot_change_the_map`; `capabilities` bez zmian | spełnione |
| R1-7 dane po zmianie, koszt, zniknięcie | `perf_battle_panels --ignored`: bez zmiany mediana 1,48 µs, p99 2,27 µs; ze zmianą 20,69 µs, p99 53,19 µs; LIB: `inputs_of_the_page_end_with_the_fight`, `the_panels_live_as_long_as_the_fight` | spełnione |
| R1-8 szturm → fixture → strona; droga powrotna; mutacje; próba okien | regeneracja identyczna; LIB, NODE, CHR zielone; mutacje czerwone; zapis `proba-okien-1/2.txt`: `Grab`, `Go`, `Drag` dochodzą do modułu okna | spełnione, próba okien na dowodzie rundy 1 |
| R1-9 testy nieosłabione, bramki zielone, krok CI dla Windows | LIB, NODE; porównanie nazw testów; krok wskazany: `tauri-windows-check.yml`, `cargo check --locked --features gpu3d` | spełnione |
| R2-1 panel miasta nad bitwą nie zmienia minimapy | LIB: `the_city_panel_over_a_storm_does_not_change_the_minimap` | spełnione |
| R2-2 `mapUi` nieprzyjmowany z okna `battle-panels` | LIB: `the_page_of_the_panels_cannot_change_the_map` | spełnione |
| R2-3 nowa gra i wczytanie podczas przeciągania | LIB: `another_game_during_a_drag_of_the_minimap_ends_the_drag`; NODE: `another game takes the panel away in the middle of a drag` | spełnione |
| R2-4 testy obu stron zachowane po scaleniu | LIB; brak utraconych nazw wobec `d04d36141f` | spełnione |
| R3-1 scalenia bez przebazowania, istniejące commity nieprzepisane | `git log`, `merge-base --is-ancestor`: kod 0 | spełnione |
| R3-2 `map_ui`, `build_ghost`, `set_build_mode` z D2-35+56, zmiany minimapy zachowane | `git diff b1d2b1c387 HEAD` pusty dla trzech plików; `--remerge-diff` | spełnione |
| R3-3 drugi przycisk myszy jak w web, z testem | NODE, LIB, CHR (także numery przycisków prawdziwej myszy); 2 mutacje czerwone | spełnione |
| R3-4 Escape z panelem miasta nie zmienia minimapy ani tempa | LIB: `escape_of_the_city_panel_over_a_storm_does_not_change_the_minimap`; mutacja czerwona | spełnione |
| R3-5 `git merge-tree` z wip bez konfliktu | kod 0 z `1c2ee2c157`, z `b1d2b1c387` i z wip przesuniętym w trakcie kontroli na `f5337bf88d` | spełnione |
| R3-6 KOD-EN | `check-new-code-en.mjs` z bazą wip, `d04d36141f` i `79490b82ba`: kod 0, 0 trafień, 6 ostrzeżeń | spełnione |
| R2/R3 stopka commita bez nazwy modelu | `git log` trailers: `3ff76f9f05`, `2e22e70f54`, `dec5172a26`, `909646f80e` mają nazwę modelu | **niespełnione** (uwaga 1) |

**Nie da się zmierzyć w tym środowisku:** kompilacja i zachowanie na Windows (brak systemu; sprawdzi CI). Próby okien pod Xvfb nie powtarzałem: `panel_window.rs`, strona paneli i `capabilities` są bez zmian od rundy 1 (`git diff 7d7597afd8 HEAD` pusty), a dopisek rundy 2 to dopuszcza.

## TESTY

- Kod 0 na `909646f80e`: LIB, NODE, clippy `-D warnings` z `gpu3d` i bez, `cargo fmt --check`, `tsc --noEmit`, `npm run check`, `harness:i18n`, `harness:i18n:mutate`, `typecheck:harness`, build poza repo, `git diff --check`.
- `bramki-przed-push.mjs --base` wip: kod 0, 5 szybkich bramek zielonych. Długich `bridge-contract-cjs` i `i18n-testy` nie uruchamiałem; zrobi je CI.
- Drzewo scalone z wip `1c2ee2c157`: LIB 331 zielonych, 0 czerwonych. Na `f5337bf88d` sprawdzone tylko scalenie, bez testów.

## BLOKADY

Brak. Uwagi, żadna nie wymaga poprawki przed integracją:

1. **Stopka commitów.** Polecenie rundy żąda stopki bez nazwy modelu, ustawienia sesji narzucają nazwę. Autor to ujawnił. Poprawka wymagałaby przepisania historii, a skutku dla kodu nie ma. Orkiestrator może ją ujednolicić przy integracji.
2. **Odnośniki w `tabela-minimapa.md`** do `runtime.rs` przesunęły się po scaleniu (odczyt paneli: tabela podaje 1220, teraz 1292-1297).
3. **Windows:** NIESPRAWDZONE do czasu CI.

RUNDY: 3/5
NASTĘPNY KROK: push na gałąź `-fc` i integracja orkiestratora, potem CI
DEPLOY/PUSH: NIE WYKONANO
