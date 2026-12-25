STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KONTAKTY-DYPLOMATYCZNE-20261224 (D3 SILNIK-DTO, pozycja 55), OBRONA, runda 2/5
GOAL: Lista dyplomacji (GetDiploList) pokazuje dokładnie państwa odkryte przez gracza wg stanu sesji, osobno dla każdego fotela człowieka (web getDiplomaticContacts, main.ts:22523, pin 07d2fbd72). Obrona r2 odpowiada na sześć zarzutów Evaluatora r2 (15-evaluator-r2.md). Zarzuty 1, 3 i 5 naprawiono w kodzie lub dokumentacji; zarzuty 2, 4 i 6 wymagają decyzji (patrz odpowiedzi).

ZMIANY/COMMIT:
- Worktree: /tmp/claude-0/s/895838939024/scratchpad/wt-kontakty, gałąź claude-wip/d3-kontakty. Baza rundy 2: 4ed867541.
- Commit kodu i dokumentu (git add konkretnych ścieżek, bez git add -A): 2808b0329 "D3-55 KONTAKTY-DYPLOMATYCZNE: obrona r2, zarzuty 1, 3 i 4 (Evaluator r2)". Pliki: rust-port/engine/tests/diplo_list_kontakty_nowa_gra.rs (zarzut 1), rust-port/engine/tests/diplo_list_view.rs i rust-port/engine/tests/diplo_list_web_vectors.rs (zarzut 3, plus rustfmt), dyspozycje/.../10-operator-r1.md (zarzut 4, jeden wiersz tabeli).
- Ten raport jest w osobnym, końcowym commicie; pełny SHA końcowego commita jest w polu commit odpowiedzi.
- Kod produkcyjny (engine, view-model, front, fixture) NIE zmieniony w tej rundzie. gra/, WERSJE.md, playbook.json nietknięte. Kod D6 (player_war_session.rs, playable.rs) nietknięty. Bez push, merge, PR, natywnego uruchomienia Tauri.
- Stopka commita: zgodnie z kontekstem systemowym sesji użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz linii Claude-Session, a nie wariantu `Co-Authored-By: Claude <noreply@anthropic.com>` z dopisku dispatchu. To samo odstępstwo jest w 14-operator-r2 (blokada 5); decyzja orkiestratora.

ODPOWIEDZI NA ZARZUTY EVALUATORA r2:

1. PRZYJMUJĘ — test nowej gry wzmocniony w rust-port/engine/tests/diplo_list_kontakty_nowa_gra.rs:
   - Pomocnicze `in_sight` (linie 75-78) = `contacts_from_visibility` (web computeDiplomaticContacts nad currentVisible(), player_war_session.rs:274) oraz `order_march` (linie 80-86): ponawia rozkaz marszu tylko, gdy jednostka nie stoi na celu, i używa `game.move_unit(...).expect("march order")` (linia 84) zamiast `let _ =`. W pliku nie ma już żadnego `let _ =`; jedyne `.is_ok()` (linia 140) to celowa sonda szukająca pierwszego dopuszczalnego pola obok sąsiada.
   - Nowe asercje: linia 145 "before the march the neighbour is out of sight" (przed marszem sąsiad poza widocznością); linia 163 "at the discovery the neighbour is in sight" (w chwili odkrycia w widoczności); linia 194 "back at the capital the neighbour is out of sight" (po powrocie do stolicy poza widocznością). Istniejąca asercja „po 3 turach nadal na liście” zostaje.
   - Zakres dowodu: linie 145 i 163 wiążą odkrycie ze zmianą widzenia w trakcie marszu. Miasta nie poruszają się, więc zmiana pochodzi z chodu jednostki. Bezpośredniego dowodu promienia widzenia jednostki test nie liczy (nie ma publicznego API do promienia); to wnioskowanie, nie pomiar.
   - Wynik: `cargo test --locked -p civ-engine --test suite_g01 -- diplo_list`: 27 passed, 0 failed (log: scratchpad/r2-test-g01.log). Pełny `--test suite_g01`: 535 passed, 0 failed, 0 ostrzeżeń (scratchpad/r2-suite-g01-full.log).

