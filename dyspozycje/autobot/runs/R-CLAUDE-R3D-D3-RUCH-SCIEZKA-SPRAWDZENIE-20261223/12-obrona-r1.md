STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RUCH-SCIEZKA-SPRAWDZENIE-20261223
GOAL: Kontrakt ścieżki ruchu na granicy silnik -> most -> odbiorcy jest sprawdzony i pilnowany testem: zapis zgadza się z webem, a front dostaje dokładnie to, czego oczekuje jego dekoder.

## WYNIK
Oba zarzuty Evaluatora przyjęte i naprawione w pliku testu. Obie mutacje, które wcześniej przechodziły na zielono, teraz czerwienią test. Źródła silnika i mostu bez zmian; wady źródła w zapisie ścieżki nie znaleziono.

## ODPOWIEDZI
Numery linii: `rust-port/engine/tests/r3d_ruch_sciezka_kontrakt.rs` w commicie 174af5f0e.

1. PRZYJMUJĘ. Nowy test `json_po_niedokonczonym_marszu_i_marszu_na_wroga_ma_dokladny_zestaw_pol` (:500) porównuje pełny zestaw kluczy odpowiedzi i zdarzenia w trzech przypadkach:
   - marsz wieloturowy (:512): dochodzi `plannedMarches[]` z `unitId`, `destQ`, `destR`;
   - marsz na wroga (:528): dodatkowo `plannedMarches[].attackUnitId` i `marchAttackTargets`;
   - marsz zatrzymany bez ruchu (:545): dodatkowo `marchStopNotified` i `marchStopDetail`. Tego Evaluator nie wymieniał, ale to ta sama luka.
   Mutacja `dest_q` -> `celQ`: 14 zielonych, 1 czerwony, „nowe pola w JSON odpowiedzi: result.state.plannedMarches[].celQ".
2. PRZYJMUJĘ. Nowy test `marsz_na_wroga_zapisuje_wykonany_odcinek_i_zwieksza_seq` (:295) wysyła przez most `MoveUnit` z wrogiem na celu, z jawnym `attack_unit_id` i bez niego (cel wykryty z obcej jednostki, web main.ts:31243-31247). Sprawdza dwa kolejne odcinki: seq 1 i 2, unit_id, from, path oraz pozycję z odpowiedzi mostu. Pilnuje też, że plan naprawdę ma cel ataku.
   Mutacja pomijająca zapis przy ataku: 14 zielonych, 1 czerwony („zapis odcinka").

## ZMIANY/COMMIT
- Testy: `174af5f0e0e80c07108ce6f04239438fc462b675`. Raport w następnym commicie.
- Zmieniony tylko `rust-port/engine/tests/r3d_ruch_sciezka_kontrakt.rs`: 2 nowe testy i pomocniki `move_unit_attack`, `session_of`, `assert_response_keys`. Istniejący test JSON używa teraz wspólnej asercji, z tym samym sprawdzeniem co wcześniej.

## MUTACJE (uruchomione; źródło przywrócone z kopii, `git status` bez zmian w src)
| Mutacja playable.rs | Czerwony test |
|---|---|
| `destQ` -> `celQ` | JSON (:500) |
| brak zapisu, gdy plan ma cel ataku | marsz na wroga (:295) |
| `attackUnitId` -> `celAtaku` | JSON (:500) |
| `marchAttackTargets` -> `celeAtaku` | JSON (:500) |
| `marchStopNotified` -> `powody` | JSON (:500) |
| seq zawsze 1 przy ataku | marsz na wroga (:295) |

Mutacji z rundy Operatora nie powtarzano; asercje tamtych testów się nie zmieniły.

## TESTY
Przed: kontrakt 13/13, bridge_contract 34/34, p4_1h_move_q6 25/25 (wyniki Evaluatora).
Po, na źródle bez mutacji:
- r3d_ruch_sciezka_kontrakt 15/15 (9 testów tematu i 6 z `bridge.rs`), bridge_contract 34/34, p4_1h_move_q6 25/25.
- rustfmt --check: rc=0. git diff --check: rc=0.
- clippy nowego testu z `-D warnings -A clippy::incompatible_msrv`: czysto.
- Nie uruchamiano: `tests/bridge_contract.cjs` (czerwony niezależnie od tematu, zob. raport Operatora), testy src-tauri i frontendu (pliki bez zmian).
CARGO_TARGET_DIR usunięty.

## UWAGI
- W teście marszu na wroga wróg ma ruch 0. Z ruchem 1 drugi rozkaz po końcu tury był odrzucany („brak trasy do celu"). Prawdopodobna przyczyna: faza AI przesuwa wroga i blokuje korytarz szerokości jednego heksu; nie sprawdzałem tego osobno.
- Test nie obejmuje wejścia na heks wroga w zasięgu ruchu (granica bitwy). Na poziomie silnika pokrywa to p4_1h_move_q6.rs `cel_wroga_w_zasiegu_konczy_na_granicy_bitwy`, bez sprawdzenia zapisu ścieżki.
- Dwie różnice wobec weba z raportu Operatora (marsz nie jest kontynuowany na końcu tury; jednostka oblegająca może odejść zwykłym ruchem) pozostają kandydatami na osobne tematy.
- `11-evaluator-r1.md` leży w worktree bez commita; to nie plik Obrony, więc go nie dodałem.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: ponowna ocena Evaluatora, potem Final Control
DEPLOY/PUSH: NIE WYKONANO
