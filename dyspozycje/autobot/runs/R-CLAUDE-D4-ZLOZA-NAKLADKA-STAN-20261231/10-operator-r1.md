# Operator, runda 1/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-ZLOZA-NAKLADKA-STAN-20261231
GOAL: złoża z nakładki (glina, konie) są w stanie sesji, w sejwie i w danych mapy 3D tak jak w webie; stare sejwy nadal się wczytują.

## ZMIANY/COMMIT

Baza `0d804ae552`, gałąź `claude-wip/d4-zloza-stan`.

| SHA | treść |
|---|---|
| `9f96863b3b` | pole `PlayableHexFeatures.overlay_deposit` (w sejwie `overlayDeposit`), odczyt z nakładki generatora, przekazanie do mapy i ramki oraz do budowy ulepszeń; nowe testy i wektory |
| `56b60a2f26` | ramka kompaktowa: `frame.hexOverlays` (dekodery Rust i TS), limit bez zmian |
| `9bbfce5bed` | test limitu partii okna liczy złoża z nakładki osobno |
| `7c5da02be3` | `p6_d4_terrain8_state` porównuje nakładkę z generatorem |

Commit z tym raportem jest końcowym commitem gałęzi.

## 1. Web (pin 07d2fbd72)

- Zapis w generatorze: `map/gen-helpers.ts:12145` (glina) i `:12154` (konie) to reguły z nakładką; `applyDepositToHex` `:12329` pisze `hex.nakladka` zamiast `hex.zloze`, gdy heks nie ma lasu; `:12664` dokłada konie w nakładce.
- Stan i sejw: `map/mapSnapshot.ts:241` (zapis `nakladkaIdx`), `:312` (odczyt).
- Render 3D: `main.ts:3199` i `:3233` (`syncResourceOverlayAtHex`, `rebuildResourceOverlays`) rysują model z `hex.nakladka`.
- Budowa ulepszeń: `map/improvement-build.ts:767` (`hexHasClayDeposit`), `game/terrain-improvements.ts:399-415`.
- Założenie miasta: `game/city-hex-clear.ts:35-38, 63-77` (złoża w nakładce zostają, znika las).
- Web rozstrzyga, więc port robi to samo. Bez pytań ABC.

## Kryteria

| nr | wynik | dowód |
|---|---|---|
| 1 | PRAWDA | sekcja wyżej |
| 2 | PRAWDA | `p6_d4_overlay_deposits`: 15 map złotych (ziarna 17, 4711, 86420, 314159, 765432 razy 3 rozmiary), zbiór heksów stanu i ramki = wektory z uruchomionego kodu pinu. Generator wektorów sprawdza skrót `overlay` z istniejących wektorów złotych. Glina 69-946, konie 3-70 heksów na mapę. Przed zmianą w stanie było 0 |
| 3 | PRAWDA | testy round-trip, sejwu bez `overlayDeposit` i założenia pierwszego miasta |
| 4 | PRAWDA | ramka zawiera te złoża; liczby niżej |
| 5 | PRAWDA | mutacja (odczyt nakładki wyłączony): 7 z 8 nowych testów czerwonych i 3 testy w `r3d_podswietlenie_budowy`; mutacja cofnięta |
| 6 | PRAWDA | plony, ruch i AI bez zmian; era złóż bez zmian |

## Rozmiar ramki (bajty)

"Przed" to ten sam kod z wyłączonym odczytem nakładki (pierwszy wiersz zmierzony też na bazie przed zmianami: identycznie).

| przypadek | przed | po | limit |
|---|---|---|---|
| `render_session` 168x120, seed 13732 | 339 983 | 343 687 | 500 000 |
| fog off po zwiadzie | 427 673 | 431 357 | tylko wypisywany |
| syntetyczna szachownica 3 stany | 485 350 | 489 034 | 500 000 (zapas 10 966) |
| Wyspy, łatwy, start | 578 258 | 583 862 | tylko wypisywany (był ponad limitem już przed zmianą) |

Bez `hexOverlays` po zmianie było 362 948 i 508 326, czyli test limitu padał.

## TESTY

