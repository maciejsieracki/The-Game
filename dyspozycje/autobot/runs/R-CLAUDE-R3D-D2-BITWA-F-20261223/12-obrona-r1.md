STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-F-20261223
GOAL: Gdy silnik rozpocznie szturm miasta, okno 3D samo otwiera bitwę, odtwarza ją do końca z akcji i klatek silnika tak jak web i zamyka się po jej zakończeniu, a klawisze bitwy działają jak w web.
ZMIANY/COMMIT: 3849e536cd52100d55d610bc42817959e7dbbbc0 (`src-tauri/src/gpu3d/siege_lead.rs`, `src-tauri/src/gpu3d/siege_tests.rs`), na 5c42b5415; po nim commit z tym raportem

## Odpowiedź na zarzut
1. PRZYJMUJĘ. Nowa lub wczytana gra w trakcie bitwy zamyka teraz starą bitwę bez wpisu w dzienniku, bez Abort/Finish i bez odświeżenia mapy ze starą generacją.

Poprawka w `siege_lead.rs`:
- `Led::replaced` (:147) porównuje sesję silnika z sesją bitwy.
- `give_up` (:340-354): w nowszej sesji nie zgłasza błędu i nie wysyła Abort ani Finish.
- `close` (:366): w nowszej sesji nie wysyła SessionChanged starej generacji, tylko prosi o przerysowanie. Obejmuje to też bitwę zakończoną przez UI tuż przed nową grą.

Nowe testy w `siege_tests.rs`:
- `a_frame_before_the_session_change_closes_the_old_battle_quietly` (:594): klatka okna między CreateSession a SessionChanged, w trzech sytuacjach: krok walki, zapis wyniku, nieodebrana odpowiedź Abort. Sprawdza brak wpisów, brak Reload przed SessionChanged i niezmieniony stan nowej gry.
- `an_unread_start_of_the_old_session_does_not_stay` (:645): okno odbiera start szturmu dopiero po SessionChanged nowej gry.

## TESTY
| Bramka | Wynik |
|---|---|
| cargo test --features gpu3d --lib | 181 zielonych, 3 pominięte (przed: 179 i 3) |
| cargo test --lib bez cechy | 24 zielone |
| clippy --all-targets, z cechą gpu3d i bez niej, -D warnings | czyste |
| cargo fmt --check, git diff --check, tsc --noEmit | czyste |
| node --test, lista z dispatchu | 325 zielonych |

Cofnięcie poprawki:

| Co cofnięto | Czerwone nowe testy |
|---|---|
| cała poprawka | 2 („stale or foreign sessionGeneration”) |
| tylko osłona w `close` | 2 (ten sam błąd) |
| tylko brak wpisu | 2 („no battle in progress (back to the map)”) |
| tylko przerysowanie | 1 |

Osobnej mutacji na samo pominięcie Abort/Finish nie robiłem: w nowej grze bez bitwy silnik i tak odrzuca te komendy.

## UWAGI
- Komenda, na którą trafia przerwa (krok albo Finish), nadal raz dochodzi do nowej sesji i silnik ją odrzuca; stan nowej gry zostaje bez zmian (test). Sprawdzanie sesji przed każdym krokiem wymagałoby drugiej kopii stanu gry w każdej klatce, bo silnik nie ma tańszego odczytu generacji. Dlatego sprawdzenie jest tylko przy końcu bitwy.
- Gdy start szturmu zostanie odebrany dopiero po SessionChanged, stara bitwa jest widoczna przez jedną klatkę.
- Zostaje wąska przerwa wspólna dla każdego odświeżenia mapy, nie tylko po bitwie: nowa gra między wysłaniem SessionChanged a samym przeładowaniem. Tego nie zmieniałem.
- Pozostałe uwagi Operatora i Evaluatora bez zmian. Prawdziwego okna nie uruchamiano: NIE_ZMIERZONO.
- `11-evaluator-r1.md` leży w worktree poza commitem.
- Logi: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-F-20261223/ (pliki `r1-*`). Katalog `.target` usunięty.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
