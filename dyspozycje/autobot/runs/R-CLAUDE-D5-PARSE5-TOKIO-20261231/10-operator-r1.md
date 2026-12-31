STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PARSE5-TOKIO-20261231
GOAL: Poz. 160 / 134a oraz wynik audytu 148: (1) parse5 >=8.1.1 w src-tauri/frontend-v2/package-lock.json (entities 9, łańcuch dev-only przez jsdom); (2) tokio >=1.53.3 w src-tauri/Cargo.lock i rust-port/spike-gpu-embed/Cargo.lock (RUSTSEC-2026-0386). Bez zmian manifestów i gra/.
ZMIANY/COMMIT: allowlista (3 pliki lock + katalog runu). Baza 0d5dbe1a0d, gałąź claude-wip/d5-p5, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-p5. Commit: SHA w polu commit (StructuredOutput).
  - src-tauri/frontend-v2/package-lock.json: parse5 8.0.1 -> 8.1.1 (entities ^8.0.0 -> ^9.0.0), entities 8.1.0 -> 9.0.0. Zmiana wyłącznie tych trzech wpisów (14 linii). package.json bez zmian.
  - src-tauri/Cargo.lock: tokio 1.53.1 -> 1.53.3 (checksum ce3335fa...). Tylko blok tokio (4 linie).
  - rust-port/spike-gpu-embed/Cargo.lock: tokio 1.53.1 -> 1.53.3 (ten sam checksum). Tylko blok tokio (4 linie).
  - Uwaga procesowa: pierwsza próba `cargo update -p tokio --precise` przepisała też windows-sys (dirs-sys 0.61.2 -> 0.59.0) i podniosła format lock do v4 w src-tauri/Cargo.lock. Cofnięte przez przywrócenie oryginalnych lock i podmianę wyłącznie bloku tokio. Finalny diff jest minimalny.
TESTY:
  PRZED (baza):
    - npm audit (frontend-v2): 1 high (parse5 7.0.0-8.1.0, dev-only, przez jsdom).
    - tokio 1.53.1 < 1.53.3: według advisory RUSTSEC-2026-0386 (patched >=1.53.3) podatne.
    - harness DOM (node tools/dom-harness/run.mjs --pin-dir <pin 07d2fbd72>): exit 1, dom-harness pin=edb8fb56 modułów=15 przypadków=3865 różnic=4 (formatCaughtError null/undefined, showLoadGameDialog pusto/3 sloty). Ta sama wartość na bazie.
  PO (po zmianach):
    - npm audit: 0 zgłoszeń (info/low/moderate/high/critical = 0). npm ls: jsdom@29.1.1 -> parse5@8.1.1 -> entities@9.0.0.
    - cargo audit: NIEZAINSTALOWANY w tym środowisku (brak binarki cargo-audit; `cargo audit` zwraca "no such command"). Zastępcza weryfikacja: lokalna baza ~/.cargo/advisory-db, crates/tokio/RUSTSEC-2026-0386.md, patched >=1.53.3; oba locki mają tokio 1.53.3. Pełny `cargo audit` NIE WYKONANO.
    - npm ci (frontend-v2): OK.
    - npm run typecheck (tsc --noEmit): rc=0.
    - npm run test:i18n: rc=0.
    - npm run check (łącznie z verify-port-completeness): rc=0.
    - npm run harness:newgame: rc=0, oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0.
    - npm run harness (pin 07d2fbd72 wyeksportowany przez git archive do scratchpad, poza worktree): rc=1, wynik IDENTYCZNY z bazą (4 różnice, te same przypadki, jsdomErrors=0). Różnice istnieją przed zmianą, więc nie są regresją tematu. Dokładny diff logów z bazą: tylko pusta linia końcowa.
    - cargo metadata --locked: rc=0 dla src-tauri i spike (locki spójne).
    - cargo test --locked (src-tauri): rc=0, 426 passed, 0 failed, 14 ignored (~800 s; testy gpu3d są wolne na współdzielonej maszynie).
    - cargo clippy --locked --all-targets -- -D warnings (src-tauri): rc=0.
    - cargo test --locked (rust-port/spike-gpu-embed): rc=0, 42 passed, 0 failed.
    - node tools/cargo-locked-check.mjs: rc=0, workflow=14 komend-cargo=66 Cargo.lock=8 naruszeń=0.
    - git diff --check: OK.
  Pomiary czasu: harness:newgame wall 82 s (user 21 s); pozostałe bramki frontendu: typecheck 7 s, check 20 s. Pomiar PRZED dla czasów cargo nie był wykonywany (bazowe buildy Rust nie były robione).
BLOKADY: brak blokad technicznych. Jedyna luka: pełny `cargo audit` (brak narzędzia w środowisku); pokryte weryfikacją z lokalnej bazy advisory.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (weryfikacja diffu locków, bramek i weryfikacji RUSTSEC bez cargo-audit), następnie Final Control. Integracja i merge po Final Control, nie przez Operatora.
DEPLOY/PUSH: NIE WYKONANO
