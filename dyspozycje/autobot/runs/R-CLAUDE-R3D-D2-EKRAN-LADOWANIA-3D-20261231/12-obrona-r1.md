STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (D2-17)
GOAL: Od otwarcia okna 3D do pierwszej klatki sesji gracz widzi to, co w web widzi podczas ładowania (mapLoadingOverlay.ts), a nie pusty albo nieokreślony obraz okna.
ZMIANY/COMMIT: 04372ef011133c369aef600a2dc6385ab067650c na gałęzi claude-wip/d2-ladowanie (nad ee5e34262b). Pliki (allowlista): src-tauri/frontend-v2/public/map3d/index.html (marker i18n w linii 33), src-tauri/src/gpu3d/runtime.rs (test: przemianowany na first_frame_hook_runs_once_when_called, asercja w linii 1864, komentarz o niepokrytym wywołaniu), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/tabela.md (statusy i blokady). Kod wywołania (runtime.rs:1710, mod.rs, hide_loading_panel) bez zmian. Nie dotknięto gra/, rust-port/, .github/, lib.rs, scene.rs, siege_tests.rs, testdata/. Raporty 10 i 11 pozostają niezacommitowane (jak w rundzie 1).

ODPOWIEDZI NA ZARZUTY EVALUATORA (runda 1):

1. PRZYJMUJĘ — zarzut trafny. Statusy wierszy 1, 3, 6, 7, 9, 10, 12 w tabela.md zmienione na „NIE ZWERYFIKOWANO — ryzyko: pod powierzchnią wgpu”. Usunięto stwierdzenia „nakładka zasłania” jako fakt (tabela.md, sekcja PRZED/PO, wiersz 12 i wiersz 30 tabeli). Dodano BLOKADĘ widoczności w sekcji Zastrzeżenia z odwołaniem do mod.rs:1-18 (spike RR-T1: HTML nie był widoczny nad wgpu). Dowodu natywnego nie podajemy: zakaz uruchamiania aplikacji Tauri z dispatchu. Dowód: `git show 04372ef0:dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/tabela.md`, wiersz 19: „NIE ZWERYFIKOWANO — ryzyko: pod powierzchnią wgpu”.

2. PRZYJMUJĘ (wariant: jawne przyznanie niespełnienia i eskalacja). Test nie testuje wywołania w pętli; nie wydzielano decyzji „klatka sesji” z pętli, bo wymagałoby to przebudowy pętli renderu, której nie da się zweryfikować bez GPU. Zamiast tego: test przemianowany na first_frame_hook_runs_once_when_called (runtime.rs:1842), z komentarzem: „The call site in `thread_main` needs a GPU loop and is NOT covered: removing it breaks no test.” W tabela.md, Zastrzeżenia: „Kryterium 2 z dispatchu NIE JEST SPEŁNIONE w części »test na prawdziwej ścieżce pętli«; eskalacja do właściciela”. Wiersz 28 oznaczony jako NIE ZWERYFIKOWANO. Kryterium 2 pozostaje niespełnione do decyzji właściciela.

3. DO DECYZJI CZŁOWIEKA — zarzut dotyczy intencji: czy tryb load („Wczytywanie zapisu”, linia meta, postęp fazowy) i stan błędu („Spróbuj ponownie”) mają wejść w D2-17. Stan faktyczny potwierdzony: index.html:32 ma na sztywno „Tworzenie świata”; web wybiera tytuł wg trybu (mapLoadingOverlay.ts:172-188) i pokazuje błąd z „Spróbuj ponownie” (:237-252). Nie zaimplementowano, bo okno 3D nie ma sygnału trybu ani błędu, a jego źródło (stan gry) leży po stronie rust-port/, poza allowlistą tematu. Błędy GPU to poz. 18/86 (osobne tematy). Wiersze 4, 5, 8, 11 tabeli: BRAK W PORCIE, BLOKADA w Zastrzeżeniach. Decyzja: w D2-17 czy osobne ID.

