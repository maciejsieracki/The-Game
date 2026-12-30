# 24 — Obrona, runda 4

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
GOAL: Pełny spis tekstów po polsku w rendererze, kliencie i silniku (etap 1, bez zmian kodu), z którego da się rozpisać zmiany na działy. Obrona rundy 4: odpowiedź na zarzuty 1–2 Evaluatora r4 (23-evaluator-r4.md) i ich naprawa.
ZMIANY/COMMIT: Gałąź claude-wip/d5-teksty-3d, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-teksty-3d. Baza dbfaf6865a01321d0d68dd3917aaf23a618ec077; punkt wyjścia 07aaa01546e7ef2804dc337402c8d48dfd2e4083 (runda 4 Operatora). Allowlista zachowana: wyłącznie katalog runu. Zmienione pliki: `SPIS.md` (przeliczony dział, dowody wierszy 1025–1026, §Zakres, §Liczby, nowa sekcja §Korekty względem obrony r4), `buduj-wiersze-r4.py` (stała `DTO_D3`, `dzial()`, nadpisanie kolumny działu dla istniejących wierszy), nowy `24-obrona-r4.md`. Nieśledzone raporty 11, 17, 21, 23 NIE są dodawane do commita. Zero zmian w kodzie Rust i w `gra/`. SHA commita: pole `commit` wyniku (commit nie może zawierać własnego SHA).

