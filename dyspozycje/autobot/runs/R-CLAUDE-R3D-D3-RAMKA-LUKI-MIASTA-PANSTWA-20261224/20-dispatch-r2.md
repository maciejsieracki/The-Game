# DISPATCH RUNDA 2/5 — R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224 (scalenie wspólne D3)
WYZWALACZ: orkiestrator 2026-12-24: konflikt kodu przy scalaniu 05a3b8b66 z wip po wejściu D6-21 (render_frame.rs). Na tym samym wip kolidują też dwie inne gałęzie D3 po Final Control, więc runda scala wszystkie trzy naraz.
MODEL: OPUS/low na wszystkich etapach.
BAZA RUNDY: 65b809cca = 05a3b8b66 (D3-36/37/53) + 34e79a665 (D3-24 z D3-8 r4) + c2b939156 (D3-46/47), scalone bez konfliktu w kodzie. Do dołączenia: wip 7ba1ad18533f108db3351f872eebca5d8d631e31 (zawiera D6-21 ULEPSZENIA-BUDOWA-SILNIK, D6-29a PRODUKCJA-REKRUTACJA-GRACZA bf30f5384, D3-56, D2-52A, D2-60, D5-58, D5-67).

## ZADANIE
1. `git merge --no-ff 7ba1ad18533f108db3351f872eebca5d8d631e31` w worktree. Konflikty: rust-port/engine/src/domain/mod.rs (zachowaj moduły obu stron), rust-port/engine/src/domain/render_frame.rs, rust-port/engine/tests/bridge_contract.rs i pliki tests/suites/* (te wyłącznie `python3 tests/suites/generate.py`).
2. render_frame.rs: zachowaj OBIE strony. overlays_view dostaje i &city_states (D3-37), i turn_keys (D6-21); zostają build_hex_of i worker_fields (D3-36) oraz ImprovementTurnKeys i kod D6-21. Sprawdź też miejsca scalone automatycznie, a zależne od obu zmian (podświetlenie budowy, tryb budowy, mapa budowania, wywołania w bridge.rs i testach).
3. bridge_contract.rs: zachowaj wpisy obu stron.
4. Listy luk: D6-21 dodało do stanu budowę, cofanie i wycinkę ulepszeń. Uaktualnij wpisy i pola `absent`, które przez to są nieprawdziwe (m.in. overlays.buildHighlight: clearing, pending_improvement), razem ze strażą ramka_luki_straz.rs. Przejrzyj także inne wpisy obu list i luki pre_battle (13 sztuk) wobec stanu z wip. Jeśli stan niesie już daną, której ramka jeszcze nie podaje, a podłączenie nie jest małe: nazwij to w opisie luki jako „stan niesie, podłączenie: D3-2” i zapisz w raporcie. Nie buduj tu nowej funkcji.

5. D6-29a dodało do stanu kolejkę produkcji gracza i komendy w bridge.rs (scalone automatycznie, sprawdź). Wpisy luk, które mówią, że stan nie ma kolejki produkcji, i ich pola `absent` popraw na prawdę o stanie: „stan niesie, podłączenie: D3-31”. Samej plakietki produkcji tu nie podłączaj. To samo sprawdź w lukach panelu miasta (view-model/src/city_panel.rs), jeśli straż albo testy tego wymagają; wtedy popraw tam też cytaty :44 (playable.rs:457) i :50 (:1062) na aktualne linie.
6. src-tauri/src/lib.rs i bridge.rs scalają się automatycznie: potwierdź, że lista komend powłoki, `guarded_commands` (D2-52A), GetPreBattle i komendy D6-29a są kompletne i zgodne z bridge_contract.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Drzewo scalone kompiluje się; brak znaczników konfliktu; `git diff` wobec wip zawiera wszystkie zmiany trzech gałęzi, a wobec bazy rundy wszystkie zmiany wip (porównanie plik po pliku dla plików zmienionych po obu stronach, w raporcie tabela).
2. Testy obu stron zielone bez osłabiania asercji. Zmiana asercji tylko tam, gdzie zmieniła się prawda o stanie (listy luk), wymieniona w raporcie.
3. Straż list luk zielona na scalonym stanie i czerwona po usunięciu poprawki z punktu 4.
4. Limit 500 000 B dalej dotrzymany na scalonym drzewie (`cargo test --lib payload_limit -- --ignored` w src-tauri), największa wartość w raporcie.
5. Diff rundy poza plikami konfliktowymi, listami luk i ich testami: pusty albo wymuszony przez kompilator, wymieniony w raporcie.

## ALLOWLISTA
Commit scalający (dowolne pliki, ale tylko treść jednej ze stron); poprawki ręczne: rust-port/engine/src/domain/render_frame.rs, rust-port/engine/src/domain/pre_battle_view.rs i rust-port/view-model/src/pre_battle.rs (tylko opisy luk), rust-port/engine/src/domain/mod.rs, rust-port/view-model/src/city_panel.rs (tylko opisy luk i cytaty), rust-port/engine/tests/{bridge_contract.rs,ramka_luki_straz.rs,ramka_luki_wartosci.rs,p4_364_render_frame.rs,r3d_sejw_stan_3d.rs}, tests/suites/* i Cargo.toml z generatora; wymuszone literały; runs/ tego ID.
NIE: gra/, WERSJE.md, playbook.json, reguły D6 (playable.rs, improvement_build.rs), koder render_payload.rs.

## BRAMKI
engine: --lib, suite_guard, bridge_contract, p4_364_render_frame, r3d_podswietlenie_budowy, r3d_sejw_stan_3d, suite_g11, suite_g12, testy D6-21 i D6-29a; view-model cargo test; client cargo test; renderer cargo test i --features gpu --no-run; src-tauri cargo test --lib, payload_limit -- --ignored, cargo check --lib --features gpu3d; clippy --all-targets -D warnings i fmt --check w engine, view-model, client, src-tauri; cargo +1.88.0 check --locked w engine i view-model; front: npm ci, tsc --noEmit, npm run check, node --test wszystkich *.test.mjs z src i tools, harness:mapa-duza; node tools/bramki-przed-push.mjs; git diff --check. Długie przebiegi w tle z czekaniem na wynik; przebieg przerwany limitem nie jest wynikiem.
PLIKI POMOCNICZE: nazwy luki2-* w scratchDir; prywatny CARGO_TARGET_DIR usunięty po bramkach (dysk jest prawie pełny: usuwaj też po każdym etapie). Mutacje cofaj z kopii pliku.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz „scalone poprawnie” na podstawie samej kompilacji: pokaż, że każda ze zmian trzech gałęzi i D6-21 jest w wynikowym kodzie. Reszta zasad jak w 00-dispatch.md; stopka commitów bez nazwy modelu.
# Stałe zapisy do każdego nowego dispatchu / operatorBrief
- WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24): zanim zadasz pytanie, sprawdź web na pinie 07d2fbd72 (git show / git grep gra/src). Jeśli web rozstrzyga, rób dokładnie jak web, bez pytania, i zapisz w raporcie plik:linia. DECISION_REQUIRED / „DO DECYZJI CZŁOWIEKA" tylko, gdy web sprawy nie rozstrzyga albo dotyczy rzeczy spoza gry. Pytanie „czy zrobić jak w webie" jest zakazane. Obowiązuje też Final Control.
- Nowy plik w engine/tests: python3 tests/suites/generate.py + suite_guard. Testy w grupie: cargo test --test suite_gNN.
- MSRV: cargo +1.88.0 check --locked.
- Przed końcem: git fetch, merge-tree z origin/rust-port-wip/civ3-claude-20261220, node tools/bramki-przed-push.mjs (1 = czerwone, 2 = niesprawdzone).
- Nowy krok/ścieżka CI: tools/bramki-przed-push.map.json. Nowy tools/dom-harness/run-*.mjs: do CI albo tools/dom-harness-ci-exceptions.json z powodem.
- Zakaz pkill/killall po wzorcu. Stopka: Co-Authored-By: Claude <noreply@anthropic.com>, bez modelu, rozstrzygnięte.
- Nowe literały MeshBatch: pole sort_point; HexDynDto: zloze_ukryte.
- Brzmienie ostateczne zasady WEB ROZSTRZYGA (zasada 13, CLAUDE.md na claude/rust-sivvrn 5dcd158c2): najpierw sprawdź kod gry webowej na pinie; jeśli jest tam konkretny sposób działania, przyjmij go bez pytania. Pytanie tylko przy konflikcie, nierozwiązanym problemie albo gdy web tego nie przedstawia.
