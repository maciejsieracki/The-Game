# R-CLAUDE-R3D-D3-RUCH-SCIEZKA-SPRAWDZENIE-20261223 (D3-4)

RUNDA: 1/5
WYZWALACZ: pozycja D3-4 z ZADANIA-DZIALOW.md, odblokowana scaleniem RUCH-SCIEZKA (5f44dc5ba); kolejność potwierdzona przez orkiestratora 2026-12-23.
BAZA: rust-port-wip/civ3-claude-20261220 @ 87c7d6f1773b0187c28f908dd5d8e0696e69a4f4; gałąź claude-wip/d3-ruch-sciezka.

## KONTEKST
RUCH-SCIEZKA dodała PlayerMoveRecord {seq, unit_id, from, path} (engine/src/domain/playable.rs) i odczyt last_player_move() (engine/src/bridge.rs). Zapis powstaje tylko przy komendzie MoveUnit. JSON mostu miał pozostać bez zmian. MARSZ-ANIM (runs/R-CLAUDE-R3D-MARSZ-ANIM-20261223) dotyczy animacji marszu: nie dublować go.

## NAJPIERW
1. Web, pin 07d2fbd72, tylko przez git show: gra/src/main.ts startAnimatedMove (ok. 31373-31424) i wywołanie w executeMarchStep (ok. 31542).
2. Raporty runs/R-CLAUDE-R3D-RUCH-SCIEZKA-20261223 i MARSZ-ANIM.
3. engine/tests/bridge_contract.rs, tests/bridge_contract.cjs, engine/tests/p4_1h_move_q6.rs (co już jest pokryte) oraz dekodery src-tauri/frontend-v2/src.

## GOAL
Kontrakt ścieżki ruchu na granicy silnik -> most -> odbiorcy jest sprawdzony i pilnowany testem: zapis zgadza się z webem, a front dostaje dokładnie to, czego oczekuje jego dekoder.

## KRYTERIA KOŃCA
1. Test na poziomie mostu (prawdziwa komenda MoveUnit, nie wstrzyknięty zapis): from = heks startu, path = pełny wykonany odcinek bez startu, ostatni heks = pozycja jednostki po ruchu, seq rośnie przy każdym wykonanym ruchu.
2. Test: ruch odrzucony, komenda inna niż MoveUnit oraz koniec tury zachowują się zgodnie z faktycznym kontraktem i webem; różnica wobec webu jest nazwana w raporcie.
3. Test: JSON odpowiedzi mostu po MoveUnit ma dokładnie dotychczasowy zestaw pól; ewentualne nowe pole czerwieni test.
4. Raport stwierdza z dowodem (plik:linia), czy front w ogóle używa ścieżki ruchu. Jeśli tak: test dekodera. Jeśli nie: napisać to wprost i nie dodawać dekodera na zapas.
5. Mutacje źródła (np. path z heksem startu, seq bez wzrostu, zapis przy ruchu odrzuconym) czerwienią testy; cofnięte z kopii pliku.
6. Istniejące pokrycie jest wskazane, nie powielone.

## ALLOWLISTA
rust-port/engine/tests/r3d_ruch_sciezka_kontrakt.rs (nowy; tu trafiają testy), rust-port/engine/tests/bridge_contract.rs (tylko gdy konieczne), testy *.test.mjs w src-tauri/frontend-v2 (tylko przy kryterium 4 = tak), dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-RUCH-SCIEZKA-SPRAWDZENIE-20261223/.
NIE: rust-port/engine/src/** (bridge.rs i siege_* należą do równoległej D3-3, map_view.rs i render_frame.rs do D3-8), rust-port/renderer/**, src-tauri/src/**, gra/**, WERSJE.md, playbook.json. Wykryta wada źródła = opis z dowodem w raporcie, bez poprawki.

## BRAMKI
CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree lub scratch, usunięty po bramkach. Pliki pomocnicze pod nazwami własnymi tematu, nigdy wspólne mut.sh/mut.log.
cargo test -p civ-engine dla nowego pliku, bridge_contract i p4_1h_move_q6 (nazwę pakietu sprawdzić w Cargo.toml); node --test tests/bridge_contract.cjs, jeśli działa bez budowania; rustfmt --check nowego pliku; git diff --check. Clippy: znany błąd incompatible_msrv bridge.rs:34 (D3-16) nie jest wadą tematu. Osobne wolne komendy puszczać równolegle, w miarę 4 rdzeni.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz uznania kontraktu za sprawdzony na podstawie istnienia pola albo testu, który sam tworzy PlayerMoveRecord. Test bez czerwieni po mutacji źródła się nie liczy. Wyniki tylko z uruchomionych komend.

## PROCEDURA PRZY FAIL
Kolejna runda tego samego ID na tej samej gałęzi, maks. 5; potem LIMIT-5-EXCEEDED. Decyzja produktowa: DECISION_REQUIRED.

## GRANICE
Bez pushu, scalania, PR i deployu; bez git add -A; bez npm run build/dev w gra/; bez uruchamiania natywnej aplikacji. Commity: Claude <noreply@anthropic.com>, stopka bez nazwy modelu.
