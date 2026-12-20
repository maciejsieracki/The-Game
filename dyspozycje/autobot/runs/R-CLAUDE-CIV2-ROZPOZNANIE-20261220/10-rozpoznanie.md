STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-CIV2-ROZPOZNANIE-20261220
GOAL: rozstrzygnąć, co z CIV2 (01, 02) jest w parity-v2 (c1038bf29), co nie, i czy brak patcha seed/map blokuje coś realnie.
ZMIANY/COMMIT: brak zmian (worktree usunięty; jedyne artefakty to ten raport)
TESTY: git apply/--check/-R --check (bez Cargo). Cargo nie uruchamiany.
BLOKADY: brak dla 1–3; pin webowy 07d2fbd72 niedostępny lokalnie (porównanie z webem na HEAD gra/src, nie na pinie).
RUNDY: 1/5
NASTĘPNY KROK: decyzja orkiestratora/właściciela wg rekomendacji (a)+(c) niżej.
DEPLOY/PUSH: NIE WYKONANO

## 1. SHA i apply na 49078c976
- 01 SHA d6eae91e…c295 = MANIFEST; 02 SHA 037416f7…1d37 = MANIFEST; 02 jest bajt w bajt identyczny z CIV1/02-civ2-session-generation.patch (diff = brak różnic).
- Na 49078c976 (detach): apply 01 rc=0 → tree 018f1b815a8a672f9b468bed7876b43993eb573e (4 pliki: engine/src/bridge.rs +667, engine/tests/bridge_contract.rs, src-tauri/Cargo.toml +1 serde_json, Cargo.lock +1).
- apply 02 (po 01) rc=0 → tree ca60859b4 → pełne: ca60859b420e9cbc40ff39ffd335f66ea5e338e0 (02 dotyka tylko bridge.rs +99 i bridge_contract.rs +240). To uzupełnia „BRAK tree" z MANIFESTU.

## 2. Czy zawarte w c1038bf29 (parity-v2)
- `git diff ca60859b4 c1038bf29 -- rust-port/engine` = PUSTY (ENGINE_IDENTICAL) — bridge.rs i bridge_contract.rs z CIV2 01+02 są w parity-v2 co do bajtu (c1038bf29 ma bridge.rs +766/-… względem 49078c976, więc tree CIV2 jest identyczny w całym rust-port/engine).
- Różnice tree02 vs c1038bf29 wyłącznie poza CIV2: src-tauri/Cargo.toml (+civ-client dep; serde_json jest już w CIV2), Cargo.lock (+326), rust-port/client, src-tauri/src/lib.rs, frontend-v2, dowody CIV3/CIV1/R4.
- `git apply -R --check` na c1038bf29: 02 → rc=0 (cały, z Cargo; w całości odwracalny = zawarty). 01 odwraca się czysto po wcześniejszym cofnięciu 02 (sekwencja -R 02 potem -R --check 01 z --exclude Cargo*: rc=0; sam 01 bez cofnięcia 02 i z Cargo daje "patch does not apply" tylko z powodu warstwy 02 i zmienionego kontekstu Cargo.toml/lock — nie brak treści). Serde_json w Cargo.toml/lock obecny w c1038bf29.
- WNIOSEK: CIV2 01 i 02 w 100% zawarte w parity-v2 (przez linię CIV3; 078e6c5f to TREE kandydata, nie commit; tree c1038bf29 = 702111cfedd8190579b72b0fe379ec5feedd8ab6). Nic do nakładania.

