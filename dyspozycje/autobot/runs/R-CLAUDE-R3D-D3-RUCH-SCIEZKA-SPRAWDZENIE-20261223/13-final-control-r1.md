# Final Control, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RUCH-SCIEZKA-SPRAWDZENIE-20261223
GOAL: Kontrakt ścieżki ruchu na granicy silnik -> most -> odbiorcy jest sprawdzony i pilnowany testem: zapis zgadza się z webem, a front dostaje dokładnie to, czego oczekuje jego dekoder.
ZMIANY/COMMIT: sprawdzony stan d196493f3374c6f38da52e35b9b0f4d967619c74; Final Control nie zmienia kodu i nie commituje. Merge-base z bazą = 87c7d6f1773b0187c28f908dd5d8e0696e69a4f4. Zakres: nowy `rust-port/engine/tests/r3d_ruch_sciezka_kontrakt.rs` (642 linie) i 3 pliki w katalogu runu; zgodny z allowlistą. `engine/src`, `src-tauri`, `tests`, `gra` bez zmian.

## Zarzuty

1. ODDAL (wada była realna, jest naprawiona na sprawdzanym stanie). Test `json_po_niedokonczonym_marszu_i_marszu_na_wroga_ma_dokladny_zestaw_pol` (:500) porównuje pełny zestaw kluczy po marszu wieloturowym, marszu na wroga (`attackUnitId`, `marchAttackTargets`) i marszu zatrzymanym bez ruchu. Własna mutacja `dest_q` -> `celQ`: 14 passed, 1 failed, „marsz wieloturowy: nowe pola w JSON odpowiedzi, left: [result.state.plannedMarches[].celQ]".
2. ODDAL (wada była realna, jest naprawiona na sprawdzanym stanie). Test `marsz_na_wroga_zapisuje_wykonany_odcinek_i_zwieksza_seq` (:295) wysyła przez most MoveUnit z wrogiem na celu, z jawnym `attack_unit_id` i bez niego; sprawdza seq 1 i 2, unit_id, from, path i pozycję końcową z odpowiedzi. Własna mutacja pomijająca zapis przy planie z `attack_unit_id`: 14 passed, 1 failed (ten test). Węższa mutacja, pomijająca zapis tylko przy `attack_pending`, też daje 14/1 w tym samym teście.

## Kryteria końca

Polecenie testów: `cargo test -p civ-engine --test r3d_ruch_sciezka_kontrakt --test bridge_contract --test p4_1h_move_q6` w `rust-port/engine`. Dispatch nie ma dopisków z dodatkowymi kryteriami.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Test przez most: from, path bez startu, ostatni heks = pozycja, seq rośnie | Testy :254, :275, :295 idą przez `EngineBridge::handle` z `MoveUnit`; pozycja brana z odpowiedzi. Plik kontraktu: 15 passed, 0 failed | spełnione |
| 2. Ruch odrzucony, inne komendy, koniec tury zgodne z kontraktem i webem | Testy :331, :347, :392, :432 zielone. Web (`git show 07d2fbd72:gra/src/main.ts`): brak ruchu wraca przed `startAnimatedMove` (:31490-31493, :31512-31515); koniec tury idzie przez `applyMarchSegmentInstant` (:31684-31703), bez animacji; reset zeruje `anim` (:9696-9698). Różnice wobec webu: niżej | spełnione |
| 3. JSON po MoveUnit ma dokładny zestaw pól; nowe pole czerwieni | Testy :475 i :500 zielone. Mutacja „pole `marchAttackTargets` zawsze w JSON": 13 passed, 2 failed, „nowe pola w JSON odpowiedzi"; mutacja `celQ`: 14/1 | spełnione |
| 4. Czy front używa ścieżki ruchu, z dowodem | `grep` po `src-tauri/frontend-v2/src` na `last_player_move`, `lastPlayerMove`, `PlayerMoveRecord`, `movePath`: 0 trafień. Dowód niżej; dekodera na zapas nie dodano (diff bez zmian w `src-tauri`) | spełnione |
| 5. Mutacje źródła czerwienią testy, cofnięte z kopii | 10 własnych mutacji `playable.rs`, 10 z 10 czerwonych (tabela niżej); po cofnięciu z kopii `git status` czysty | spełnione |
| 6. Istniejące pokrycie wskazane, nie powielone | Nagłówek pliku testu :11-13 wskazuje `p4_1h_move_q6.rs`, `bridge_contract.rs`, `move_anim.rs`. Tamte testy zapisu (`p4_1h_move_q6.rs:626`, `:645`) działają na `PlayableGame`, nowe przez most | spełnione |

Nie zmierzono: czy raporty Operatora i Obrony zawierają zapisy wymagane w kryteriach 2, 4 i 6, bo Final Control ma zakaz czytania katalogu raportów. Same fakty zmierzono niezależnie i zapisano tutaj.

Kryterium 4, dowód:
- Front JS/TS nie używa ścieżki ruchu: brak trafień jak wyżej, a zapisu nie ma w JSON mostu (test :475).
- Używa jej natywne okno 3D w Rust, bez JSON i bez dekodera: `src-tauri/src/gpu3d/scene.rs:543-550` -> `runtime.rs:356` -> `move_anim.rs` `detect`, który odczytuje `seq`, `unit_id`, `from` i `path`.

Kryterium 2, różnice wobec webu:
- `seq` jest dodatkiem portu; web nie numeruje ruchów. Po wczytaniu i w nowej grze numeracja zaczyna się od 1.
- Zapis zostaje po ruchu do następnego MoveUnit albo nowej sesji, a w webie `anim` jest stanem trwającej animacji. Okno odróżnia nowy ruch po `seq`.

## Mutacje (własne, `cargo test -p civ-engine --test r3d_ruch_sciezka_kontrakt`)

| Mutacja | Wynik |
|---|---|
| path z heksem startu | 11 passed, 4 failed |
| seq bez wzrostu | 12 passed, 3 failed |
| zapis przy ruchu odrzuconym | 14 passed, 1 failed |
| brak zapisu przy planie z `attack_unit_id` | 14 passed, 1 failed |
| `dest_q` -> `celQ` w JSON | 14 passed, 1 failed |
| pole `marchAttackTargets` zawsze w JSON | 13 passed, 2 failed |
| path = tylko cel | co najmniej 3 testy czerwone |
| from = heks końcowy | co najmniej 3 testy czerwone |
| koniec tury kasuje zapis | co najmniej 4 testy czerwone |
| brak zapisu przy `attack_pending` | 14 passed, 1 failed |

Przy trzech wierszach „co najmniej" policzono nazwy czerwonych testów; linii podsumowania nie odczytano.

TESTY:
- `r3d_ruch_sciezka_kontrakt` 15/15 (9 testów tematu i 6 testów wewnętrznych `bridge.rs` włączonych przez `#[path]`), `bridge_contract` 34/34, `p4_1h_move_q6` 25/25.
- `rustfmt --check --edition 2021` nowego pliku: kod 0. `git diff --check` baza..HEAD: kod 0.
- `node --test tests/bridge_contract.cjs`: 1 failed. Asercja oczekuje `generate_handler![engine_command]`, a `src-tauri/src/lib.rs:421` ma listę wielu komend. Temat nie zmienił ani tego testu, ani `src-tauri`, więc błąd istniał w bazie i nie jest wadą tematu.
- Clippy nie uruchomiono: nie ma go wśród wymaganych komend.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
