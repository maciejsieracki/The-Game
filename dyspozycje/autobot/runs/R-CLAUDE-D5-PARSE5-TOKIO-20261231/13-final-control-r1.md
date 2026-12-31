# 13-final-control-r1 — R-CLAUDE-D5-PARSE5-TOKIO-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PARSE5-TOKIO-20261231
GOAL: Poz. 160 / 134a oraz wynik audytu 148: parse5 >= 8.1.1 w src-tauri/frontend-v2/package-lock.json (entities 9, dev-only przez jsdom), tokio >= 1.53.3 w src-tauri/Cargo.lock i rust-port/spike-gpu-embed/Cargo.lock (RUSTSEC-2026-0386).
ZMIANY/COMMIT: c823cea4fabd0c9dc4adc13d5d327580de416b64 (gałąź claude-wip/d5-p5), merge-base z 0d5dbe1a0d = 0d5dbe1a0d (baza BAZA zgodna z dispatchem).
Allowlista zachowana: `git diff --name-only 0d5dbe1a0d c823cea4fa` = 3 pliki lock + katalog runu `dyspozycje/autobot/runs/R-CLAUDE-D5-PARSE5-TOKIO-20261231/` (00, 10, 12). Zero zmian w `gra/`, zero zmian w manifestach (`*Cargo.toml`, `package.json`), zero zmian w src/ i tools/. `git diff --check 0d5dbe1a0d c823cea4fa` rc=0.
Diff locków: tokio 1.53.1 -> 1.53.3 (src-tauri i spike, checksum zmieniony); entities 8.1.0 -> 9.0.0 (jedyny wpis entities, zależność `parse5 8.1.1 -> entities ^9.0.0`); parse5 8.0.1 -> 8.1.1. Brak innych wpisów entities/parse5/tokio o starych wersjach.