2. DO DECYZJI CZŁOWIEKA — odchylenie od allowlisty jest faktyczne i zostaje opisane; kodu nie zmieniam. Dowód: bridge.rs, zmiana produkcyjna mieści się w allowliście (diplo_list_for_state, 1275-1281: tylko przekazanie błędu). Poza nią są: komentarz 3560 („twelve” → „eleven gaps”), asercja 3583 (12 → 11) i wejścia testów 3601-3615 (merge_discovered zamiast płaskiego `json!([2, 3])`). Powód konieczności: płaski zapis `[2]` jest po zmianie odczytu błędem nazwanym (player_war_session.rs:90-120), więc test przestałby testować to, co miał. Spadek liczby luk z 12 do 11 wynika z usunięcia GAP_KONTAKTY (base b400d2e06, view-model/src/diplo_list.rs:20 i 61; dispatch zadanie 4). Decyzja orkiestratora: dopisać wpis allowlisty w 00-dispatch.md (rekomendacja: tak, zmiany są konieczne i minimalne) albo zaakceptować w Final Control.

3. PRZYJMUJĘ — literały zmienione: rust-port/engine/tests/diplo_list_view.rs:36 i rust-port/engine/tests/diplo_list_web_vectors.rs:980-981 mają `.expect("write discovered contacts")`. `grep -rn "zapis odkrytych" rust-port/` nie zwraca trafień. Po zmianie rustfmt +1.100.1 --check dla trzech plików testów: rc=0.

4. DO DECYZJI CZŁOWIEKA — wiersz dodany: dyspozycje/.../10-operator-r1.md, wiersz 28 tabeli weba, `main.ts:8354` (pole wpisu `contactEstablished: diplomaticContactEstablishedSet().has(otherId)` w buildPlayerDiploRelations; linia potwierdzona na pinie 07d2fbd72). Wiersz podaje status: DTO `DiploListEntryDto` (view-model/src/diplo_list.rs:91-121) pola nie niesie i pole nie jest w KNOWN_DIPLO_LIST_GAPS. Członkostwo listy od formalnego kontaktu nie zależy (kryterium dispatchu spełnione). Wybór należy do właściciela, bo wymaga rozstrzygnięcia zakresu kontraktu: (a) pole DTO `contact_established` z `read_established` (player_war_session.rs:189) plus dekoder frontu, walidacja i fixture; albo (b) nowa luka `kontaktFormalny` w KNOWN_DIPLO_LIST_GAPS (12 luk: stałe view-model i frontu, tablice luk w trzech wpisach fixture, liczby w bridge.rs:3583 i diplo_list_dto). Obie drogi wykraczają poza tę rundę; nie wprowadzam żadnej.

5. PRZYJMUJĘ — odtwarzalność łańcucha generator → JSON → fixture udokumentowana i sprawdzona ponownie w tej rundzie:
   - Generator: runs D2 `dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224/gen-lista-dyplomacji.rs`, SHA-256 0b1da8e586bae321c3e4173466bbdd1cbe77de474b56b013a8c1f9e4806974fc (placeholder `<worktree>` w linii 5 wymaga podstawienia).
   - Manifest (poza repo, tekst do odtworzenia): `[package] name = "gen-kontakty"`, `version = "0.0.0"`, `edition = "2021"`; `[dependencies]`: `civ-engine = { path = "<worktree>/rust-port/engine" }`, `civ-view-model = { path = "<worktree>/rust-port/view-model" }`, `serde = { version = "1.0", features = ["derive"] }`, `serde_json = "1.0"`, `tracing = "0.1"`; `[workspace]` (pusty). Lock: Cargo.lock kopiowany z katalogu roboczego generatora.
   - Polecenie (W = worktree, S = scratchpad):
     ```
     G=$S/gen-kontakty-r2; mkdir -p $G/src
     cp <manifest> $G/Cargo.toml; cp <lock> $G/Cargo.lock
     sed "s|<worktree>|$W|" $W/dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224/gen-lista-dyplomacji.rs > $G/src/main.rs
     cd $G && CARGO_TARGET_DIR=$W/.target cargo run --locked --quiet > steps.json
     python3 -I $W/dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KONTAKTY-DYPLOMATYCZNE-20261224/opakuj-fixture-kontakty.py steps.json fixture.mjs
     cmp fixture.mjs $W/src-tauri/frontend-v2/src/diploList.fixture.mjs
     ```
   - Wyniki: wyjście generatora steps-r2.json SHA-256 017abc21276d27d7bbf2ce042ea70d2cbe488cf86b354a30664529eddc057fce, identyczne z wcześniejszym scratchpad/gen-kontakty/after.json. Fixture odtworzony: SHA-256 591006b1e06ecdb7ac9749372fe784a4006ec917dcc120e85067944a218c6d35, `cmp` z plikiem w commicie: identyczne (FIXTURE_IDENTICAL). Katalog roboczy generatora: scratchpad/gen-kontakty-r2/.

