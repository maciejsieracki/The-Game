STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-SEJW-STAN-3D-20261223
GOAL: wiadomo i pilnuje tego test, że po zapisie i wczytaniu gry okno 3D dostaje z silnika dokładnie to samo, co przed zapisem, a każdy wyjątek jest nazwany i porównany z webem.

## Wynik

Wszystkie trzy zarzuty Evaluatora są trafne i poprawione. Źródła gry pozostały bez zmian. Uwaga przy PASS wynika z braków portu, które ten temat tylko opisuje: K1 (ostatni bit ułamków) i nowy K6 (zapis w trakcie bitwy).

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — wiersz `battle` w `10-operator-r1.md:54` ma teraz linie weba dla zapisu i wczytania, a różnica jest nazwana jako kandydat K6 (`10-operator-r1.md:122`) z odwołaniem do DL-SLB-1.
   - Zapis w webie: `buildSaveGameSnapshot` main.ts:37171, Ctrl+S 44013-44017 i `doQuickSave` 37512 nie sprawdzają `isBattleSceneOpen()`. W zapisie nie ma trwającej bitwy: z bitwą związane są tylko `battleModeSettingVersion` i `battlePowerPtsByOwner`.
   - Wczytanie w webie: Ctrl+L 44020-44024 też bez blokady, `restoreGameFromSave` 46225 bitwy nie odtwarza.
   - Port: odmowa w playable.rs:2637.
   - Powód wpisu `battle` w teście też wymienia tę różnicę.
2. PRZYJMUJĘ — nowa funkcja `nieaktualne_wpisy` (`r3d_sejw_stan_3d.rs:418`) i asercja w `sprawdz_ze_jest_co_zgubic` (linia 938). Każda pozycja `LISCIE_BEZ_POKRYCIA` musi istnieć wśród liści ramek scenariusza głównego i mieć wszędzie wartość domyślną. Mutacje niżej to potwierdzają, w tym ta sama próba z `dimmed`, która u Evaluatora była zielona.
3. PRZYJMUJĘ — wiersz `viewer` w `10-operator-r1.md:42` mówi teraz, że wraca fotel, a `fogActive` ma po wczytaniu zawsze wartość startową, bo zapis nie niesie `fog_on` i `reveal_all_land` (playable.rs:1457, render_frame.rs:952 i 1019). To przełączniki deweloperskie bez komendy mostu; web też nie zapisuje `fogOn` (main.ts:12801, 13579).

## ZMIANY/COMMIT

- `rust-port/engine/tests/r3d_sejw_stan_3d.rs`: kontrola nieaktualnych wpisów, opis listy, powód wpisu `battle`.
- `10-operator-r1.md`: wiersze `viewer` i `battle`, kandydat K6, zdanie o kontroli listy.
- Ten raport.
- Baza: 39cf35707c62220b9dd98b49042a7d4a9ce406d2. SHA nowego commita jest w odpowiedzi etapu.

## TESTY

| Bramka | PRZED (raport Evaluatora) | PO |
|---|---|---|
| r3d_sejw_stan_3d | 13/13 | 13/13 |
| p4_364_fog_save | 6/6 | 6/6 |
| p4_save_load_bridge | 36/36 | 36/36 |
| view_overlays_siege_wonder_save | 6/6 | 6/6 |
| bridge_contract | 34/34 | 34/34 |

`cargo clippy --test r3d_sejw_stan_3d -- -D warnings`, rustfmt nowego pliku i `git diff --check`: czysto.

| Mutacja | Wynik |
|---|---|
| `render_frame.rs`: `dimmed: false` zmienione na `dimmed: veteran_stars == 0` | czerwony: „units[].dimmed: ma juz wartosc, a lista mowi: stale false” |
| dopisany do listy wpis nieistniejącego liścia `units[].niemaTakiego` | czerwony: „nie ma takiego liscia w ramkach” |

Obie mutacje cofnięte z kopii plików; `render_frame.rs` porównany z kopią i identyczny.

## BLOKADY: brak

## Uwagi

- Wnioski o webie w K6 pochodzą z odczytu kodu; gry webowej nie uruchamiano.
- Nowa kontrola patrzy tylko na ramki scenariusza głównego. `reveal.riverRevealKeys` ma wartość w osobnym teście, więc jego wpis na liście pozostaje prawdziwy.
- Równoległy temat, który wypełni pole z listy, po scaleniu zobaczy czerwony test z nazwą wpisu do usunięcia. To zamierzone.
- `git merge-tree` ze świeżym wip nie był uruchomiony; jest wymagany przed Final Control.
- `11-evaluator-r1.md` leży w worktree poza commitem; nie dodałem go, bo to raport innej roli.
- Katalog `.target` usunięty. Natywnej aplikacji nie uruchamiano.

RUNDY: 1/5
NASTĘPNY KROK: Final Control (wcześniej `git merge-tree` ze świeżym wip)
DEPLOY/PUSH: NIE WYKONANO
