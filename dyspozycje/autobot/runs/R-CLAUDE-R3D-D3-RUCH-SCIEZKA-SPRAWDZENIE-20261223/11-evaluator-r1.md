STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RUCH-SCIEZKA-SPRAWDZENIE-20261223
GOAL: Kontrakt ścieżki ruchu na granicy silnik -> most -> odbiorcy jest sprawdzony i pilnowany testem: zapis zgadza się z webem, a front dostaje dokładnie to, czego oczekuje jego dekoder.

## WYNIK
Oceniany commit 0765ab64c. Testy są zielone, a ustalenia raportu Operatora potwierdziły się tam, gdzie je sprawdzałem. Zostały dwie luki w pokryciu, obie wykazane mutacją, której żaden test nie wykrył. Wady źródła w samym zapisie ścieżki nie znalazłem. Obrona powinna domknąć obie luki w nowym pliku testu, bez zmian w źródle.

## USTALENIA DO NAPRAWY
1. `rust-port/engine/tests/r3d_ruch_sciezka_kontrakt.rs:374` (`json_po_move_unit_ma_dokladnie_dotychczasowy_zestaw_pol`), kryterium 3. Test sprawdza tylko ruch o jeden heks, który dociera do celu. Po marszu wieloturowym odpowiedź `MoveUnit` niesie też `result.state.plannedMarches[]`, a przy celu z wrogiem dodatkowo `attackUnitId` i `marchAttackTargets`. Tych kluczy nic nie pilnuje. Dowód: zmiana nazwy JSON pola `dest_q` w `PlayablePlannedMarch` (playable.rs:1021) na `celQ` zostawia zielone wszystkie trzy pliki: kontrakt 13/13, bridge_contract 34/34, p4_1h_move_q6 25/25. Poprawka: porównać pełny zestaw kluczy także po `MoveUnit` z niedokończonym marszem i po marszu na wroga.
2. `rust-port/engine/tests/r3d_ruch_sciezka_kontrakt.rs:121-134` (pomocnik `move_unit` zawsze wysyła `attack_unit_id: None`, a żaden scenariusz nie ma wroga na celu), kryterium 1 („przy każdym wykonanym ruchu"). Marsz na wroga jest wykonanym ruchem i tworzy zapis (sonda: seq 1, from (0,0), path (1,0),(2,0)). Mutacja pomijająca zapis, gdy plan ma `attack_unit_id`, przechodzi 13/13. Testy zapisu w p4_1h_move_q6.rs (:626, :645) też nie mają wroga. Raport Operatora nie wymienia tej luki. Poprawka: test przez most, w którym `MoveUnit` z wrogiem na celu daje poprawne seq, from, path i pozycję końcową.

## KRYTERIA
1. Zapis wykonanego ruchu: SPEŁNIONE dla zwykłego marszu, z luką 2 dla marszu na wroga.
2. Ruch odrzucony, inne komendy, koniec tury: SPEŁNIONE. Raport jawnie wymienia komendy nieobjęte testem.
3. Zestaw pól JSON: SPEŁNIONE CZĘŚCIOWO (luka 1). Raport Operatora podaje to ograniczenie w UWAGACH, ale kryterium wymaga pełnego zestawu.
4. Front nie używa ścieżki ruchu: POTWIERDZONE. W `src-tauri/frontend-v2/src` nie ma `last_player_move`, `movePath` ani `move_path`; `move_unit` jest tylko typem (controller/bridgeTypes.ts:65), w teście typów i w asercji main.cameraFocus.test.mjs:290. Odbiorcą jest okno Rust (gpu3d/scene.rs:543, runtime.rs:356, move_anim.rs).
5. Mutacje: SPEŁNIONE, wyniki własne niżej.
6. Istniejące pokrycie: wskazane poprawnie, bez powielania.

Kontrakt weba (pin 07d2fbd72): sprawdziłem `startAnimatedMove`, wywołanie :31542, przerwania marszu bez animacji, `applyMarchSegmentInstant` i zerowanie `anim`. Zgadzają się z raportem.

## MUTACJE WŁASNE (źródło cofnięte po każdej; kontrola po cofnięciu 13/13)
| Mutacja | Czerwone testy kontraktu |
|---|---|
| path z heksem startu | 3 |
| seq bez wzrostu | 2 |
| zapis przy ruchu odrzuconym | 1 |
| path bez ostatniego heksu | 2 |
| from = cel | 2 |
| zły unit_id | 1 |
| odrzucony ruch kasuje zapis | 1 |
| koniec tury kasuje zapis | 3 |
| koniec tury podbija seq | 3 |
| SelectUnit kasuje zapis | 3 |
| zmiana nazwy pola jednostki w JSON | 1 |
| marsz na wroga bez zapisu | 0 (ustalenie 2) |
| zmiana nazwy pola planu marszu w JSON | 0 (ustalenie 1) |

## RÓŻNICE WOBEC WEBA (poza allowlistą, nie są wadą tego tematu)
Obie z raportu Operatora potwierdziłem własną sondą przez most:
- Po dwóch `AdvanceTurn` jednostka z planem marszu nadal stoi na (2,0), plan zostaje.
- Jednostka z wpisem `oblega_city_by_unit` wykonuje zwykły `MoveUnit`, a wpis zostaje; web odrzuca taki rozkaz.

## ZMIANY/COMMIT
Brak zmian Evaluatora. Diff 87c7d6f17..0765ab64c to 3 pliki, wszystkie na allowliście: nowy test, dispatch i raport Operatora.

## TESTY
- r3d_ruch_sciezka_kontrakt 13/13, bridge_contract 34/34, p4_1h_move_q6 25/25.
- rustfmt --check nowego pliku: rc=0. git diff --check: czysto.
- `node --test tests/bridge_contract.cjs`: czerwony na asercji `generate_handler![engine_command]`. Temat nie zmienia sprawdzanych plików, więc nie jest to jego wada.
- Nie uruchamiano: clippy, testy src-tauri i frontendu (pliki bez zmian).
- CARGO_TARGET_DIR i worktree oceny usunięte.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1 i 2), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
