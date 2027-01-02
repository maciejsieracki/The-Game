# 21 — Final Control, runda 3/10

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101
GOAL: rozbicie długu językowego D5 (ok. 8348 trafień regułą domyślną) na działy wg katalogu kodu, U09 w częściach po maks. 400 trafień; tylko raport.
ZMIANY/COMMIT: brak zmian przez Final Control. Stan badany: 735c03323c (gałąź claude-wip/d5-jddz). Merge-base z bazą b2830a7fef = b2830a7fef (baza jest przodkiem). Diff b2830a7fef..735c03323c: 8 plików, wszystkie w katalogu runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, 14-operator-r2.md, 16-obrona-r2.md, 18-operator-r3.md, 20-obrona-r3.md, d5-dzialy.sh). Poza katalogiem runu: 0 plików. Allowlista zachowana. gra/ nietknięte.
TESTY: patrz tabela poniżej. Świeży worktree na 735c03323c, usunięty po badaniu. Nie czytano katalogu raportów (10/12/14/16/18/20); zarzuty i odpowiedzi oceniono wyłącznie z treści zarzutów i odpowiedzi w zadaniu oraz z pliku d5-dzialy.sh i kodu.
BLOKADY: (1) d5-dzialy.sh linia 47: uzasadnienie dla p6_d4_terrain8_state.rs brzmi „not map generation”, co jest fałszywe. Plik importuje mapgen: rust-port/engine/tests/p6_d4_terrain8_state.rs:15 (`civ_engine::domain::map_generator::GeneratedMap`), :22 (`civ_engine::domain::playable_map_gen::{`), :84 (`civ_engine::domain::map_generator::Terrain`). Klasyfikacja D6 sporne zostaje do decyzji właściciela, ale uzasadnienie jest błędne. (2) Odpowiedź obrony na zarzut 2 twierdzi, że „żadna linia w tych katalogach nie przypisuje działu”. Fałsz: rust-port/view-model/src/game_end.rs:1 nosi identyfikator `R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231`. Status sporne zostaje. Wymaga to poprawki zdania w odpowiedzi. Brak decyzji właściciela poza zarzutem 1 z raportu operatora (sporne grupy D6/D3/D4, patrz niżej).
RUNDY: 3/10 (dispatch 00-dispatch.md; RUNDA 1/10 w nagłówku nie zmieniono, nie wpływa na werdykt)
NASTĘPNY KROK: runda 4. Operator: (a) w d5-dzialy.sh linia 47 zastąpić basis zdaniem zgodnym z treścią, np. „gameplay test (AI turn, siege, pathfinding), also imports mapgen modules (:15, :22, :84); owner decision”, status disputed bez zmiany; (b) odtworzyć skrypt i potwierdzić, że liczby się nie zmieniły (sporne 7951, SUM 29582, U09 284/284/283); (c) w odpowiedzi na zarzut 2 skorygować zdanie o braku linii z przypisaniem działu (wskazać view-model/src/game_end.rs:1) i zostawić status sporne. Następnie Evaluator i Final Control z tym samym ID.
DEPLOY/PUSH: NIE WYKONANO

## Weryfikacja kryteriów końca (K1–K3 z 00-dispatch.md, zmierzone na 735c03323c)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: odtwarzalny skrypt w katalogu runu | `bash dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101/d5-dzialy.sh` w świeżym worktree na 735c03323c: exit 0, wyjście zgodne z odpowiedziami obrony | spełnione |
| K1b: suma po działach = suma wyjściowa | skrypt: „CHECK OK: sum of departments = gate total”; SUM 29582 = gate total 29582 (D1 142, D2 14, D3 590, D4 25, D5 15617, D6 13194) | spełnione |
| K1c: każdy przypisany katalog ma uzasadnienie (DZIALY.md lub plik:linia) | Sprawdzono: DZIALY.md wiersze D2 (gpu3d, frontend 3D), D3 (engine/src DTO, render_payload.rs), D4 (mapgen), D5 (tools, CI, i18n frontu), D6 (engine/src poza DTO/mapgen) potwierdzają grupy. Statusy w skrypcie: tylko content / disputed / catalog/DZIALY / default rule; brak „heuristic” (grep: 0). Evidence-line: view/r3d 187 treść w 10 plikach (np. view_overlays_build.rs:12, r3d_podswietlenie_budowy.rs:27, r3d_ruch_sciezka_kontrakt.rs:22), render_payload_fog_tests.rs:10, p6_d4_civ_capacity.rs:43, p6_d4_start_city_names.rs:13, p6_d4_start_hex.rs:12 potwierdzone. Błąd: basis p6_d4_terrain8_state.rs (linia 47) fałszywy (patrz BLOKADY 1) | niespełnione w jednym uzasadnieniu (terrain8); pozostałe spełnione |
| K1d: sporne oznaczone jako sporne, nie zgadywane | Suma statusu disputed w klasyfikacji: 6 (D2) + 307 (D3) + 9 (D4) + 1866 (D5) + 5763 (D6) = 7951; skrypt: „Disputed hits: 7951”. Grupy „inference from the directory name” (view-model, client, spike-gpu-embed) oznaczone sporne (ostatnia faza w tabeli) | spełnione |
| K2: U09 rozbite na rozłączne części po maks. ok. 400 | Skrypt: U09-a 3–1645 (284), U09-b 1657–3160 (284), U09-c 3161–4432 (283); SUM 851 = total pliku 851; rozłączne zakresy; max 284 ≤ 400 | spełnione |
| K3a: zmiany tylko w katalogu runu | `git diff --name-only b2830a7fef 735c03323c \| grep -v '^dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101/' \| wc -l` = 0 | spełnione |
| K3b: skrypt i komentarze po angielsku | `LC_ALL=C grep -c -P '[^\x00-\x7F]' d5-dzialy.sh` = 0 (brak znaków spoza ASCII; treść czytana: komentarze i komunikaty po angielsku) | spełnione |
| K3c: git diff --check czysty | `git diff --check b2830a7fef 735c03323c` exit 0, brak wyjścia | spełnione |
| K3d: bramka języka 0 | `node tools/i18n/check-new-code-en.mjs --base b2830a7fef --head 735c03323c`: „0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s)”, exit 0. Uwaga: wynik 0 jest pusty, bo zakres zawiera tylko .md i .sh poza zakresem bramki | spełnione (z zastrzeżeniem: bramka nie objęła żadnego pliku) |
| GOAL: podział 8348 trafień regułą domyślną | skrypt: default-rule poza rust-port/engine/tests i src/ui = 8348; po reasignacji D5 = 13732 + 1866 + 19 = 15617 | spełnione (odtworzone) |

