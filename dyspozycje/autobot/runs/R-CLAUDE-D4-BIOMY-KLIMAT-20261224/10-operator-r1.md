STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-BIOMY-KLIMAT-20261224
GOAL: Dla domyślnych ustawień kreatora rozkład terenów, lasu i klimatu w porcie jest taki sam jak w webie na wielu seedach, a strzeże tego szybki test ze statystyką z uruchomionego pinu.

WYNIK: 88 z 88 zmierzonych map jest identycznych (web 07d2fbd72 i port): liczby terenów i lasu dla całej mapy i w 10 pasach r, skróty 9 części i skrót pełnej mapy. Rozbieżności brak, więc kod generatora nie był zmieniany; pomiar PRZED i PO dotyczy tego samego kodu src.

ZMIANY/COMMIT: jeden commit na claude-wip/d4-biomy-klimat (SHA w polu commit), baza e0b9f0440 + dispatch d166b3be4.
- NOWE rust-port/engine/tests/p6_d4_biome_stats.rs (17 testów: 16 map i 1 test kompletności wektorów)
- NOWE rust-port/engine/tests/p6_d4_biome_stats_vectors/{gen_biome_stats.mjs, stats.rs, web-biome-stats.json}
- rust-port/engine/Cargo.toml i tests/suites/README.md: wyłącznie wynik tests/suites/generate.py (samodzielny target, bo dołączany canon.rs używa `crate::`)
- NOWE runs/.../pomiar-88-map.tsv (pełny pomiar: skróty, sumy i pasy, web i port) oraz ten raport
Bez zmian w src, gra/, playable*.rs i w istniejących asercjach. Brak #[ignore].

## 1. Wejście (kryterium 1)
genOpts pochodzą z prawdziwego kreatora pinu (ui/newGameFlow.ts uruchomiony w jsdom z pustymi preferencjami, wybór tylko rozmiaru i typu świata). Kilka wierszy main.ts, które składają genOpts, jest powtórzonych w generatorze; skrypt przerywa, jeśli nie znajdzie ich w main.ts pinu. Port dostaje dokładnie te zapisane genOpts.
- Udział lądu: kontynenty 30%, pangea 60%, wyspy 50%, ziemia 20% (gen-helpers.ts:3254-3262, zaokrąglenie do opcji kreatora newGameMapDefaults.ts:460-477; Ziemia 21% → 20%).
- Gęstości: wszystkie „medium” (newGameMapDefaults.ts:219-225).
- Typy cywilizacji / miasta-państwa: Malenki 5/4, Mały 6/6, Standardowy 7/6. To wynik działania kreatora, a nie wartości „default” z e-start-params.json (te dla epoki kamień to 3/4, 4/5 i 5/6). Źródło w pinie:
  - start kreatora: gra/data/ui-params.json:190-198 (typy „7”) i :153-161 (miasta-państwa „6”), rozmiar początkowy Standardowy (:118);
  - typy: syncCivTypesOptions (gra/src/ui/newGameFlow.ts:772-791) przycina 7 do maksimum rozmiaru dla epoki kamień (gra/data/e-start-params.json:16, 28, 40: 5, 6, 7), stąd 5, 6, 7;
  - miasta-państwa: syncMiastaPanstwaOptions (gra/src/ui/newGameFlow.ts:754-765) zostawia 6, gdy jest wśród opcji rozmiaru, a inaczej bierze wartość domyślną rozmiaru. Opcje to wartość z gra/data/e-start-params.json:13, 25, 37 (4, 5, 6) oraz o 1 mniej i o 1 więcej (gra/src/map/newGameMapDefaults.ts:665-675, 687). Malenki ma opcje 3, 4, 5, więc wychodzi 4; Mały 4, 5, 6 i Standardowy 5, 6, 7 zawierają 6, więc zostaje 6.
  (Punkt poprawiony w Obronie rundy 1, zarzut 1 Evaluatora.)
- Przekazanie do generatora: main.ts:44956-44964. Trudność normal, wioski włączone.
- Mapy: 4 typy × Malenki 76x52 i Mały 108x74 × 10 seedów (1019, 23057, 36973, 58211, 135791, 91807, 246803, 402137, 577721, 886363) = 80; Standardowy 168x120 × 4 typy × 2 seedy (246803, 577721) = 8.
- Żaden z tych seedów nie był seedem mapy w istniejących testach. Liczba 1019 występuje jako seed strumienia w p6_m07a (wzrost rzek, nie mapa).

## 2. Rozkład (kryteria 2 i 5)
Średnia po 22 mapach na typ, % lądu (ląd = bez morza i płytkiego morza). Kolumny web i port są równe, bo równe są wszystkie mapy. Tabela opisuje web i nie jest propozycją zmian.