## 3. Brakujący seed/map
- Cel (rejestr REJESTR-RUST.md l.38–44, 63): patch TESTOWY 1682 B, SHA 30295ab6…6869, jedyna ścieżka `rust-port/engine/tests/playable_map_generation.rs` (nowy plik). Brak go w 49078c976 i c1038bf29 (plik nie istnieje). To test-only; nie zmienia kodu produkcyjnego. Apply-check na 49078c976 historycznie PASS (rejestr), nie powtarzany.
- Czego dotyczył: test generowania mapy sesji (playable) z seeda. Dokładnej treści nie da się ustalić (brak oryginału; nie rekonstruowano).
- Realna luka w kodzie (dowód, niezależny od brakującego patcha): `PlayableState::new` (rust-port/engine/src/domain/playable.rs:1205) buduje mapę przez `build_map` (l.2272) = uproszczony LCG (state*1664525+1013904223, terrain z sample%10) z wymiarami `map_dimensions` (l.2246: Mały 6×4, standard 8×5, Duży 10×6, Ogromny 12×8, Super 16×10, Maleńki 5×4). Sprawdzono: `generate_map`/`map_generator::` NIE jest używane w żadnym `src` (rust-port/*/src, src-tauri/src) poza własnym map_generator.rs — używają go tylko testy (tests/map_generator.rs: golden vector TS, determinizm, seed 0→42). Web (gra/src/main.ts:2106) generuje mapę `generateMap(DEFAULT_WIDTH=36, DEFAULT_HEIGHT=28, SEED)` z map/generator.ts, rozmiary przez rozmiarFromMenuLabel. Czyli „Nowa gra" w Rust daje 8×5=40 heksów z placeholderowego LCG, nie zportowany generator parytetu — spójne z wcześniejszym wynikiem „SVG 8×5 = 40 heksów".
- Seed: CreateSession normalizuje seed 0→42 (bridge/params.normalized); session_id=`{civ_id}-{seed}`; CIV2-02 dodał sessionGeneration, więc identyczne starty są rozróżniane (test session_generation_distinguishes_identical_starts_and_binds_render_reads, bridge_contract.rs:884). Determinizm seed→mapa w sesji sprawdza pośrednio tylko client/tests/engine_bridge_renderer.rs (seed 42 vs 43 różnią teren (4,0), l.503–525) — bez odniesienia do web generator.
- Brakujący patch: sam test nie blokuje niczego produkcyjnego (nie jest bramką żadnego kodu w parity-v2). Realną blokadą nie jest brak testu, tylko to, że kod produkcyjny nie podłącza generate_map do sesji.

## 4. Rekomendacja
(a) CIV2 01+02: ZAMKNĄĆ — w pełni zawarte w parity-v2 c1038bf29 (rust-port/engine identyczny z tree CIV2 ca60859b4).
(b) Do tematu implementacyjnego (osobny, 2 części A/B wg zasady): podłączenie `map_generator::generate_map` (width/height z rozmiaru, seed, world_type z world_queries) do `PlayableState::new` zamiast `build_map`, z zachowaniem inwariantów (start gracza/ruchy w playable.rs, testy ruchu zależne od terenu y==1 plains/MOVE_TARGET; barbarians/session_map_projection; render DTO 8×5 w client i frontend-v2 visibleMap). Allowlista: rust-port/engine/src/domain/playable.rs (+ewent. map_dimensions), rust-port/engine/tests/playable_map_generation.rs (nowy, własny — NIE kopia 30295ab6), ew. rust-port/client testy; bramki: cargo test -p civ-engine (playable*, map_generator, bridge_contract), -p civ-client engine_bridge_renderer, odczyt web gra/src/map/generator.ts na pinie 07d2fbd72 (niedostępny lokalnie — wymagane `git fetch` pinu).
   Uwaga: zmiana wymiarów (np. 8×5 → web 36×28 lub rozmiary z rozmiarFromMenuLabel) to odstępstwo/zakres wpływający na UI i testy natywne → decyzja produktowa.
(c) Blokada wymagająca decyzji właściciela/GPT: (i) oryginału patcha 30295ab6 nie da się odtworzyć i NIE jest potrzebny do (b) — wystarczy napisać nowy test własny; zapytać właściciela, czy akceptuje zastąpienie historycznego patcha nowym testem; (ii) decyzja, czy sesja ma dziś używać pełnego generate_map (parytet z webem, zasada 9 → bez pytania o samo „czy jak web") i jakie wymiary mapy w grze — wymiary to zakres, którego rejestr nie rozstrzyga. 
Rekomendowany wybór: (a) dla 01/02 + (b) jako kolejny temat; (c) tylko pytanie o akceptację nowego testu zamiast patcha.