6. DO DECYZJI CZŁOWIEKA — fakt potwierdzony, kodu nie zmieniam (kod D6 poza allowlistą). Port: player_war_session.rs:313 `for seat in seats` w refresh_discovered (linie 300-325) odświeża każdego fotela człowieka swoim widzeniem. Web: main.ts:22528-22531 (updateDiplomaticDiscovery) dopisuje do `diplomaticallyDiscoveredOwnersSet()` bez argumentu, czyli do ME(). Odchylenie jest opisane w 14-operator-r2 (OBSERWACJE) i w 10-operator-r1.md. Do decyzji: czy przekazać je D6 jako punkt do przeglądu przy trybie wielu foteli (rekomendacja), czy uznać za świadomie zaakceptowane. Nie blokuje testów tego tematu.

TESTY (runda obrony r2, dokładne wyniki):
- `cargo test --locked -p civ-engine --test suite_g01 -- diplo_list`: 27 passed, 0 failed, rc=0 (po zmianach testów).
- `cargo test --locked -p civ-engine --test suite_g01`: 535 passed, 0 failed, 0 ostrzeżeń kompilacji.
- `rustfmt +1.100.1 --edition 2021 --check` na trzech zmienionych plikach testów: rc=0 (pliki sformatowane tym samym rustfmt).
- `node tools/i18n/check-new-code-en.mjs --base b400d2e06 --head HEAD --mode error`: 0 trafień blokujących, 4 ostrzeżenia nieblokujące (diplo_list_dto.rs:4,47,48; diploList.fixture.mjs:5), rc=0 — jak w r2.
- `git diff --check b400d2e06 HEAD`: czysto.
- Odtworzenie generatora i fixture: patrz zarzut 5 (FIXTURE_IDENTICAL).
- NIE URUCHOMIONO w tej rundzie: clippy 1.100.1 --all-targets, `cargo +1.88.0 check --locked` (MSRV), pełne suity g02/g11/g12, testy node frontu, `node tools/bramki-przed-push.mjs`, merge-tree z wip (bez fetcha). Powód: zmiany rundy są testowe i dokumentacyjne, bez zmian w froncie ani w kodzie produkcyjnym; fixture bajt w bajt bez zmian. Prywatny CARGO_TARGET_DIR (wt-kontakty/.target) usunięto po pomiarach.
- Mutacje M1/M3 z rundy 2 nie powtarzano: zmiany rundy nie dotykają kodu produkcyjnego, a nowe asercje dodają tylko warunki.

BLOKADY:
1. Zarzut 2: odchylenie od allowlisty testów bridge.rs (decyzja orkiestratora).
2. Zarzut 4: pole contactEstablished (main.ts:8354) poza DTO i poza KNOWN_DIPLO_LIST_GAPS (decyzja właściciela: pole DTO albo nowa luka).
3. Zarzut 6: rozbieżność refresh_discovered względem web, kod D6 (decyzja: przekazanie D6).
4. Z r1/r2, bez zmiany w tej rundzie: bramka i18n-kod-en w pełnym zakresie wip (99 trafień na liniach D6 spoza tematu; zakres tematu od b400d2e06: 0); MSRV E0716 w tests/p6_forced_war_g2.rs:151 (suite_g05, kod D6); konflikty generowanych grup testów przy scaleniu z wip (tests/suites/README.md, g11.rs, g12.rs); stopka commita (patrz ZMIANY/COMMIT).
5. Nieśledzone raporty z poprzednich rund (11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md, 15-evaluator-r2.md) pozostają nieskomitowane i nie zostały dodane do żadnego commita; nie są częścią tej obrony.

RUNDY: 2/5 (obrona r2 na zarzutach Evaluatora r2).
NASTĘPNY KROK: decyzje orkiestratora w sprawie zarzutów 2, 4 i 6; następnie Final Control r2 na commicie końcowym. Bez integracji, bez pusha, bez zmian w gra/.
DEPLOY/PUSH: NIE WYKONANO
