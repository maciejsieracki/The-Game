STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (D2-17)
GOAL: Od otwarcia okna 3D do pierwszej klatki sesji gracz widzi to, co w web widzi podczas ładowania (mapLoadingOverlay.ts), a nie pusty albo nieokreślony obraz okna.
ZMIANY/COMMIT: a99d90aeef34f5634b6242c21aba7c41c2f4b65b na gałęzi claude-wip/d2-ladowanie (nad cb6ab54b95, dopisek rundy 2). Pliki w allowliście:
- src-tauri/src/gpu3d/runtime.rs: funkcja after_present (decyzja haczyka pierwszej klatki na PresentOutcome, wywoływana z thread_main zamiast bezpośredniego notify_first_frame); nowe testy first_frame_hook_fires_only_on_a_presented_session_frame i first_frame_hook_is_called_from_the_render_loop (kontrakt tekstowy); test first_frame_hook_runs_once_when_called zachowany.
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/tabela.md: statusy i blokady po rundzie 2.
Nie dotknięto gra/, rust-port/, .github/, lib.rs (allowlista rozszerzona o lib.rs nie była potrzebna), scene.rs, siege_tests.rs, testdata/, index.html (kod nakładki bez zmian), mod.rs. Raport 14-operator-r2.md niezacommitowany (artefakt, jak poprzednie).

Odpowiedzi na ustalenia Final Control (runda 1, zgodnie z dopiskiem rundy 2):
1. Widoczność: NIE ROZWIĄZANA w tym temacie. Opcja z dopiskiem „okno 3D nie pokazuje klatek, zanim sesja nie narysuje pierwszej” jest niewykonalna: powierzchnia wgpu powstaje tylko na pokazanym oknie (src-tauri/src/gpu3d/surface.rs:50-51, `wants_attempt(window_visible)`), a okno jest pokazywane przy apply_view(ThreeD) (src-tauri/src/gpu3d/mod.rs:703). Ukrycie okna do pierwszej klatki blokuje więc własną pierwszą klatkę. Nakładka HTML w webview pod wgpu (spike RR-T1, mod.rs:1-18) jest widoczna co najwyżej do pierwszej klatki wgpu; potem pokazywany jest CLEAR_COLOR z solid_frame. Natywna weryfikacja jest zakazana, więc status: NIE_ZMIERZONO. Statusy „ZROBIONE” w tabeli nie wracają (wiersze 1, 3, 6, 7, 9, 10, 12 bez zmian z rundy 1: NIE ZWERYFIKOWANO).
2. Kryterium 2 (test przez prawdziwą pętlę): CZĘŚCIOWO. Decyzja haczyka wydzielona do after_present i testowana na prawdziwym PresentOutcome (Presented/Skipped/Lost, z sceną i bez). Wywołanie w thread_main sprawdza kontrakt tekstowy (first_frame_hook_is_called_from_the_render_loop: dokładnie jedno wywołanie w runtime.rs). Kontrakt tekstowy NIE wykonuje pętli, więc kryterium „przez prawdziwą pętlę” NIE JEST SPEŁNIONE. Pętla renderu wymaga GPU, a w tym temacie nie uruchamiamy aplikacji.
3. Tryb load i stan błędu: BRAK W PORCIE, bez zmian. Źródło trybu wczytania nie istnieje w src-tauri/src/gpu3d ani w src-tauri/src/lib.rs (grep). Komendę wczytania trzyma engine w rust-port/ (poza allowlistą). Stan błędu należy do poz. 18/86 (nie robiono).

ZMIANY W KODZIE (runda 2):
- runtime.rs: `after_present(outcome, has_scene, hook)`: haczyk tylko dla PresentOutcome::Presented przy istniejącej scenie. Wywołanie w thread_main: `after_present(&outcome, world.scene.is_some(), &mut first_frame);` (w bloku Presented, po autopilot_frames).
- Testy: first_frame_hook_fires_only_on_a_presented_session_frame (4 przypadki + jednorazowość), first_frame_hook_is_called_from_the_render_loop (tekstowy, needle rozbity przez concat!, żeby test nie pasował sam do siebie), first_frame_hook_runs_once_when_called (zachowany, komentarz zaktualizowany).
- cargo fmt: tylko hunki nowych testów.

