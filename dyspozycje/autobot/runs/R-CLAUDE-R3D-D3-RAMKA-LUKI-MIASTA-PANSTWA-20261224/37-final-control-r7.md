# FINAL CONTROL r7 — R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224
GOAL: Wartości ramki znane stanowi pochodzą ze stanu i zgadzają się z webem, listy luk są prawdziwe, a test wykrywa ich zestarzenie. Runda 7: jedno SHA po scaleniu wip b1a4d8942 i listy armii c12e0e8bfe.
ZMIANY/COMMIT: oceniany stan d320e814b650922a5b3cc9b783ce924b06da8a34 (claude-wip/d3-luki2). Kodu nie zmieniałem i nic nie commitowałem. Dodany tylko ten raport (niezacommitowany).
RUNDY: 7/10
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty
Brak zarzutów i brak odpowiedzi, więc nie ma orzeczeń per numer.

## Sposób pomiaru
- Świeży worktree `kontrola/fc--MIASTA-PANSTWA-20261224-r7` na d320e814b6. Drugi worktree na b1a4d8942 do pomiaru czasu. Oba usunięte, katalog cargo też.
- Katalogu raportów nie czytałem. Czytałem tylko pliki dispatchu i dopisków (00, 20, 21, 30, 40, 50, 60).
- Merge-base HEAD z b1a4d8942: b1a4d89422a5d4b5cde1df2d2b2e0fc0d2517810 (czyli sam b1a4d8942). c12e0e8bfe, a466fc4ba6 i 589cd8b0be są przodkami.
- Zakres wobec allowlisty r7:
  - `git diff 325585b2f1 d320e814b6 -- . ':!dyspozycje'` to pięć plików testów i strażników oraz `render_payload.rs` i `render_payload_limit_tests.rs`. Wszystkie są wymuszone (pomiar niżej).
  - Poza tym doszedł tylko raport w runs/ tego ID.
  - `git diff b1a4d8942 d320e814b6 -- gra WERSJE.md playbook.json` jest pusty.
- Pliki zmienione po obu stronach (`comm -12` list `git diff --name-only <mb> <strona>`):
  - 73bae98f7a: bridge.rs, domain/mod.rs, bridge_contract.rs, suites/g10.rs, bridgeTypes.ts, bridgeTypes.typetest.ts.
  - 325585b2f1: bridge.rs, domain/mod.rs, bridge_contract.rs, suites/g11.rs, view-model/src/lib.rs, bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts.
  - `git show --remerge-diff`: zachowane obie strony. Z dodanych linii którejkolwiek strony zniknęły tylko stare liczniki (liczba komend, indeksy) i stary układ listy importów.