Kryteriów niemierzalnych brak. Dispatch nie zawiera dopisków rund poza nagłówkiem RUNDA i kryteriami K1–K3.

## Orzeczenie per zarzut

1. **NAPRAW.** Zarzut trafny i w głównej części naprawiony. Odtworzone: 208 trafień bez dowodu przeszło do 195 treść (D3 190 + D4 5) i 13 sporne (D3 4 + D4 9); sporne łącznie 7951 (zgodnie z odpowiedzią). Treść dla 187 trafień r3d_/view_ w 10 plikach, p6_d4 5 trafień (3 pliki) potwierdzona liniami. Korekta faktu obrony zgodna z raportem: p6_d4_terrain8_state.rs pojawia się w raporcie gate tylko jako ostrzeżenie (linia 4359, sekcja D5, 979–29872); sekcja D4 (964–978) nie zawiera tego pliku. Do naprawy: basis linii 47 skryptu (BLOKADA 1).
2. **ODDAL.** Zarzut jest spełniony przez oznaczenie: status sporne i jawne zdanie w basis („inference from the directory name”, linie 69, 71, 73) odpowiadają na wymóg K1 z drugiego członu zarzutu. Zdanie w odpowiedzi, że plik:linia jest niemożliwe, jest błędne (BLOKADA 2), ale nie zmienia statusu i nie jest podstawą do przywrócenia zarzutu. Wymaga poprawki zdania w odpowiedzi.

## Ustalenia do naprawy (dla Operatora, runda 4)

1. d5-dzialy.sh linia 47: basis dla rust-port/engine/tests/p6_d4_terrain8_state.rs zawiera „not map generation”. Fałsz, bo plik importuje map_generator i playable_map_gen (linie 15, 22, 84). Poprawić basis; status disputed zostaje. Odtworzyć skrypt i potwierdzić liczby (sporne 7951, SUM 29582, U09 851).
2. Odpowiedź obrony r3 na zarzut 2: zdanie „żadna linia w tych katalogach nie przypisuje działu” jest fałszywe (rust-port/view-model/src/game_end.rs:1 z identyfikatorem R-CLAUDE-R3D-D3). Poprawić zdanie; nie zmienia statusu sporne.
3. Nit (bez wpływu na werdykt): bramka języka nie objęła żadnego pliku w zakresie (tylko .md i .sh). Wynik 0 jest poprawny, ale pusty; w raporcie operatora to należy nazwać.
4. Nit: tests/p6_d4_civ_capacity_data/uruchom-mape.sh (3 trafienia) trafia pod wzorzec p6_d4_* przez glob `*` w bashowym case (dopasowuje też ścieżki z ukośnikami). Klasyfikacja disputed jest bezpieczna; warto to wpisać w basis.
5. Nit: kategoria „content” przyjmuje też dopasowania w komentarzach dokumentacyjnych (//!, //), np. r3d_bitwa_dto_kontrakt.rs:2, r3d_sejw_stan_3d.rs:4, view_overlays_reach_path.rs:2. Są treścią pliku, ale słabszym dowodem niż `use`. Można to dopisać w opisie statusu.

Po poprawkach 1–2 należy ponownie uruchomić Evaluator i Final Control z tym samym ID R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101. Werdykt PASS dopiero wtedy.
