STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (D2-17)
GOAL: Od otwarcia okna 3D do pierwszej klatki sesji gracz widzi panel ładowania jak w webie (mapLoadingOverlay.ts), a nie pusty albo nieokreślony obraz okna.
ZMIANY/COMMIT: ee5e34262b na gałęzi claude-wip/d2-ladowanie (baza aaf2a4626), 3 pliki w allowliście:
- src-tauri/frontend-v2/public/map3d/index.html: nakładka .civ-map-load-overlay (tytuł „Tworzenie świata”, faza „Przygotowanie…”, licznik „Upłynęło: m:ss” co 1 s, pasek, spinner), funkcja window.civMap3dFirstFrame() chowająca nakładkę.
- src-tauri/src/gpu3d/runtime.rs: pole ThreadArgs.on_first_frame, funkcja notify_first_frame (wywołanie jednorazowe), wywołanie przy pierwszej prezentowanej klatce sesji (world.scene.is_some()), nie przy solid frame sprzed sesji; test first_frame_hook_runs_once_at_the_first_presented_frame.
- src-tauri/src/gpu3d/mod.rs: hide_loading_panel (eval window.civMap3dFirstFrame na głównym wątku), podpięcie w create_and_spawn tylko dla okna map3d.
Tabela porównania web↔port (plik:linia, przed/po): dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/tabela.md (w commicie).
Zmiany poza allowlistą: brak. Nie tknięto gra/, rust-port/, .github/, lib.rs, capabilities/. Raport 10-operator-r1.md niezacommitowany (artefakt).
TESTY:
- Pomiar PRZED/PO (statyczny, bez uruchamiania okna): wystąpienia civ-map-load w public/map3d/index.html 0 → 21; wywołania hooka pierwszej klatki w src-tauri/src/gpu3d 0 → 6 miejsc; solid frame przed sesją (runtime.rs:320, gałąź None w render) nadal pokazywany, ale przykryty nakładką.
- cargo test --features gpu3d --lib (RUSTUP_TOOLCHAIN=1.100.1, flock, timeout 900): PRZED nie mierzono osobno w tej rundzie; PO 400 passed, 0 failed, 14 ignored, EXIT=0.
- cargo clippy --features gpu3d --lib -- -D warnings: EXIT=0.
- cargo clippy --lib -- -D warnings (bez cechy): EXIT=0.
- cargo fmt --check: EXIT=0 (po cargo fmt tylko zmienione hunki D2-17).
- git diff --check aaf2a46..HEAD: EXIT=0.
- node tools/i18n/check-new-code-en.mjs --base aaf2a46 --head HEAD: 0 trafień, EXIT=0.
- frontend-v2: npm run typecheck EXIT=0; npm run check EXIT=0; npm run typecheck:harness EXIT=0; npm run harness:i18n EXIT=0 (WYNIK: PASS); npm run harness:i18n:mutate EXIT=0; node --test tools/check-frontend-ci-paths.test.mjs EXIT=0; node --test tools/testdata-gen.test.mjs EXIT=0; harness:newgame-rust-path z pinem edb8fb56 (24 przypadki, 0 niespełnionych) EXIT=0.
- Bramki długie NIE uruchomione lokalnie: gpu3d-lokalnie (tauri-gpu3d.yml, Mesa lavapipe), frontend-v2-testy-node (pełne node --test), bridge-contract-cjs (bridge_contract, plik lib.rs nietknięty), harness mapa-duza i harness:newgame (Playwright), msrv. Wynik: NIESPRAWDZONE lokalnie, zostają dla CI.
- Okno natywne i Windows: NIE_ZMIERZONO (zakaz uruchamiania aplikacji Tauri).
- Test jednostkowy sprawdza kontrakt haczyka (jednorazowość). Nie sprawdza wywołania w pętli renderu (wymaga GPU); cofnięcie wywołania w thread_main nie czerwieni tego testu.
BLOKADY:
- Stan błędu z web (mapLoadingOverlay.ts:237-252, „Spróbuj ponownie”): BRAK W PORCIE. Nakładka zostaje przy błędzie GPU; błędy GPU to poz. 18/86 (osobne tematy, nie dublowane).
- Tryb load („Wczytywanie zapisu”), linia meta (rozmiar · typ mapy) i postęp fazowy (setProgress, main.ts:44965): BRAK W PORCIE. Okno 3D nie dostaje tych danych; pasek stoi na 0 %.
- Napisy PL są w index.html z markerami i18n-allow (strona statyczna bez i18n); wersja EN i wybór języka nie są zrobione.
- Kolor panelu przybliżony (web używa tokenów marki, których okno 3D nie ładuje).
- Sygnał „do pierwszej klatki” = pierwsza klatka sesji w oknie 3D, a nie koniec generacji mapy w main (web). W praktyce różnica jest w tym, co okno pokazuje przed sesją: nakładka trwa od otwarcia do klatki mapy.
- Podział z dispatchu: nie dublowano poz. 33 (status generacji, gałąź claude-d2-gen-ekran) ani 18/86.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (przegląd diffu ee5e34262b i tabeli), następnie Final Control; przed READY_FOR_DEPLOY: bramki długie w CI (gpu3d-lokalnie z --pelne, bridge-contract, harness mapa-duza), decyzja właściciela o trybie load/błędzie.
DEPLOY/PUSH: NIE WYKONANO

Uwagi procesowe:
- Stopka commita: dispatch podawał Co-Authored-By: Claude <noreply@anthropic.com>; zastosowano wiersz z atrybucją sesji (Claude Haiku 5.5 <noreply@anthropic.com>), zgodnie z aktualnymi instrukcjami atrybucji. Claude-Session bez zmian.
- Cargo odpalano pod flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock; katalog .target usunięty po bramkach. Logi: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/.
- node_modules: symlink frontend-v2/node_modules → /tmp/claude-0/s/463370339795/scratchpad/fe/node_modules (ignorowany przez git).
- tools/bramki-przed-push.mjs nie uruchomiono w całości: jego plan liczył cały stan (w tym niezacommitowany .target i 4343 nieśledzone pliki) jako zmiany; uruchomiono odpowiedniki szybkich bramek ręcznie, jak wyżej.
