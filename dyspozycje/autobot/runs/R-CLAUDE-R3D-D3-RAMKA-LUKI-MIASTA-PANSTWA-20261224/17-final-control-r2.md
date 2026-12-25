# FINAL CONTROL, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224
GOAL: wspólne scalenie trzech gałęzi D3 z wip 7ba1ad185; listy luk zgodne ze stanem po D6-21 i D6-29a; `render_session` w limicie 500 000 B; testy okna zgodne z ramką.
ZMIANY/COMMIT: oceniony stan e1613e66c878074d7b5cad8e9f953b777b3d1320 (claude-wip/d3-luki2). Final Control nie zmienił kodu i nie commitował; ten raport leży w worktree bez commita.
TESTY: wszystkie bramki z dispatchu i dopisków zielone, tabela niżej. Pomiary na świeżym worktree w stanie e1613e66c.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: integracja przez orkiestratora (uwagi U1 i U2)
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenia per zarzut
Zarzuty były zasadne i są naprawione w e1613e66c. „ODDAL” znaczy: nic więcej do naprawy.

| nr | orzeczenie | sprawdzenie |
|---|---|---|
| 1 | ODDAL (naprawione) | `render_payload.rs:52` WIRE_FORMAT = 4, koder :326, dekoder :351, `renderPayload.ts:15`. Koder tnie listę `chunk_by` po właścicielu, więc kolejność zostaje. payload_limit 13/13, maksimum 459 000 B. Koder sprzed poprawki (fbc9a2921): 518 220 B i 1 czerwony test. Plik testów limitu bez zmian. Odwrócona kolejność: w koderze 4 czerwone testy Rust, w dekoderze TS 2 czerwone. |
| 2 | ODDAL (naprawione) | Porównanie JSON: zmienione wyłącznie `isCityState` true na false i `isCapital` false na true, w 2 + 8 wpisach. `map_click.rs` bez zmian. Test porównuje te dane z ramką silnika. Web: `main.ts:8310` (isCityStateOwner), `:10442` (portraitForceCultureIcon), `:34999` (capitalCityIdForOwner). |
| 3 | ODDAL (naprawione) | `scene.rs:4455` i `:4522` żądają dokładnie `["worker:"]`. Web: `main.ts:15419` `let showWorkerOverlay = true;`, rysowanie `:15432-15448`. |
| 4 | ODDAL (naprawione) | Plakietki wybierane po `badge:`, a ikony robotników porównane co do heksu z polami ramki poza nieodkrytą mgłą, co najmniej jedna. Asercja jest mocniejsza niż przedtem. |
| 5 | ODDAL (naprawione) | `plate_pick.rs`, `badges()` zostawia tylko `badge:`; asercje bez zmian. |
| 6 | ODDAL (naprawione) | `city_panel.rs:11`: „kolejka produkcji (stan niesie, podłączenie: D3-31)”. |
| 7 | ODDAL (naprawione) | Linia 86 jest pusta. `node tools/bramki-przed-push.mjs`: kod 0, git-diff-check zielona. |

Kontrola zarzutów 2-5: po przywróceniu `scene.rs`, `plate_pick.rs` i obu plików JSON z fbc9a2921 czerwienieje dokładnie 5 nazwanych testów (284 zielone, 5 czerwonych), w liniach z zarzutów. Na e1613e66c: 289 zielonych, 0 czerwonych.

## Kryteria końca (K1)