| typ | strona | łąka | równina | pustynia | wzgórza | góry | polarny | las razem | las na łące | las na równinie | las na wzgórzach | ląd / mapa |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| kontynenty | web | 45,60 | 24,21 | 4,87 | 14,86 | 9,61 | 0,86 | 56,28 | 34,10 | 13,06 | 9,13 | 30,01 |
| kontynenty | port | 45,60 | 24,21 | 4,87 | 14,86 | 9,61 | 0,86 | 56,28 | 34,10 | 13,06 | 9,13 | 30,01 |
| pangea | web | 60,94 | 18,29 | 3,93 | 10,48 | 6,10 | 0,27 | 56,96 | 41,03 | 9,61 | 6,32 | 60,13 |
| pangea | port | 60,94 | 18,29 | 3,93 | 10,48 | 6,10 | 0,27 | 56,96 | 41,03 | 9,61 | 6,32 | 60,13 |
| wyspy | web | 47,41 | 20,36 | 3,65 | 15,06 | 10,72 | 2,80 | 54,34 | 33,30 | 11,56 | 9,49 | 50,20 |
| wyspy | port | 47,41 | 20,36 | 3,65 | 15,06 | 10,72 | 2,80 | 54,34 | 33,30 | 11,56 | 9,49 | 50,20 |
| ziemia | web | 42,47 | 26,30 | 6,22 | 15,48 | 9,52 | 0,00 | 48,21 | 27,91 | 12,33 | 7,97 | 15,39 |
| ziemia | port | 42,47 | 26,30 | 6,22 | 15,48 | 9,52 | 0,00 | 48,21 | 27,91 | 12,33 | 7,97 | 15,39 |

Sprawdzenie sensu (web, 88 map, pas liczony funkcją climateBandAt pinu, gen-helpers.ts:193):
- Polarny: 3474 heksy, wszystkie w pasach polar_north i polar_south, żaden poza nimi. Występuje na 8 z 22 map kontynentów, 13 z 22 pangei, 22 z 22 wysp i na żadnej mapie Ziemi.
- Pustynia: 9706 heksów, wszystkie w pasie „desert”, na każdej z 88 map. W 16 mapach wektorów są to wiersze r 23-28 (wysokość 52) i 34-39 (wysokość 74).
- Próg h < 0,5 (gen-helpers.ts:3365): w wierszach pustyni tych 16 map jest 1362 heksów pustyni i 1517 równiny, czyli 47% pustyni. To zgodne z progiem; późniejsze etapy zmieniają jeszcze wybrzeże i relief.
- Las tylko na łące, równinie i wzgórzach; generator wektorów przerywa przy lesie na innym terenie.

## 3. Test (kryterium 4)
Po 4 mapy na typ świata: Malenki 23057, 246803, 577721 oraz Mały 91807. Komunikat błędu podaje teren i pas, np. „pustynia, band 4 (r 21..26): port 38, web 46”. Czas 80,6 s w profilu CI (dev, opt-level 1) na maszynie z obciążeniem ok. 9 przy 4 rdzeniach; limit 180 s.
Wektory: powtórne uruchomienie zatwierdzonego gen_biome_stats.mjs bez listy map dało plik identyczny bajt w bajt.

## 4. Mutacje (kryterium 6)
Każda cofnięta przez kopię pliku, z kontrolą treści po cofnięciu.

| mutacja portu | wynik nowego testu |
|---|---|
| M1 próg pustyni w pasie klimatu 0,50 → 0,45 (landsea.rs, climate_base_from_hash) | CZERWONY, 16 z 17 |
| M2 granica pasa polarnego 0,05 → 0,08 (mapgen-core-params.json, polarny_proc) | CZERWONY, 14 z 17 |
| M3 docelowy udział lasu „medium” 0,58 → 0,55 (mapgen-relief-a.json) | CZERWONY, 16 z 17 |
| M4 próg SZUMU pustyni −0,05 (params.rs, desert_noise_threshold_from_tier) | ZIELONY, 17 z 17: nie zmienia mapy końcowej |

W M3 wybrano udział lasu, bo to on decyduje o liczbie heksów lasu w reapplyForestOverlay; dawny próg szumu lasu jest w pinie oznaczony jako nieużywany.

TESTY:
- p6_d4_biome_stats: 17/17
- suite_g04, filtr p6_d4_golden_maps:: i p6_d4_genopts_session:: : 17/17
- suite_guard: 7/7; tests/suites/generate.py --check: OK
- cargo fmt --all -- --check: rc 0; cargo clippy --locked --all-targets -- -D warnings: rc 0
- git diff --check: czysto
- Nie uruchamiano: pełny zestaw engine, p6_d4_golden_maps_108x74 i _168x120 (kryterium 7 ich nie wymaga, src bez zmian).

UWAGI:
1. Suwak „Udział pustynnych hexów” w kreatorze webu nie zmienił mapy w żadnej próbie. Uruchomiony pin dla desert low, medium i high dał te same pełne skróty na 4 mapach (Malenki, seed 23057, każdy typ świata). Przyczyna z kodu: applyClimateBandsToHexes (gen-helpers.ts:3380) nadpisuje teren nizinny według pasa klimatu, a próg szumu pustyni działa tylko wcześniej. Port zachowuje się tak samo (M4), więc to nie jest rozbieżność. Próba obejmuje 4 mapy, nie wszystkie rozmiary i seedy. Czy suwak ma działać, to decyzja właściciela o webie, poza tym tematem.
2. Test nie wykryje regresji samego progu szumu pustyni (M4), bo nie wpływa ona na mapę końcową.
3. Program porównujący 88 map z portem (runner poza repo) leży w /tmp/claude-0/s/130721666475/scratchpad/wf-biomy/runner/src/main.rs; używa canon.rs, golden.rs i stats.rs z repo. Logi web, portu i mutacji są w /tmp/claude-0/s/130721666475/scratchpad/wf-biomy/.
4. Zmierzono generator (generate); drogę kreator → sesja obejmuje istniejący p6_d4_genopts_session.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
