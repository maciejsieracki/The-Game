STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-RENDER-PAYLOAD-B-20261220
GOAL: frontend-v2 woła render_session z format: 2 i dekoduje kompakt do dotychczasowych typów; fallback na stare pełne DTO.
ZMIANY/COMMIT: 582281ac7bd1a33eb6a0158339068b0cc506cda8 (claude-wip/render-payload-b). Pliki: src-tauri/frontend-v2/src/rendering/renderPayload.ts (nowy dekoder, lustro decode_session), src/main.ts (invoke z format:2 + decodeRenderSession, typ RenderSessionSnapshot przeniesiony), src/rendering/renderPayload.test.mjs (5 testów), src/rendering/fixtures/render-session-{full,compact}.json (fikstury z Rust), tools/dom-harness/run-mapa-duza.mjs (pomiar rozmiaru + dekoder; to plik .mjs spoza dosłownej allowlisty, ale wymagany przez kryterium harness:mapa-duza), src-tauri/src/render_payload.rs (debug_assert: coord==(i%w,i/w), hexState==w*h; test frontend_fixtures_match_encoder generujący/pilnujący fikstur, regeneracja: RENDER_PAYLOAD_WRITE_FIXTURES=1 cargo test -p civ-desktop render_payload).
TESTY: PRZED: tsc 0 błędów, harness:mapa-duza rc=0 (bez pomiaru rozmiaru; cargo civ-desktop 10 testów ok wg runu A). PO: npx tsc --noEmit rc=0; node --test wszystkie .mjs src: 63/63 (w tym 5 nowych, głęboka równość dekodera z pełnym DTO z Rust, odrzucanie wadliwych payloadów); npm run check ok; harness:mapa-duza rc=0, rozmiar mapy 168x120 (wzorzec harnessu, najgorszy przypadek RLE): pełna 4 966 231 B -> kompaktowa 82 708 B (60x), dekodowanie w Chromium 27 ms, deep-equal OK; --mutate rc=1 (jak dotąd); cargo test --locked -p civ-desktop: 10 passed (w tym nowy test fikstur); cargo fmt --check ok; git diff --check ok. Realny rozmiar silnika 53,6 kB (test lib.rs z części A).
BLOKADY: brak. Uwaga: fikstura jest ręcznie zbudowaną małą sesją 6x4 (nie z silnika) - pokrywa wszystkie pola sparse, rzeki, RLE terenu i mgły; reveal obecne.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