| kryterium | pomiar | wynik |
|---|---|---|
| D1a. Scalone drzewo się kompiluje, brak znaczników konfliktu | `git grep` znaczników w rust-port, src-tauri, tools: 0. Wszystkie crate'y zbudowane, także gpu3d i renderer `--features gpu --no-run` | spełnione |
| D1b. Są wszystkie zmiany trzech gałęzi i wip | 05a3b8b66, 34e79a665, c2b939156, bf30f5384 są przodkami. Pliki zmienione po jednej stronie: 0 różnic wobec tej strony. 18 plików zmienionych po obu stronach: tabela niżej | spełnione |
| D2. Testy obu stron zielone, asercje nieosłabione | engine `cargo test`: 5790/0; view-model 162/0; client 329/0; renderer 847/0; src-tauri --lib 58/0; node 739/0 (1 pominięty). Diff testów po scaleniu przejrzany w całości | spełnione |
| D3. Straż list luk zielona, czerwona po cofnięciu punktu 4 | Na stanie: 6/6 testów straży. Przywrócone `clearing` i `pending_improvement` w `absent`: czerwony no_state_field_carries_a_fact_the_lists_call_missing, komunikat wskazuje PlayableGame.pending_improvements. Cały stary render_frame.rs: czerwony też every_entry_is_guarded | spełnione |
| D4. Limit 500 000 B | `cargo test --lib payload_limit -- --ignored`: 13/13; maksimum 459 000 B (Kontynenty 99 dense wizard late SYNTHETIC), zapas 41 000 B | spełnione |
| D5. Diff rundy poza konfliktami, lukami i ich testami pusty albo wymuszony | Różnica scalenia wobec automatycznego: tylko 9 plików konfliktowych. Po scaleniu reszta mieści się w dopiskach 1 i 2. Poza dosłowną listą są `src-tauri/src/lib.rs` (oczekiwany `format`) i `run-mapa-duza.mjs` (literały 3 na 4), oba wymuszone numerem układu | spełnione |
| P1a. Koder i dekoder dają te same workerFields | Test Rust (:910) i test TS na wspólnych wzorcach: właściciele 0, 3, -1, znowu 0, heks spoza mapy, lista pusta; zielone | spełnione |
| P1b. Nowy numer układu, stary odrzucany jawnie, komentarze aktualne | „unsupported format 3, expected 4” w Rust i TS; `session_map/mod.rs` i `main.ts` podają układ 4; wyszukanie pozostałości układu 3: brak | spełnione |
| P1c. 13 testów payload_limit bez zmiany limitu | Jak D4; `render_payload_limit_tests.rs` bez zmian | spełnione |
| P1d. Stopka commitów bez nazwy modelu | `git log`: fbc9a2921, fa68f0da8, aad04e812, 019637aee i e1613e66c mają „Claude <model>” | niespełnione (U1) |
| P2. Pełne `cargo test --features gpu3d` | 289 zielonych, 0 czerwonych, 21 pominiętych znacznikiem ignore | spełnione |
| P3. Zmienione oczekiwania zgodne z webem na pinie | Linie weba sprawdzone samodzielnie (zarzuty 2 i 3). Bez osłabiania asercji | spełnione co do treści |

Pliki zmienione po obu stronach (linie dodane przez każdą stronę, których nie ma w fbc9a2921):

| plik | wynik |
|---|---|
| engine/src/bridge.rs, engine/src/domain/mod.rs, src-tauri/src/lib.rs | brak ubytków |
| engine/src/domain/render_frame.rs | po 2 linie z każdej strony, zastąpione wspólnym `build_render_frame_with` i wywołaniem `overlays_view(.., &city_states, .., turn_keys)` |
| engine/tests/bridge_contract.rs | tylko liczniki: 29 i 34 na 35, indeks GetPreBattle 28 na 34 |
| tests/suites/README.md, g01-g12 | `generate.py --check`: zgodne z generatorem, suite_guard 7/7 |

Zadania 5 i 6: cytaty `playable.rs:733-748`, `:747`, `:1366` trafiają w opisane pola. Enum mostu ma komendy D6-21, D6-29a i GetPreBattle; bridge_contract 67/67; `guarded_commands` obejmuje 8 komend powłoki.

Pozostałe bramki, wszystkie z kodem 0: clippy `--all-targets -D warnings` i fmt w engine, view-model, client, src-tauri (także clippy gpu3d); `cargo +1.88.0 check --locked` w engine i view-model; `npm ci`, `tsc --noEmit`, `npm run check`, harness:mapa-duza (format 4, 82 682 B).

### Kryteria niezmierzone
- Obecność w raportach etapów wymaganych tabel, największego rozmiaru i odnośników do weba (D1, D4, P1, P3): polecenie zakazuje czytania katalogu raportów. Treść zmierzono samodzielnie.

## Zakres i baza
- merge-base z wip 7ba1ad185 = 7ba1ad185; baza rundy 65b809cca jest przodkiem.
- `gra/` bez zmian wobec wip. WERSJE.md i playbook.json bez zmian wobec bazy rundy.

## Uwagi dla integracji
- U1. Pięć commitów rundy ma w stopce nazwę modelu wbrew dopiskowi 1. Kod jest poprawny, więc nie wymaga to rundy Obrony. Orkiestrator może poprawić same opisy przed publikacją; drzewo się nie zmieni.
- U2. Wip przesunął się na a9e147965. `git merge-tree` daje jeden konflikt: `rust-port/engine/tests/suites/README.md`, plik z generatora (`python3 tests/suites/generate.py`). Połączenia z nowszym wip nie testowano; po scaleniu trzeba powtórzyć bramki.

WERDYKT: PASS-WITH-NOTES, defenseNeeded=false.
