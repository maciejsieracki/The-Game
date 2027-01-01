STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (pozycja 38 D6, część A), runda 4/5
GOAL: Usunąć ustalenia Final Control r3 (pkt 1-8) na tej samej gałęzi i tym samym ID: poprawić odsyłacze do pinu 07d2fbd72, dopisać asercję planu marszu w teście mostu, uzupełnić dane i18n i raport testów frontu. Zachowanie silnika i frontu bez zmian.

ZMIANY/COMMIT:
- Commit kodu: 4426b1491 (gałąź claude-wip/d6-marsz-bitwa, baza d3281a770). Pliki w allowliście: rust-port/engine/src/domain/field_battle.rs, rust-port/engine/tests/bridge_contract.rs, rust-port/engine/tests/p6_marsz_bitwa_gen.mjs, rust-port/engine/tests/p6_marsz_bitwa_vectors/k3.json (przegenerowany).
- Commit raportu: kolejny commit po 4426b1491 (HEAD gałęzi), zawiera tylko 22-operator-r4.md.
- Nieśledzone, nie moje w tej rundzie i nie commitowane: dyspozycje/.../runs/R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224/18-logi/ oraz 21-final-control-r3.md.
- gra/, WERSJE.md, tools/i18n/kod-en-dopuszczenia.tsv: bez zmian (patrz pkt 7).

PUNKTY FC r3:
1. field_battle.rs:31 (PRZYJĘTE): "preBattlePlaceInfo" zamienione na fieldBattlePlaceInfo, pin main.ts:10812 (zweryfikowane). cityDefenseBreakdownFor, main.ts:33351, bez zmian.
2. field_battle.rs:48 (PRZYJĘTE): game/fort-territory.ts:331-349 zamienione na 360-381 (applyFortCaptureByOccupation). Linie 331-349 to interfejs FortCaptureUnit (zweryfikowane w pinie).
3. field_battle.rs:77 (PRZYJĘTE): playable.rs:746-756 zamienione na PlayableUnit, playable.rs:764; brak pola fortified potwierdzony. Dodatkowo, poza listą FC: odsyłacz owner_id w pkt 9 wskazywał playable.rs:748, gdzie nie ma pola owner_id; poprawiony na playable.rs:766 (pole PlayableUnit).
4. field_battle.rs:87 (PRZYJĘTE): bridge.rs:1439 zamienione na bridge.rs:1464 (ensure_no_field_battle w gałęzi StartSiegeStorm, dopasowanie od bridge.rs:1462). playable.rs:2213 zamienione na clear_selection w playable.rs:2316, strażnik okna w playable.rs:2318.
5. bridge_contract.rs (PRZYJĘTE): w field_battle_bridge_answers_with_state_and_outcome dodano asercję po MoveUnit przez most, w chwili otwarcia okna: window.get("plannedMarches").is_none(). Klucz jest pomijany przy pustej liście (skip_serializing_if), więc brak klucza = plan z force skasowany (K1). Odpowiednik na poziomie silnika: k1_target_in_reach_after_march_opens_battle_and_clears_plan (p6_marsz_bitwa.rs:171), który przy zamówieniu tworzy plan (test k1_target_farther_than_1 potwierdza plan przy zamówieniu).
6. p6_marsz_bitwa_gen.mjs:204 (PRZYJĘTE): dopisano `// i18n-allow: key of the game-data record in units.json (Polish by design)`. Generator zmienił sumę kontrolną, więc k3.json przegenerowano poleceniem z nagłówka generatora. Różnica względem poprzedniego pliku: tylko generatorSha256 (becd8d73... -> 57930fae...); wektory bajt w bajt bez zmian.
7. field_battle.rs:24 (CZĘŚCIOWO, DO AKCEPTACJI FC r4): komentarz przepisany po angielsku (przyjęte). Linie 109, 280, 290, 626 (ruch_jednostka_of) NIE dostały wpisu w tools/i18n/kod-en-dopuszczenia.tsv ani i18n-allow. Powód: checker tools/i18n/check-new-code-en.mjs stosuje dopuszczenia tylko do trafień blokujących (linia 1190-1199, komentarz "A warning needs no dispensation"); te cztery to ostrzeżenia nieblokujące, więc wpis nic by nie zmienił. Wpis został dopisany w pierwszej wersji commitu i cofnięty przed bramką (commit amend, 4426b1491). Zmiana nazwy istniejącego identyfikatora wykracza poza pozycję.
8. Raport testów frontu (PRZYJĘTE, pomiar tej rundy): cd src-tauri/frontend-v2 && node --test $(find src tools -name '*.test.mjs' | sort): tests 796, pass 795, fail 0, skipped 1 (on demand), exit 0. Drzewo frontu bez zmian w tej rundzie.

ODRZUCONE/BEZ ZMIAN (zgodnie z dispatchem): 31 trafień i18n dla identyfikatora tematu R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 w komentarzach (ODDAL wg FC r3, to ID procesu, nie polskie słowo w kodzie).

TESTY (commit 4426b1491):
- cargo +1.100.1 test --locked --no-fail-fast (rust-port/engine), pełny przebieg: 53 binarki, 5801 passed, 0 failed, 8 ignored, rc=0. Po regeneracji k3.json ponownie: --test suite_g08 (zawiera p6_marsz_bitwa, 70 passed, 0 failed) i --test bridge_contract (415 passed, 0 failed, 1 ignored), rc=0. Log: /tmp/claude-0/s/681008379446/scratchpad/d6-r4-logs/cargo-test-engine.log.
- cargo +1.100.1 clippy --locked --all-targets -- -D warnings (engine): rc=0, 0 ostrzeżeń.
- cargo +1.100.1 fmt --all -- --check (engine): rc=0.
- python3 tests/suites/generate.py --check: OK. python3 tests/p6_marsz_bitwa_vectors_check.py: OK (K3 vectors match the pin and the generator).
- node tools/i18n/check-new-code-en.mjs --base e5fad4d3f: 0 trafień blokujących; 36 ostrzeżeń nieblokujących (32 identyfikator tematu, 4 ruch_jednostka_of z pkt 7).
- git diff --check: czysto.
- node tools/bramki-przed-push.mjs --base e5fad4d3f (na 4426b1491): kod wyjścia 0. ZIELONE: git-diff-check, i18n-kod-en, bridge-contract-engine, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy. NIE URUCHOMIONO (długie, tylko CI, wg skryptu): frontend-v2-testy-node, bridge-contract-cjs, engine-clippy, engine-testy, client-testy, client-clippy, src-tauri-clippy, frontend-v2.yml. Engine-testy i engine-clippy wykonano ręcznie powyżej.
- Frontend node --test: tests 796 / pass 795 / fail 0 / skipped 1, exit 0 (pkt 8).

BLOKADY: brak blokad wymagających decyzji właściciela w tej rundzie. Do akceptacji FC r4: odstępstwo od pkt 7 (opisane wyżej). Bez zmian, z r3 do decyzji człowieka: zdobycie fortu/posterunku przez zwycięzcę bitwy na mapie (luka K3/K8).

RUNDY: 4/5 (naprawa FC r3). Po 5. rundzie bez PASS: LIMIT-5-EXCEEDED.

NASTĘPNY KROK: Evaluator r4 i Final Control r4 na tym samym ID i gałęzi (kod 4426b1491 plus commit raportu). FC rozstrzyga odstępstwo pkt 7.

DEPLOY/PUSH: NIE WYKONANO. Brak push, merge, PR, deployu; gra/ nietknięte; WERSJE.md nietknięte; katalog cargo .target usunięty po bramkach.