## Tabela kryteriów końca (K1, K2, K3 z dispatchu)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: npm audit 0 zgłoszeń | `npm audit --package-lock-only --json` w src-tauri/frontend-v2 na c823cea4: `vulnerabilities: {}`, total 0. Dodatkowo `npm ci --ignore-scripts`: "found 0 vulnerabilities". | spełnione |
| K1b: cargo audit bez 0386 | Narzędzie cargo-audit nieobecne (brak binarki), nie uruchomiono bezpośrednio. Dowód zastępczy: advisory-db `crates/tokio/RUSTSEC-2026-0386.md` ma `patched = [">= 1.51.6, < 1.52.0", ">= 1.53.3"]`; oba locki: tokio 1.53.3 (`src-tauri/Cargo.lock:4094`, `rust-port/spike-gpu-embed/Cargo.lock:3739`); zero wpisów tokio 1.53.1; sha256 lokalnego `tokio-1.53.3.crate` = `ce3335fa71841cda333a58d7615b03901380ecf09d59b3296d21f8bbac0dde4e` = checksum w locku. | spełnione (dowód zastępczy, patrz pkt "Nie mierzalne wprost") |
| K2: tylko te pakiety i wymagane zależności w lockach | `git diff --stat 0d5dbe1a0d c823cea4fa`: 3 locki (+4/-4 Cargo x2, +7/-7 npm) plus run; diff locków zawiera wyłącznie wpisy tokio, entities, parse5. Brak zmian manifestów i gra/. | spełnione |
| K3a: `npm run typecheck` | rc=0 | spełnione |
| K3b: `npm run check` | rc=0 (verify-port-completeness: src=302, bez_wpisu=0) | spełnione |
| K3c: `npm run test:i18n` | rc=0 | spełnione |
| K3d: `npm run harness:i18n` | rc=0, "WYNIK: PASS" | spełnione |
| K3e: `npm run harness:newgame` | rc=0, oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0 | spełnione |
| K3f: `npx tsc -p tools/dom-harness/tsconfig.json` | rc=0 | spełnione |
| K3g: `node --test` (frontend-v2) | 874 testów: 873 ok, 1 not ok (#839 / #8: "locale-only files carry the narrow mark...", tools/i18n/locale-format.test.mjs:112, asercja na src/ui/perfReport.ts). Ta sama asercja NIE przechodzi na bazie 0d5dbe1a0d (worktree tymczasowy, node_modules współdzielone; wynik identyczny: "not ok 8", pass 7 / fail 1). Nie jest to regresja tego tematu. | spełnione poza pre-existing (patrz NOTE 2) |
| K3h: `cargo test --locked` src-tauri | rc=0, `test result: ok. 426 passed; 0 failed; 14 ignored` (958 s) | spełnione |
| K3i: `cargo clippy --locked --all-targets` src-tauri | rc=0 | spełnione |
| K3j: cargo-locked-check (spike) | `cargo metadata --locked --offline` w rust-port/spike-gpu-embed: rc=0 (spójność locka) | spełnione częściowo (patrz "Nie mierzalne") |
| K3k: `git diff --check` | rc=0 | spełnione |

### Nie mierzalne wprost (z powodem)
- cargo audit bez 0386 (K1b): binarka cargo-audit nie jest zainstalowana w środowisku; zmierzono dowodem zastępczym (advisory-db + checksum + brak 1.53.1), nie samym narzędziem.
- `cargo test --locked` i `cargo clippy --locked` dla rust-port/spike-gpu-embed: nie uruchomione przez FC (koszt kilkuset sekund kompilacji zależności spike, a zmiana w spike to jedna linia locka tokio 1.53.1 -> 1.53.3). Zmierzona jest tylko spójność locka (`cargo metadata --locked`, rc=0).
- `npm run harness` (DOM, pin 07d2fbd72) i `harness:cargo` poza listą K3 dispatchu: nie uruchomiono (patrz zarzut 2).

## Odpowiedzi na zarzuty

Zarzut 1 (cargo audit niewykonany, dowód zastępczy): **ODDAL**. Dowód zastępczy sprawdzony samodzielnie i spójny: patched >= 1.53.3 dla tokio, oba locki na 1.53.3, brak 1.53.1, checksum zgodny z lokalnym crate. Zastrzeżenie: nie jest to uruchomienie cargo-audit. Nie blokuje integracji; można dopiąć przy okazji pełnym `cargo audit` poza tym tematem.

Zarzut 2 (npm run harness rc=1, przedistniejące): **ODDAL**. Harness DOM nie należy do K3 dispatchu i nie został przeze mnie powtórzony, więc nie potwierdzam jego wyniku osobno. Zmiana obejmuje tylko locki i nie zmienia źródeł ani narzędzi uruchamianych przez harness. Wynik zgłoszony jako identyczny na bazie 0d5dbe1a0d (wg operatora) jest zgodny z tym, co zmierzyłem dla innej bramki (node --test #839), która na bazie też jest czerwona. Nie jest to regresja. Odnotowane w NOTE 2.

Zarzut 3 (cargo test/clippy nie powtórzone przez Evaluatora): **ODDAL**. Powtórzyłem src-tauri: `cargo test --locked` 426 passed, 0 failed, rc=0; `cargo clippy --locked --all-targets` rc=0. Spike: tylko `cargo metadata --locked`, bez testów (patrz "Nie mierzalne").

## Ustalenia niezależne (FC)

- NOTE 1 (informacyjnie, nie blokuje): `node --test` w frontend-v2 ma jeden czerwony test (#839, locale-format.test.mjs:112 na src/ui/perfReport.ts). Identyczny wynik na bazie 0d5dbe1a0d, więc pre-existing. Dyspozycja nie wymienia go w ustaleniach operatora. Warto to odnotować w rejestrze jako dług przed READY_FOR_DEPLOY, bo bramka `node --test` nie jest zielona ani na bazie, ani tutaj.
- NOTE 2: wpisy entities/parse5 w package-lock.json są dev-only (`"dev": true`), zgodnie z GOAL.

## Sprzątanie
Worktree tymczasowy FC (c823cea4) i worktree bazowy (0d5dbe1a0d) usunięte; prywatny CARGO_TARGET_DIR usunięty; node_modules w worktree FC usunięte razem z worktree. Nie pushowano, nie mergowano, nie tworzono PR, nie zmieniano gra/.

## RUNDY
1/10. Brak ustaleń wymagających poprawki przed integracją: defenseNeeded = false.

## BLOKADY
Brak blokad tematu. Pre-existing: node --test #839 (poza tym tematem).

## NASTĘPNY KROK
Orkiestrator: integracja gałęzi claude-wip/d5-p5 zgodnie z obiegiem po FC (READY_FOR_DEPLOY wystawia orkiestrator po integracji). Odnotować pre-existing czerwony test #839 jako osobny dług.

DEPLOY/PUSH: NIE WYKONANO