4. PRZYJMUJĘ — zarzut trafny. Dopisano `<!-- i18n-allow: web copy mlo-phase-start (locales/pl/ui-panels.ftl), page is static and has no i18n -->` w linii 33 index.html, w tej samej linii co „Przygotowanie…”. Dowód: `grep -n "i18n-allow" src-tauri/frontend-v2/public/map3d/index.html` zwraca linie 32, 33, 34, 48. Bramka `node tools/i18n/check-new-code-en.mjs --base aaf2a4626157f954a0d7cc0e1433c4363a0e5d79 --head HEAD`: „new-code-en: 0 hit(s); 0 warning(s); 64 in-scope added line(s) in 2 file(s) checked”, EXIT=0. Uwaga: ta bramka nie skanuje index.html, więc marker sprawdzono ręcznie.

5. PRZYJMUJĘ — zarzut trafny. Dodano asercję `assert!(none.is_none(), "an absent hook stays absent");` (runtime.rs:1864) po wywołaniu z hookiem None.

TESTY (worktree d2-17, RUSTUP_TOOLCHAIN=1.100.1, flock cargo.lock, timeout):
- `cargo test --features gpu3d --lib first_frame`: „test result: ok. 2 passed; 0 failed; 412 filtered out”, EXIT=0. Log: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/test-r1-defense.log
- `cargo clippy --features gpu3d --lib --tests -- -D warnings`: EXIT=0. Log: .../clippy-r1-defense.log
- `cargo fmt --check` (manifest src-tauri): EXIT=0. Log: .../fmt-r1.log
- `git diff --check` (staged i unstaged) i `git diff --check aaf2a46..HEAD`: EXIT=0.
- i18n: `node tools/i18n/check-new-code-en.mjs` (patrz pkt 4): EXIT=0.
- NIEPRZEPROWADZONE w tej rundzie: pełny `cargo test --features gpu3d --lib` (zielony w rundzie 1: 400 passed), bridge_contract (lib.rs nietknięty), npm run check/typecheck/harness:i18n (zmiana w index.html to tylko komentarz i atrybut; zmiana HTML nie była ponownie sprawdzana przez harness), tools/bramki-przed-push.mjs, gpu3d-lokalnie (Mesa lavapipe), harness mapa-duza i newgame (Playwright). Status: NIESPRAWDZONE lokalnie, zostają dla CI.
- Okno natywne i Windows: NIE_ZMIERZONO.
- Sprzątanie: .target usunięto po bramkach. Worktree nie usunięto.

BLOKADY:
- Widoczność nakładki nad powierzchnią wgpu: NIE ZWERYFIKOWANO (zakaz natywnego uruchomienia; spike RR-T1, mod.rs:1-18).
- Kryterium 2 (test wywołania w pętli): NIE SPEŁNIONE, eskalacja do właściciela.
- Tryb load, meta, postęp fazowy, stan błędu: BRAK W PORCIE, decyzja właściciela (pkt 3).
- Napisy EN i wybór języka: nie zrobione.
- Kolor panelu przybliżony (brak tokenów marki w oknie 3D).

RUNDY: 2/10 (runda 1: FAIL przez Evaluatora; ta runda: obrona)
NASTĘPNY KROK: Evaluator r2 ponownie czyta commit 04372ef0 i tabela.md. Przed READY_FOR_DEPLOY: decyzja właściciela w pkt 2 i pkt 3 oraz bramki długie w CI.
DEPLOY/PUSH: NIE WYKONANO

Uwagi procesowe:
- Stopka commita: system prompt nakazuje trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`, dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano wiersz z systemu, zgodnie z rundą 1. Claude-Session bez zmian.
- Nie uruchamiano tools/bramki-przed-push.mjs (w rundzie 1 jego plan liczył niezacommitowane pliki jako zmiany).
