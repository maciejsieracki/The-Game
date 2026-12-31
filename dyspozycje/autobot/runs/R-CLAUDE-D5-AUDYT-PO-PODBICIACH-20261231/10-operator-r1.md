STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-AUDYT-PO-PODBICIACH-20261231
GOAL: Poz. 148 — po tematach DEP-* powtórzyć audyt podatności (npm audit dla package-lock poza gra*/, cargo audit / porównanie z advisory-db dla Cargo.lock) i wskazać, co zostało. Bez zmian kodu.
BAZA: 6d91bd9568 (worktree HEAD 3e3dcabde5 różni się tylko o 00-dispatch.md; wszystkie lockfile'e identyczne z bazą)
ZMIANY/COMMIT: tylko ten raport (dyspozycje/autobot/runs/R-CLAUDE-D5-AUDYT-PO-PODBICIACH-20261231/10-operator-r1.md). Zero zmian w kodzie, gra/ nietknięte.

## Narzędzia i zakres
- npm audit: `npm audit --package-lock-only --json` w src-tauri/frontend-v2 (jedyny tracked package-lock.json poza gra*/).
- cargo audit 0.23.0 (zainstalowany z crates.io), `--no-fetch`, baza ~/.cargo/advisory-db (commit 3231c62, 2026-12-30). Obejmuje 8 tracked Cargo.lock: rust-port/{client,engine,i18n,renderer,renderer/tools/web_compare/engine_inputs,spike-gpu-embed,view-model}, src-tauri.
- Gałęzie -fc: sprawdzone wszystkie zdalne `-fc$` i `/fc$` (1116 nazw wzorca, 508 z commitami w lockfile spoza bazy).

## K1 — tabela: lock -> zgłoszenie -> wersja -> poprawka

| Lock | Zgłoszenie | Pakiet / wersja | Poprawka | Status |
|---|---|---|---|---|
| src-tauri/frontend-v2/package-lock.json | GHSA-wp8c-jm64-5g84 (parse5, DoS, high, CVSS 7.5) | parse5 8.0.1 (dev, przez jsdom 29.1.1 -> `^8.0.1`) | parse5 >= 8.1.1 (lock-only: `npm update parse5`, mieści się w `^8.0.1`) | OTWARTE, high |
| src-tauri/Cargo.lock, rust-port/spike-gpu-embed/Cargo.lock | RUSTSEC-2026-0386 (tokio, unsound, I/O safety) | tokio 1.53.1 | tokio >= 1.53.3 (lub 1.51.6 <1.52.0) | OTWARTE, warning unsound (nie vuln) |
| src-tauri/Cargo.lock, rust-port/spike-gpu-embed/Cargo.lock | RUSTSEC-2026-0717 (tao, unsound) | tao 0.35.3 | tao >= 0.37.2 | OTWARTE — zależność stosu Tauri; poprawka wymaga podbicia Tauri, nie samego locka |
| src-tauri/Cargo.lock, rust-port/spike-gpu-embed/Cargo.lock | RUSTSEC-2024-0429 (glib, unsound) | glib 0.18.5 | glib >= 0.20.0 | OTWARTE — przypięte przez gtk/Tauri na Linux, jw. |
| src-tauri/Cargo.lock, rust-port/spike-gpu-embed/Cargo.lock | RUSTSEC-2026-0543 (chrono, unmaintained) | chrono 0.4.45 | brak wersji (patched = []) | brak poprawki |
| src-tauri/Cargo.lock, rust-port/spike-gpu-embed/Cargo.lock | RUSTSEC-2024-0370 (proc-macro-error) oraz RUSTSEC-2025-0075/0080/0081/0098/0100 (unic-*) | proc-macro-error 1.0.4, unic-* 0.9.0 | brak (unmaintained) | brak poprawki, zależności pośrednie |
| rust-port/client, rust-port/renderer, src-tauri | RUSTSEC-2026-0206 (rustybuzz), RUSTSEC-2026-0192 (ttf-parser) — unmaintained | rustybuzz 0.20.1, ttf-parser 0.25.1 | brak (patched = []) | brak poprawki |
| wszystkie Cargo.lock | yanked: serde/serde_core/serde_derive 1.0.229, pin-project-lite 0.2.17, owned_ttf_parser 0.25.1, field-offset 0.3.6 | jw. | podbicie wersji (nie zgłoszenie bezpieczeństwa) | OTWARTE, low |

cargo audit: 0 podatności (vulnerabilities.count = 0) we wszystkich 8 lockfile'ach; pozostają wyłącznie warnings wymienione wyżej. npm audit: 1 podatność (high), 0 critical/moderate/low.

## K2 — stan na SHA bazy; co tylko na gałęziach -fc
- Zamknięte już w bazie (nie wymagają działań): tokio/cookie/url/serde_json podbite przez commity 49520d67f2 (RUSTSEC-2026-0384/0594/0592) i 6ea9cc8f39 (serde_json, RUSTSEC-2026-0649/0650/0659); rust-port/renderer ma tokio 1.54.1 (>= 1.53.3, bez warningu).
- Rozjazd: rust-port/renderer (tokio 1.54.1) vs src-tauri i spike-gpu-embed (tokio 1.53.1). Podbicie src-tauri do >= 1.53.3 domknęłoby ostrzeżenie.
- Tylko na gałęziach -fc: NIE znaleziono poprawki żadnego zgłoszenia z tabeli. Sprawdzone na wszystkich 694 zdalnych gałęziach `-fc$|/fc$` z src-tauri/Cargo.lock: tokio = 1.53.1, tao = 0.35.3, glib = 0.18.5 we wszystkich. Na gałęziach -fc package-lock frontendu ma parse5 8.0.1 (brak wersji >= 8.1.1 na żadnej sprawdzonej gałęzi `-fc`).
- 508 gałęzi -fc ma commity lockfile spoza bazy; ich zmiany lockfile nie zawierają wymienionych poprawek bezpieczeństwa (poza wpisami już obecnymi w bazie).

## K3 — diff check
- `git diff --check` w worktree: OK (bez wyjścia). `git status`: tylko raport tego tematu.

## TESTY (pomiar przed/po)
- Brak zmian kodu, więc brak pomiaru „po” w sensie regresji i brak porównania czasów; nie uruchamiano npm ci, cargo build ani aplikacji Tauri (zgodnie z dispatchem).
- Bramki: npm audit exit=1 (1 high, oczekiwane przy otwartym zgłoszeniu); cargo audit exit=0 na wszystkich 8 lockfile'ach.
- Wyniki surowe: /tmp/claude-0/s/978716030049/scratchpad/audyt2-npm.json oraz /tmp/claude-0/s/978716030049/scratchpad/audyt2-out/*.json.
- Prywatny CARGO_TARGET_DIR (wt-audyt2/.target) usunięty po bramkach; cargo-audit zainstalowany w /tmp/claude-0/s/978716030049/scratchpad/cargo-audit-bin.

## BLOKADY
- Brak blokad procesowych. Poprawki otwarte (nie wykonywane w tym temacie, bo zadanie to audyt bez zmian kodu):
  1. parse5 >= 8.1.1 w src-tauri/frontend-v2/package-lock.json (high, najpilniejsze; lock-only, w zakresie jsdom).
  2. tokio >= 1.53.3 w src-tauri/Cargo.lock i rust-port/spike-gpu-embed/Cargo.lock (unsound; ujednolicić z renderer 1.54.1).
  3. tao/glib — zależne od podbicia stosu Tauri/gtk; wymaga osobnego tematu.
  4. yanked serde 1.0.229 i powiązane — podbicie wersji.
- Brak poprawek dla chrono, rustybuzz, ttf-parser, proc-macro-error, unic-* (unmaintained, patched = []).

## RUNDY
1/10 (ostatni werdykt: brak — pierwsza runda)

## NASTĘPNY KROK
Owner decyduje, czy otwierać osobne tematy: (a) parse5 w frontend-v2 (lock-only), (b) tokio 1.53.3 w src-tauri i spike, (c) Tauri/gtk dla tao/glib. Każdy temat z własnym pełnym ID, allowlistą i bramką. Ten temat: commit raportu, bez merge/push.

DEPLOY/PUSH: NIE WYKONANO