TESTY:
- `python3 -I buduj-wiersze-r4.py` (z `rust-port/`, bez `--zapisz`) przed zmianą mapowania: dział B D6 943, D3 5; po zmianie: D3 49 (5 + 44), D4 34, D6 899; dział A bez zmian (D1 136, D2 1 wstępnie).
- `python3 -I buduj-wiersze-r4.py --zapisz` (z `rust-port/`): zapisano SPIS.md; kolejny przebieg bez `--zapisz`: `NEW` 0, `MISSING_IN_SCAN` 0, `KLUCZ_RECL` 25, `NIEW` 140, `NIER` 979, `FMT` 248, liczby identyczne z tabelą (idempotencja).
- Liczby po obronie r4 (wynik skryptu, nie ręczne): wiersze 1225 (A 199, B 1026); NIE TEKST GRY 106; tekst 1119 (A 137, B 982); NIEWIDOCZNE OBECNIE 140; NIEROZSTRZYGNIĘTE 979; widoczne potwierdzone 0; format 248; stały 871; klucz locales 250 / podciąg 36 / brak 585 / placeholder 248; web tak 477 / nie 270 / nieustalony 372; testy tak 456 / nie 291 / nieustalony 372. Zmienił się tylko dział: B D3 49, D4 34, D6 899.
- Sprawdzenie dowodów wierszy 1025–1026 na pliku (`sed -n`): `rust-port/engine/src/domain/diplomacy_truce_flow.rs:167` = `let eval = evaluate_proposal_with_params(`; `:24` = import w bloku `use`. `rust-port/engine/src/domain/siege_battle_session.rs:975` = `install_body_inputs(&mut body, &scene, [&atk_in, &def_in])?;`; `:52` = import (`activate_unit_for, body_unit_inputs, install_body_inputs, ...`).
- Sprawdzenie źródeł działu: `dyspozycje/autobot/workflow/DZIALY.md:7` (D3 „rust-port/engine/src/** (DTO/most dla 3D)”), `:11` (D6 „rust-port/engine/src/** poza DTO/render (D3) i mapgen (D4)”); `ZADANIA-DZIALOW.md` sekcja D3 (od wiersza 184) zawiera pozycje 23 (wiersz 209), 31 (217), 32 (218), 36 (222), 37 (223), 48–50 (234–236) o `render_frame.rs`.
- Nagłówki plików (`//!`) potwierdzające producentów DTO/render: `render_frame.rs` (RenderLayersDto/MapViewDto), `dto_bridge.rs` (DTO mgły i fotela), `city_view.rs` (CityViewDto), `map_view.rs` (MapViewDto), `overlays_view.rs` (OverlaysViewDto), `tile_yield_view.rs` (HexYieldDto). `siege_surrender.rs`: „kapitulacja oblezenia - czesc decyzyjna i skutki stanu miasta” (zasady gry, D6).
- `git diff --check`: czysto. `git diff --name-only` względem bazy: wyłącznie katalog runu.
- Cargo i npm NIE uruchamiano (zmiana nie dotyczy kodu Rust); katalog `.target` nie powstał. Natywnej aplikacji Tauri NIE uruchamiano. Brak push, PR, merge.

BLOKADY:
1. Ograniczenie metody skanu (bez zmian w tej rundzie): kompletność polskich literałów bez diakrytyków spoza zbiorów FW/VOC/lexicon nie jest dowiedziona (SPIS.md §Metoda OGRANICZENIE). Runda 4 Operatora dopisała 21 wierszy ręcznie (RECZNE_R4), co potwierdza, że skan ma luki.
2. Widoczność NIEROZSTRZYGNIĘTE (979 wpisów) i NIEWIDOCZNE OBECNIE (140) to dowody 1-skokowe (dopisek dispatchu r1); łańcuch do ekranu nie jest prześledzony; widoczne potwierdzone 0.
3. Przydział client → D2 pozostaje wstępny, do potwierdzenia przez orkiestratora (dispatch podaje D2 OKNO dla src-tauri; ZADANIA-DZIALOW nie wymienia rust-port/client wprost).
4. Rozszerzenie przydziału D3 poza listę Evaluatora (patrz ODPOWIEDZI pkt 1): 20 wierszy z `city_view.rs`, `map_view.rs`, `overlays_view.rs`, `tile_yield_view.rs`. Przyjęto regułę „producent DTO/render wg nagłówka pliku”. Jeśli orkiestrator uzna, że te cztery pliki zostają w D6, wystarczy usunąć je z `DTO_D3` i przeliczyć skryptem (kolumna działu, §Liczby).
5. SHA w dispatchu (`00-dispatch.md`) nie odpowiada commitowi rundy 1 — poza zakresem tego etapu.

ODPOWIEDZI NA ZARZUTY EVALUATORA r4 (23-evaluator-r4.md):

1. PRZYJMUJĘ — zarzut ważny, K1, przydział działu. Naprawione:
   - Dowód reguły: `dyspozycje/autobot/workflow/DZIALY.md:7` (D3 = DTO/most dla 3D) i `:11` (D6 = „poza DTO/render (D3)”); `ZADANIA-DZIALOW.md` wiersze 209–223 (pozycje 23, 31, 32, 36, 37 o `render_frame.rs`) i 234–236 (pozycje 48–50).
   - Kolumna „dział” zmieniona na D3 dla 24 wierszy wskazanych w zarzucie: `render_frame.rs` (20 wierszy: 131 = `:680`, 979 = `:215`, 698 = `:218`, 699 = `:220`, 700 = `:225`, 701 = `:228`, 702 = `:229`, 703–710 = `:311`–`:372`, 711 = `:679`, 712 = `:681`, 713–714 = `:751`, 980 = `:326`) oraz `dto_bridge.rs` (4 wiersze: 568 = `:85`, 569 = `:88`, 968 = `:87`, 969 = `:89`).
   - Ten sam przydział objął 20 wierszy producentów DTO z tej samej reguły, których zarzut nie wymienia: `city_view.rs` (8), `map_view.rs` (7), `overlays_view.rs` (3), `tile_yield_view.rs` (2). Reguła i lista są w §Zakres SPIS.md; to jest decyzja do potwierdzenia przez orkiestratora (patrz BLOKADA 4).
   - `siege_surrender.rs` (wiersze 130, 788–790): ROZSTRZYGNIĘTE, zostaje D6. Uzasadnienie: nagłówek `//!` pliku to „kapitulacja oblezenia - czesc decyzyjna i skutki stanu miasta” (zasady gry, nie DTO/render); w ZADANIA-DZIALOW żadna pozycja D3 nie wymienia tego pliku; D6 w DZIALY.md:11 obejmuje zasady gry.
   - Mapowanie w skrypcie: stała `DTO_D3` i funkcja `dzial()` w `buduj-wiersze-r4.py` (plik na liście → D3), plus nadpisanie kolumny działu dla istniejących wierszy. Dowód: po `--zapisz` kolejny przebieg daje `NEW` 0, `MISSING_IN_SCAN` 0, a `grep -c "| D3 |$" SPIS.md` = 49.
   - Liczby §Liczby przeliczone skryptem: dział B D3 49, D4 34, D6 899 (dawniej D3 5, D6 943).

2. PRZYJMUJĘ — nit, K1, dowód odwołań. Naprawione w wierszach SPIS.md:
   - Wiersz 1025 (`SPIS.md:1353`): pierwsze odwołanie to `engine/src/domain/diplomacy_truce_flow.rs:167` (wywołanie `let eval = evaluate_proposal_with_params(`); `:24` oznaczono jako „import”. Kolumna „łańcuch” i kolumna „odwołania” pokazują teraz `:167 (wywołanie)` i definicję `diplomacy.rs:3260 (definicja)`.
   - Wiersz 1026 (`SPIS.md:1354`): odwołanie `engine/src/domain/siege_battle_session.rs:975` (wywołanie `install_body_inputs(&mut body, &scene, [&atk_in, &def_in])?;`); `:52` oznaczono jako import.
   - Status NIEROZSTRZYGNIĘTE pozostaje: łańcuch do ekranu nie został prześledzony.

Dodatkowo: §Korekty względem obrony r4 w SPIS.md zapisuje te zmiany jako historię (bez nadpisywania rund 1–4).

RUNDY: 4/10 (ta runda: obrona r4, bez zmian kodu, po Evaluatorze r4).
NASTĘPNY KROK: Evaluator r5 (ten sam TEMAT, ten sam worktree) sprawdza: (a) wiersze 979, 698–714, 980, 568–569, 968–969 w kolumnie działu = D3 i §Zakres; (b) rozszerzenie D3 na city_view/map_view/overlays_view/tile_yield_view (decyzja, BLOKADA 4); (c) wiersze 1025–1026 pod kątem wywołań `:167` i `:975`; (d) przeliczenie `buduj-wiersze-r4.py` bez `--zapisz` daje liczby z §Liczby. Potem Final Control r5. Przydział client → D2 do potwierdzenia przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
