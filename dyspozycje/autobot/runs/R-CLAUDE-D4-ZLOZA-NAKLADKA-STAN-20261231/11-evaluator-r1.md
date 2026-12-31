# Evaluator, runda 1/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-ZLOZA-NAKLADKA-STAN-20261231
GOAL: złoża z nakładki (glina, konie) są w stanie sesji, w sejwie i w danych mapy 3D tak jak w webie; stare sejwy nadal się wczytują.

## ZMIANY/COMMIT

Oceniony commit `4ae555c9a043dd64db290f55bf3681714878a7e2` (gałąź `claude-wip/d4-zloza-stan`), baza `0d804ae552`. Kodu nie zmieniałem i nie commitowałem. Mutacje robiłem tylko we własnym worktree i cofałem. Worktree usunięty po ocenie.

Diff względem bazy (31 plików) mieści się w allowliście: `rust-port/engine/src/domain/**`, `rust-port/engine/tests/**` (w tym `tests/suites/**` zgodne z `generate.py --check`), `src-tauri/**` i katalog runu. `bridge.rs`, `gra/`, client, view-model i renderer bez zmian. Zmiany w `src-tauri` są potrzebne: ramka musi przenieść nowe dane i zmieścić się w limicie.

## Kryteria (własne pomiary)

| nr | wynik | dowód |
|---|---|---|
| 1 web | PRAWDA | Sprawdzone na pinie przez `git show`: zapis `gen-helpers.ts` (reguły glina/konie, `applyDepositToHex`), render `main.ts` (`syncResourceOverlayAtHex`, `rebuildResourceOverlays`), założenie miasta `city-hex-clear.ts` (złoża w nakładce zostają poza Górami, a na Górach miasta nie da się założyć, `cities.ts` `canFoundCity`). Poza generatorem `nakladka` zmieniają tylko: założenie miasta, wycinka lasu, posiew lamy Inków i haki testowe |
| 2 port = web | PRAWDA | Wektory wygenerowałem od nowa z kodu pinu (`git archive` + `gen_overlay_deposits.mjs`): plik bajt w bajt identyczny z commitowanym. `p6_d4_overlay_deposits` zielony: 15 map, zbiór heksów w stanie i w ramce równy webowi (glina 69-946, konie 3-70 na mapę) |
| 3 sejw | PRAWDA | testy round-trip, sejwu bez `overlayDeposit` i założenia pierwszego miasta zielone |
| 4 dane 3D i rozmiar | PRAWDA | `render_session` 168x120 seed 13732: 339 983 B bez nakładek (mutacja), 343 689 B z nimi, limit 500 000. Szachownica 3 stany 489 034 B. Fog off po zwiadzie 431 357 B. Lista rysowania: 610 partii, w tym 17 ze złóż z nakładki |
| 5 mutacja | PRAWDA | odczyt nakładki w `map_features_of_world` wyłączony: 7 z 8 nowych testów czerwonych (zielony tylko test wartości `las`, zgodnie z jego celem); mutacja cofnięta |
| 6 zakres | PRAWDA | `tile_yield_view` używa nakładki tylko w wierszu `las`; `build_map_of` czyta z mapy wybrzeże i rzekę; ruch i AI nie czytają nowego pola; era złóż bez zmian. Zmienia się tylko dostępność budowy (glinianka, stadnina, owce na koniach), zgodnie z webem |

## TESTY

| bramka | wynik |
|---|---|
| silnik, `cargo test --no-fail-fast`, całość w jednym przebiegu | 6008 zielonych, 1 czerwony (zastany), 8 pominiętych |
| client i view-model | 453 zielone, 0 czerwonych (Operator podał 456; różnica bez czerwonych) |
| `src-tauri --features gpu3d` | 398 zielonych, 1 czerwony (zastany), 14 pominiętych |
| frontend-v2, wszystkie `*.test.mjs` | 889: 883 zielone, 6 pominiętych, 0 czerwonych; `typecheck` i `check` OK |
| `generate.py --check` | OK |
| `cargo fmt --check` (engine, client, view-model, src-tauri) | OK |
| `clippy --all-targets -D warnings` (engine, client, view-model, src-tauri z gpu3d) | OK |
| `git diff --check` | OK |
| KOD-EN `--mode error` | 0 trafień, 17 ostrzeżeń |

Nie uruchamiałem: `test_generate.py`, testów i clippy `src-tauri` bez cechy `gpu3d`, mutacji w `r3d_podswietlenie_budowy` (liczbę 3 czerwonych testów znam tylko z raportu Operatora), natywnej aplikacji Tauri (zakaz; brak weryfikacji wzrokowej w oknie).

Oba czerwone testy są zastane, potwierdzone z wyłączonym odczytem nakładki:

- `p6_badania_gracza::research_finished_in_a_turn_unlocks_a_building_and_an_improvement_for_the_next_commands`: ten sam `ImprovementRejected`.
- `gpu3d::runtime::tests::window_list_shares_every_batch_that_did_not_change`: ta sama panika `coast:landSand` w `runtime.rs:2845`.

## Ocena zmian w istniejących testach

- `r3d_podswietlenie_budowy`: oczekuje teraz pełnego wyniku webu. Asercja mocniejsza.
- `p6_d4_terrain8_state`: nakładka porównywana z heksem generatora. Asercja mocniejsza.
- `src-tauri/src/lib.rs`: liczy `hexState` razem z `hexOverlays`. Asercja równoważna.
- `src-tauri/src/gpu3d/runtime.rs:2625` i test 168x120: dotychczasowy przedział 400..=600 obejmuje partie bez złóż z nakładki, a dla złóż obowiązuje najwyżej jedna partia na heks. Nie uznaję tego za osłabienie: nowe partie to modele, które web rysuje.

## Uwagi (nie wymagają Obrony)

1. `src-tauri/frontend-v2/src/ui/hexInfoPanel.ts:133` pokazuje surowe `zloze_gliny` / `zloze_konia`, teraz na wielu heksach. Panel tak samo pokazuje dotąd `las` i surowe `zloze`. Kandydat do tematu i18n D4-42.
2. Po odsłonięciu całej mapy `Standardowy` może mieć do około 1000 dodatkowych partii rysowania (do 993 złóż, jedna partia na heks). Na starcie jest ich 17; przypadku z wyłączoną mgłą nie mierzyłem. Warto zmierzyć w temacie wydajności.
3. Start `Wyspy`/łatwy przekraczał 500 000 B już przed zmianą; po zmianie 583 862 B. Test tylko wypisuje tę liczbę.
4. Sejwy portu sprzed zmiany wczytują się, ale nie odzyskują złóż z nakładki. Kryterium 3 tego nie wymaga.
5. Lama Inków w nakładce (`inca-llama-seed.ts`) nadal nie jest w stanie sesji. GOAL wymienia tylko glinę i konie.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Final Control (Obrona nie ma nic do naprawy)
DEPLOY/PUSH: NIE WYKONANO