## Kryteria r7 (60-dispatch-r7)
| Kryterium | Pomiar | Wynik |
|---|---|---|
| K1 brak znaczników konfliktu | `git grep -nE '^(<{7}\|>{7})( \|$)\|^={7}$' d320e814b6 -- rust-port src-tauri tools tests .github`: pusto | spełnione |
| K2 engine cargo test (całość) | `cargo test --locked --no-fail-fast`: exit 0, 6089 zaliczonych, 0 błędów, 9 pominiętych | spełnione |
| K2 suite_slow i p6_d4_relief_seeds | exit 0, 251/0 | spełnione |
| K2 view-model, client, renderer | exit 0: 176/0, 336/0, 871/0 (2 pominięte); renderer `--features gpu --no-run` exit 0 | spełnione |
| K2 src-tauri `--lib` i `--features gpu3d`, szeregowo | exit 0: 442/0 i 442/0 (po 29 pominiętych) | spełnione |
| K2 payload_limit `--ignored` | exit 0, 13/13 | spełnione |
| K2 fmt 1.100.1 | engine, view-model, client, renderer, i18n, src-tauri: exit 0 | spełnione |
| K2 clippy -D warnings 1.100.1 | engine (także cele wolne), view-model, client, renderer (także gpu), src-tauri (także gpu3d): exit 0 | spełnione |
| K2 cargo +1.88.0 check --locked --all-targets | engine, view-model, client, src-tauri: exit 0 | spełnione |
| K2 node tests/bridge_contract.cjs | przebieg 2 z prywatnym TMPDIR: EXIT=0. Przebieg 1 przerwany (exit 143, w `/tmp` zniknął plik obiektowy podczas kompilacji); nie liczę go jako wyniku | spełnione |
| K2 front tsc, npm run check | po `npm ci`: exit 0, exit 0 | spełnione |
| K2 node --test (src, tools frontu i tools/) | 1839 testów: 1831 zaliczonych, **1 czerwony**, 7 pominiętych | **niespełnione dziś, przyczyna spoza tematu** (uwaga 1) |
| K2 node tools/bramki-przed-push.mjs | exit 0, „Czerwone: -”, „Nie sprawdzono: -”, i18n-kod-en zielona; długie bramki uruchomiłem osobno (wyżej) | spełnione |
| K2 git diff --check | `b1a4d8942 HEAD -- . ':!dyspozycje'` i `589cd8b0be HEAD`: exit 0 | spełnione |
| K3 tylko konflikty i poprawki wymuszone | Każdy plik poprawki cofnięty do 325585b2f1: main.saveKeys 6 testów czerwonych, locale-format 1, bramki-przed-push.test 1, ignorowane-testy-lista.json 3, ignorowane-testy.test 2, render_payload.rs 4 błędy clippy `chunks_exact`. Rozwinięcie makra w limit_tests daje te same 13 testów z tymi samymi argumentami | spełnione |

## Kryteria z wcześniejszych dispatchów i dopisków, zmierzone na d320e814b6
| Kryterium | Pomiar | Wynik |
|---|---|---|
| 00 K2 pozycje „stan niesie” podłączone, z wartościami weba | `cargo test --test suite_g11 ramka_luki`: 11/11; kolejka produkcji nazwana jako luka D3-31 (`production_queue_is_still_the_named_gap`) | spełnione |
| 00 K3 (a) siła armii miasta-państwa bez bonusu trudności | test i mutacja (usunięty warunek miasta-państwa): `city_state_army_strength_has_no_difficulty_bonus` czerwony; web main.ts:9523-9527 | spełnione |
| 00 K3 (b) podświetlenie zakładania, 3 heksy | mutacja `start_city_state: None` w wejściu podświetlenia: `founding_highlight_keeps_the_web_distance_and_city_limit` czerwony; web cities.ts (pin) | spełnione |
| 00 K3 (c) zdobyte miasto a limit | mutacja `founded_by_owner: None`: ten sam test czerwony; web main.ts:17721 | spełnione |
| 00 K4 straż zestarzenia po polach stanu | dodane (tylko w tekście źródła) pole `embarked`: 2 testy straży czerwone | spełnione |
| 00 K5 mutacje | jak wyżej, plus mutacja plakietki miasta-państwa (`city_plate_name_has_the_web_city_state_suffix` czerwony); przed i po 11/11, drzewo czyste | spełnione |
| 00 K6 DTO i render_payload bez zmian | zastąpione dopiskiem 21 (pakowanie workerFields) | zastąpione |
| 00 K7 czas ramki 168x120 nie rośnie o więcej niż 5 % | `pomiar_czasu_ramki_168x120`, release, 3 przebiegi na przemian, b1a4d8942 → d320: start 19,6→3,5 ms; z trybem ok. 21,8→5,3 ms; późna gra 52,7→11,1 ms; z trybem ok. 59,7→17,7 ms | spełnione |
| 20 K1 zawiera zmiany scalonych gałęzi i D6-21 | `git merge-base --is-ancestor` dla 05a3b8b66, 34e79a665, c2b939156, 7ba1ad185: TAK; kompilacja i testy obu stron zielone | spełnione (część o tabeli w raporcie: niemierzona) |
| 20 K2 testy obu stron bez osłabiania | bramki wyżej; zmiana asercji w r7 (locale-format, liczniki) odpowiada faktycznemu stanowi | spełnione dla r7 |
| 20 K3 straż zielona i czerwona po cofnięciu poprawki | baza 11/11; przywrócony nieaktualny powód (`prod` w `absent`): `no_state_field_carries_a_fact...` czerwony | spełnione |
| 20 K4, 40 K3, 50 K3 limit 500 000 B | największy `total` = 459 008 B, zapas 40 992 B | spełnione |
| 21 koder/dekoder workerFields, 13 testów, limit bez zmian, numer układu | `worker_fields_are_owner_runs_and_keep_their_order` i testy frontu zielone; 13/13; `TOTAL_LIMIT = 500_000`; układ 4 opisany w session_map/mod.rs i renderPayload.ts | spełnione |
| 21 dopisek 2, pełne gpu3d | 442/0 | spełnione |
| 30 K1 renderer | cargo test i `--features gpu --no-run` zielone | spełnione |
| 30 K2 bramki kod 0, i18n-kod-en | exit 0, bramka zielona | spełnione |
| 30 K3 gpu3d, lib, payload | jak wyżej | spełnione |
| 30 K4 pełne testy i node --test | cargo zielone; node 1 czerwony (uwaga 1) | niespełnione dziś, przyczyna spoza tematu |
| 30 K5 bridge_contract.cjs | EXIT=0 | spełnione |
| 40 K1/K2/K4, 50 K1/K2/K4 | przodkostwo 3f90114a7, d8478166f, 9600c4140, a2b1ee7a6, 120e9dd67f: TAK; brak znaczników; bramki jak wyżej | spełnione na stanie końcowym (node: uwaga 1) |