| bramka | wynik |
|---|---|
| silnik, całość | 6004 zielone, 8 pominiętych, po poprawce `terrain8` zostaje 1 czerwony (zastany, niżej); doc testy rc=0 |
| client i view-model | 456 zielonych, 0 czerwonych |
| `src-tauri` (domyślne) | 85 zielonych |
| `src-tauri --features gpu3d` | pełny przebieg 397 zielonych, 2 czerwone, 14 pominiętych; po poprawce limitu partii powtórzone tylko dwa dotknięte testy okna (zielone); drugi czerwony zastany |
| frontend-v2, wszystkie `*.test.mjs` | 889: 883 zielone, 6 pominiętych, 0 czerwonych; `typecheck` i `check` zielone |
| `generate.py --check`, `test_generate.py` | OK |
| `cargo fmt --check` (engine, client, view-model, src-tauri) | OK |
| `clippy --all-targets -D warnings` (te cztery i gpu3d) | OK |
| `git diff --check` | OK |
| KOD-EN (`check-new-code-en.mjs --mode error`) | 0 trafień (17 ostrzeżeń, nazwy enumów i starsze linie) |

Pełny przebieg silnika przekroczył limit 7200 s zadania w tle i został zatrzymany po 47 zestawach. Pozostałe 5 (`suite_g11`, `suite_g12`, `suite_guard`, `terrain_movement_fix`, `view_overlays_siege_wonder_save`) i doc testy uruchomione osobno. Liczba 6004 to suma obu części; po poprawce `terrain8` powtórzone 14 testów tego modułu, nie cały `suite_g04`.

## Uwagi dla Evaluatora

1. Zastany czerwony test silnika: `p6_badania_gracza::research_finished_in_a_turn_unlocks_a_building_and_an_improvement_for_the_next_commands`. Wybiera heks (123,62): pustynia z rzeką, bez złoża, więc farma jest odmawiana. Z wyłączonym odczytem nakładki pada identycznie. Pliku nie zmieniałem.
2. Zastany czerwony test okna: `gpu3d::runtime::tests::window_list_shares_every_batch_that_did_not_change` (zmiana mgły przebudowuje też `coast:landSand`). Z wyłączonym odczytem nakładki pada identycznie. Pliku testu w tym miejscu nie zmieniałem.
3. Porównanie "bez złóż" w punktach 1 i 2 to mutacja na tej gałęzi, nie osobny checkout bazy.
4. Zmiana asercji w `src-tauri/src/gpu3d/runtime.rs`: limit 400..=600 partii obejmuje teraz partie bez złóż z nakładki (593 z 610, zapas 7), a dla złóż test wymaga najwyżej jednej partii na heks. Powód: web rysuje te modele, więc doszło 17 partii na starcie. Do oceny, czy to nie jest osłabienie.
5. Zmiany w `src-tauri` i `frontend-v2`, z uzasadnieniem: `hexOverlays` i dekodery (limit rozmiaru ramki), `lib.rs` (test liczy też heksy z `hexOverlays`), `build_ghost.rs` (nowe pole w literale testowym), fikstury wygenerowane testem Rust.
6. Skutek uboczny zgodny z webem: glinianka i stadnina są podświetlane i budowalne na złożach z nakładki (komenda stadniny nadal odroczona), owce nie są już wskazywane na koniach. `r3d_podswietlenie_budowy` oczekuje teraz pełnego wyniku webu zamiast wyniku z luką.
7. Sejwy sprzed zmiany wczytują się, ale nie odzyskują złóż z nakładki (nie są odtwarzane z generatora). Kryterium 3 tego nie wymaga.
8. `RESPONSE_KEYS` bez zmian: pole leży w `map.features`, którego most nie wysyła.
9. Poza zakresem: lama Inków w nakładce (web `inca-llama-seed.ts`) nie jest w stanie sesji; panel heksu pokazuje surową wartość (`zloze_gliny`), tak jak dotąd `las`.
10. Nie uruchamiałem natywnej aplikacji Tauri (zakaz), więc nie ma wzrokowej weryfikacji modeli w oknie. Dowodem są testy danych ramki i testy `gpu3d` bez okna.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
