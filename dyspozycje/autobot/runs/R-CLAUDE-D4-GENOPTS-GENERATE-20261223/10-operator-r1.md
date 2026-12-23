STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-GENOPTS-GENERATE-20261223
GOAL: Sesja portu przekazuje do generatora dokładnie te same genOpts co doStartGame w webie, więc dla tych samych ustawień kreatora i seeda mapa wygenerowana dla sesji jest identyczna z mapą webu.

ZMIANY/COMMIT: 0937a5cae982e5243f014cd61017f4bf6de95951 (10 plików, wszystkie z allowlisty)
- Nowe sesje: `session_web_gen_options` i znacznik 2. Znaczniki 0 i 1 mają zamrożone dawne opcje.

| pole | web (kreator → doStartGame) | port przed | port po |
|---|---|---|---|
| worldDensity | zawsze obiekt | brak przy „Normalnie” | zawsze |
| mapSizeMenuLabel | etykieta | etykieta | etykieta |
| landFraction | procent/100; Ziemia 0,20 | brak, gdy równy domyślnemu (Ziemia 0,21) | jak web |
| difficulty | easy/normal/hard | brak | jak web |
| civTypesCount | liczba | brak | jak web |
| cityStatesCount | liczba; „off” = 0 | brak | wartość sesji; „off” → pozycja 10 |
| villageRewardsEnabled | true/false | brak | jak web |

TESTY
- p6_d4_genopts_session: 9 zielonych, 1 CZERWONY. Opcje zgodne w 14/14 zestawów, pełna mapa w 13/14. Różni się `density-high` (kontynenty, seed 1234): złoża, nakładka, teren, liczba rand (73980, web 74007).
- Czas testu: 66 s przy pierwszym przebiegu, 93-130 s na obciążonej maszynie.
- Mutacje (kopia robocza, pole usuwane zmienną środowiskową): L1 i każde z 4 pól L2 czerwienią test mapy. L3 (domyślny ląd pominięty) nie zmienia zbadanych map, także Ziemi; czerwieni asercje opcji. Usunięcie landFraction w całości czerwieni `land-50`.
- Sejwy: skróty 6 map × znaczniki 0 i 1 zmierzone na bazie i zgodne po zmianie; round-trip 0/1/2 zielony.
- 7 testów z kryterium 5 zielonych. Złote skróty bez zmian. Zmienione: wywołania pod nową sygnaturę oraz 2 asercje znacznika nowej sesji (1 → 2) w playable_mapgen_d1b.
- Regresja `--lib` i pozostałe testy silnika tworzące sesję: 48 zestawów, 0 porażek.
- fmt, clippy, `git diff --check`: czyste (clippy po poprawce 1 uwagi w nowym teście).
- Pełny zestaw testów silnika i testy klienta: NIE_ZMIERZONO.

BLOKADY
1. Kryteria 2 i 5 niespełnione. Przyczyna leży w `mapgen/generate.rs`, poza allowlistą: przebiegi reliefu po rozłożeniu złóż zerują `has_deposit`, ale nazwa złoża zostaje w `DepositMeta` (web: `delete hex.zloze`).
   - Łatka: `10-operator-r1-propozycja-generate.patch` (ten katalog). W kopii roboczej z łatką 14/14 map zgodnych.
   - Łatka bez rozróżnienia znacznika zmienia mapę starego sejwu: czerwieni `old_markers_regenerate...`. Trzeba więc włączyć ją tylko dla znacznika 2.
   - Potrzebne: rozszerzenie allowlisty o `mapgen/generate.rs`.

UWAGI
- Ląd 30 bez flagi `landFractionCustom` znaczy „suwak nietknięty” (reguła sprzed zmiany), czyli domyślny udział typu świata. Kreator webu wysyła wtedy tę samą wartość; surowe doStartGame z liczbą 30 dałoby 0,30.
- Kandydat: `unsupported_features` nadal zawiera `villageRewardsEnabled:NOT_IMPLEMENTED`, choć pole steruje już wioskami.

RUNDY: 1/5
NASTĘPNY KROK: decyzja kierownika o allowliście, potem Operator r2 (łatka tylko dla znacznika 2)
DEPLOY/PUSH: NIE WYKONANO