## Kryteria niemierzone
- 00 K1 (tabela w raporcie Operatora), 20 K1/K5, 40 K1, 50 K1/K5 w części o tabelach i twierdzeniach w raporcie, 60 K1 (lista plików w raporcie) i K3 („każdą wymień”), dopisek 3 (odnośniki do weba w raporcie). Powód: zakaz czytania katalogu raportów. Listę plików i wymuszenie poprawek zmierzyłem sam (wyżej).
- 20 K5 i 30 K6 (zawartość diffu rundy 2 i 3): to własność diffu zamkniętej rundy, nie stanu końcowego.
- 50 zadanie 5 (benchmark D3-19): nie uruchamiałem; to zadanie, nie kryterium końca.

## Uwagi (nie wymagają poprawki w tym temacie przed integracją)
1. **Czerwony test zależny od daty**, `src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72`.
   - Wzorzec `\d{2}\.\d{2}\.\d{4}` wymaga dwucyfrowego dnia, a `pl-PL` daje `1.01.2027`.
   - Z datą podstawioną na 2026-12-31 plik przechodzi 4/4.
   - Test i `perfReport.ts` są takie same jak w b1a4d8942 (praca D5), więc temat tego nie wprowadził.
   - CI frontu będzie czerwone w dniach 1-9 każdego miesiąca, także na wip. Poprawka dla D5 lub orkiestratora: `\d{1,2}\.\d{2}\.\d{4}`.
2. **Tip wip ruszył** (6ed99fdee8). `git merge-tree --write-tree` daje konflikty, m.in. w bridge.rs, render_frame.rs, bridge_contract.rs, bridgeTypes*.ts, commands.ts, renderPayload.ts i testach, wzorcu render-session-compact.json, city-panel-march.json, lib.rs i render_payload.rs. Dispatch r7 mówi, że to nie jest zarzut. Integracja będzie jednak wymagała kolejnej rundy scalającej.

## TESTY
Jak w tabelach. Logi: `/tmp/claude-0/s/895838939024/scratchpad/kontrola/fcmp7-logs/`.

BLOKADY: brak.
NASTĘPNY KROK: integracja przez orkiestratora (z rundą scalającą wobec nowego tipu wip); osobno poprawka testu daty.
DEPLOY/PUSH: NIE WYKONANO