TESTY:
- `cargo test --features gpu3d --lib first_frame` (RUSTUP_TOOLCHAIN=1.100.1, CARGO_INCREMENTAL=0, flock cargo.lock, timeout 900): 4 passed, 0 failed, EXIT=0 (test-r2.log). Filtr objął też battle::key_pressed_once_in_a_battle_pans_from_the_first_frame_after_it.
- MUTACJA: w kopii runtime.rs usunięto wywołanie `after_present(&outcome, world.scene.is_some(), &mut first_frame);` z thread_main: `first_frame_hook_is_called_from_the_render_loop` CZERWIENI (assertion left == right, 0 wystąpień zamiast 1; mutation-r2.log, MUT_EXIT=101). Plik przywrócony z kopii, cmp OK, grep: 1 wystąpienie.
- `cargo clippy --features gpu3d --lib --tests -- -D warnings`: EXIT=0 (clippy-r2.log).
- `cargo fmt --check` (src-tauri): EXIT=0.
- `git diff --check HEAD~1 HEAD`: EXIT=0.
- `node tools/i18n/check-new-code-en.mjs --base aaf2a4626157f954a0d7cc0e1433c4363a0e5d79 --head HEAD`: 0 trafień, 142 dodanych linii w 2 plikach, EXIT=0. Nowe komentarze i nazwy testów po angielsku; brak polskich znaków w nowych liniach runtime.rs.
- NIESPRAWDZONE lokalnie (bez zmian względem rundy 1): pełny `cargo test --features gpu3d --lib` (runda 1: 400 passed), bridge_contract (lib.rs nietknięty), clippy bez cechy, tools/bramki-przed-push.mjs (w rundzie 1 jego plan liczył niezacommitowane pliki jako zmiany), gpu3d-lokalnie (Mesa lavapipe), harness mapa-duza i newgame (Playwright), frontend-v2 (zmiana tylko w Rust i tabeli; index.html nietknięty).
- Okno natywne i Windows: NIE_ZMIERZONO (zakaz uruchamiania aplikacji Tauri).
- Sprzątanie: katalog .target w worktree usunięty po bramkach; worktree nie usunięto.

BLOKADY:
- Widoczność nakładki nad powierzchnią wgpu: NIE ZWERYFIKOWANO; NIE ROZWIĄZANE w tym temacie (okno nie może być ukryte do pierwszej klatki; surface.rs:50-51, mod.rs:703).
- Kryterium 2 w sensie „przez prawdziwą pętlę”: NIE SPEŁNIONE (kontrakt tekstowy + test decyzji; pętla wymaga GPU).
- Tryb load („Wczytywanie zapisu”, linia meta, postęp fazowy) i stan błędu: BRAK W PORCIE; brak sygnału trybu w src-tauri; poza allowlistą (rust-port).
- Napisy EN i wybór języka: nie zrobione.
- Kolor panelu przybliżony.

RUNDY: 2/10 (runda 1: FAIL przez Evaluatora; obrona r1; runda 2: ta operacja)
NASTĘPNY KROK: DECYZJA WŁAŚCICIELA przed kolejną rundą (bez niej Evaluator r3 nie ma czego zamknąć):
  (A) pre-sesyjna klatka wgpu rysowana z panelem (CPU, bez tekstu, wygląd do akceptacji) — zmiana w runtime.rs/solid_frame; widoczność nadal NIE_ZMIERZONO;
  (B) usunąć nakładkę HTML jako martwy kod w tym temacie i przyjąć okno bez panelu (GOAL zawężony, decyzja właściciela);
  (C) zgoda na natywną weryfikację warstwy (osobny temat; bez niej widoczność zostaje NIE_ZMIERZONO);
  oraz: tryb load w osobnym ID z sygnałem w rust-port (czy zostaje w D2-17 czy idzie osobno).
DEPLOY/PUSH: NIE WYKONANO

Uwagi procesowe:
- Stopka commita: użyto wiersza Co-Authored-By z aktualnych instrukcji atrybucji sesji (Claude Haiku 5.5 <noreply@anthropic.com>), a nie `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu (ta sama decyzja co w rundzie 1). Claude-Session bez zmian.
- Cargo odpalano pod flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock; logi w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/ (test-r2.log, clippy-r2.log, mutation-r2.log).
- node_modules nie były potrzebne w tej rundzie (zmiana tylko Rust i dokumentacji).
