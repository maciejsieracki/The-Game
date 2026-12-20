# Dispatch — R-CLAUDE-CIV3-NOWA-GRA-20261220 · Evaluator + Final Control (runda 1/5)

Zlecenie właściciela 2026-12-20: „Evaluator i FC poprawki”.
Modele: Evaluator = SONNET, Final Control = SONNET (zasada modeli; brak pracy Operatora w tej rundzie — Operatorem był orkiestrator, próba już wykonana).

GOAL: niezależnie potwierdzić albo odrzucić commit `03cefde51` (poprawka `epochId` w `src-tauri/frontend-v2/src/main.ts:192` + wyrównanie `src-tauri/Cargo.lock`) na kandydacie `ebaae9e22` (tree 078e6c5f…) oraz zgodność dowodów w tym katalogu z kryterium: dokładnie jedno CreateSession, ta sama instancja w odpowiedzi, mapie i pierwszej ramce.

BAZA: gałąź `rust-port-wip/civ3-claude-20261220` = 74752a274; parent kodu 03cefde51; baza 49078c976.

Zakres Evaluatora (tylko odczyt kodu, świeży worktree poza repo):
1. Tree `ebaae9e22^{tree}` = 078e6c5f8b3d2777361b9d504c908a04427c3889; diff 03cefde51 dotyka wyłącznie main.ts i Cargo.lock.
2. Poprawka semantycznie poprawna (typy NewGameFlowQueryInput / dostawca w controller/newGameQueries.ts), brak efektów ubocznych; `tsc --noEmit` — liczba błędów przed/po (oczekiwane 23 → 22, żaden nowy).
3. `vite build` rc; `cargo build --locked` (dev) rc i ostrzeżenia; `cargo metadata --locked` działa; zmiany wersji w locku zgodne z `rust-port/client/Cargo.lock` (wyjątki: arrayvec, smallvec — uzasadnić albo zgłosić).
4. Dowody: SHA256SUMS.txt zgodne; ipc.json zawiera dokładnie 1 create_session, 1 render_session, sessionGeneration identyczne w odpowiedzi/argumencie/snapshot; RAPORT.md nie twierdzi niczego ponad dowody.
ZAKAZ: uruchamiania natywnej aplikacji / nowej próby „Nowa gra” (zgoda właściciela była na jedną), zmian w `gra/`, commitów, pushy, merge, PR.

Final Control: weryfikuje raport Evaluatora punkt po punkcie na faktycznym stanie gałęzi (powtarza co najmniej p.1, p.2 tsc, p.4), werdykt PASS / PASS-WITH-NOTES / FAIL.

Raporty: `10-evaluator.md`, `20-final-control.md` (kontrakt raportu z CLAUDE.md). Zapis i push wykonuje orkiestrator.
CARGO_TARGET_DIR: /tmp/claude-0/s/652261097068/civ3-target (współdzielony cache), CARGO_INCREMENTAL=0.
