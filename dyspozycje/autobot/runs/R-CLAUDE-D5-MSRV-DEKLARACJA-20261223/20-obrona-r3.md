# 20-obrona-r3 — R-CLAUDE-D5-MSRV-DEKLARACJA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MSRV-DEKLARACJA-20261223
GOAL: Każdy crate deklaruje najniższą wersję Rust, na której naprawdę się buduje, i CI wykrywa, gdy kod zacznie wymagać nowszej. Runda 3: odpowiedź na 5 zarzutów Evaluatora (19-evaluator-r3.md) i poprawki komentarzy w allowliście R3.
BAZA RUNDY: bd2a3113149685c1e55cddcbae15b3ce8a5b02e1 (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-msrv, gałąź claude-wip/d5-msrv).
COMMIT KODU RUNDY 3 (obrona): a29c00e93 (rust-port/renderer/Cargo.toml, src-tauri/Cargo.toml).
COMMIT NINIEJSZEGO RAPORTU: ostatni commit gałęzi (dodaje wyłącznie ten plik).

## ZMIANY/COMMIT

- a29c00e93: tylko komentarze i sekcje `[lints.rust]` w dwóch Cargo.toml (allowlista R3). Zero zmian w kodzie Rust, Cargo.lock, workflow i gra/.
  - rust-port/renderer/Cargo.toml:21-34 (zarzut 1, 3)
  - src-tauri/Cargo.toml:41-53 (zarzut 1, 3)
- Ten raport: dyspozycje/autobot/runs/R-CLAUDE-D5-MSRV-DEKLARACJA-20261223/20-obrona-r3.md.
- Nie dodano do commitu: 19-evaluator-r3.md (untracked, należy do Evaluatora), src-tauri/frontend-v2/dist (tymczasowy, usunięty), .target (usunięty).
- Poza allowlistą R3 nic nie zmieniono (zarzut 2).

## ODPOWIEDZI NA ZARZUTY

Odpowiedzi w porządku numerów zarzutów Evaluatora.

1. PRZYJMUJĘ — komentarze podają konfigurację, dla której zmierzono liczbę miejsc.
   - Pomiar (clippy 1.100.1, `cargo +1.100.1 clippy --locked ... -- -W clippy::chunks_exact_to_as_chunks`, wynik nadpisuje `allow` z manifestu):
     - renderer, lib (domyślne cechy): 23 unikalne miejsca (`generated 23 warnings`), log: clippy-renderer-lib.txt w scratchpad;
     - renderer, `--all-targets`: 49 unikalnych miejsc (50 linii ostrzeżeń, 1 duplikat między targetami);
     - src-tauri, lib (domyślne cechy): 2 miejsca;
     - src-tauri, `--features gpu3d --all-targets`: 34 unikalne miejsca.
   - Poprawka, renderer/Cargo.toml:22-24: „Count with clippy 1.100.1: 23 places in the default lib build (49 with --all-targets).”
   - Poprawka, src-tauri/Cargo.toml:41-44: „Count with clippy 1.100.1: 34 places with `--features gpu3d --all-targets` (2 in the default lib build).”
   - Dowód: `git show a29c00e93 -- rust-port/renderer/Cargo.toml src-tauri/Cargo.toml`.

2. DO DECYZJI CZŁOWIEKA — zarzut trafny co do faktu, ale poprawka wykracza poza allowlistę R3, więc nie została wykonana w tej rundzie.
   - Fakt potwierdzony: rust-port/client/.cargo/config.toml:3, rust-port/renderer/.cargo/config.toml:3, rust-port/spike-gpu-embed/.cargo/config.toml:3 mówią „(1.87) from Cargo.toml”, a rust-version to 1.88 (renderer/Cargo.toml:4, src-tauri/Cargo.toml:4, `tools/msrv-spojnosc.mjs` OK, 8 crate'ów na 1.88).
   - Dispatch R3 ogranicza zmiany do allowlisty; te pliki na niej nie są.
   - Decyzja do orkiestratora: osobny temat (zalecenie Evaluatora) albo rozszerzenie allowlisty R3 o trzy pliki `.cargo/config.toml`.
   - Historyczne „1.87.0” w rust-port/renderer/Cargo.toml:55 (`Both build on rustc 1.87.0 (P4-29 §2)`) i :67 (`1.87.0 (P4-30 §2)`) to zapisy pomiarów zależności, nie deklaracja crate'a. Nie zostały ponownie zweryfikowane w tej rundzie (wymagałoby osobnego buildu na 1.87.0 poza zakresem); pozostają bez zmian.

3. PRZYJMUJĘ — zakres `unknown_lints` jest crate-wide, a zawężenie nie jest wykonalne w manifeście.
   - Cargo `[lints]` nie ma zakresu per-lint ani per-plik. Zawężenie wymagałoby `#[allow(unknown_lints)]` w plikach src (renderer, src-tauri), czyli poza allowlistą R3.
   - Potrzeba wyciszenia potwierdzona w scratchpadzie (test w osobnym crate, 2 próbki): na `cargo +stable` (1.97.0) bez `unknown_lints = "allow"` pojawia się `warning[E0602]: unknown lint: clippy::chunks_exact_to_as_chunks`; z allow — 0 ostrzeżeń; na 1.100.1 bez allow — 0 ostrzeżeń.
   - Poprawka: renderer/Cargo.toml:27-34 i src-tauri/Cargo.toml:47-53 — komentarz nad `unknown_lints` mówi wprost, że wyciszenie jest crate-wide, dlaczego jest potrzebne (clippy 1.97 jako domyślny stable w kontenerze) i czego wymagałoby zawężenie.

4. DO DECYZJI CZŁOWIEKA — konflikt dwóch instrukcji, którego wytwór sam nie rozstrzyga.
   - Fakt potwierdzony: bd2a31131 ma w stopce oba wiersze: `Co-Authored-By: Claude <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS` (`git log -1 --format=%B bd2a31131`).
   - Dispatch D5 (00-dispatch.md, dopisek D5, punkt D5): „Nowe commity wyłącznie z Co-Authored-By”.
   - Zlecenie rundy 3 (oraz zasada atrybucji sesji) wymaga obu wierszy w tej kolejności; commity tej obrony (a29c00e93 i commit raportu) mają oba wiersze, zgodnie ze zleceniem rundy 3.
   - Jeśli rozstrzygnięcie brzmi „wyłącznie Co-Authored-By”, commity obrony trzeba wykonać ponownie przed FC. Istniejących commitów nie przepisujemy (D5).

5. DO DECYZJI CZŁOWIEKA (orkiestrator/FC) — fakt potwierdzony, decyzja procesowa, nie poprawka kodu.
   - `git diff --name-only 570ff363 bd2a31131`: 152 pliki, 65 poza dyspozycje/ (zgodnie z ustaleniem Evaluatora).
   - `git diff --name-only f582caab4 bd2a31131`: 25 plików, 7 w dyspozycje/, 18 poza nią, wszystkie w allowliście (lista: .github/workflows/msrv.yml, .github/workflows/rust-renderer.yml, rust-port/{client,engine,i18n,renderer,spike-gpu-embed,view-model}/Cargo.toml, rust-port/engine/src/bridge.rs, rust-port/renderer/tools/web_compare/engine_inputs/Cargo.toml, rust-port/view-model/tests/pin_vectors.rs, src-tauri/Cargo.lock, src-tauri/Cargo.toml, src-tauri/src/gpu3d/mod.rs, src-tauri/src/lib.rs, src-tauri/src/render_payload.rs, tools/msrv-spojnosc.mjs, tools/msrv-spojnosc.test.mjs).
   - Bramka `tools/i18n/check-new-code-en.mjs`: z bazą f582caab4 → 0 trafień (508 dodanych linii w 9 plikach; mode=error). Z bazą 570ff363 → 277 trafień, 25 przeniesionych, 47 plików (potwierdzenie wyniku Evaluatora).
   - Decyzja do orkiestratora/FC: oceniać zakres f582caab4..HEAD albo przepiąć temat na wip. Przepięcie gałęzi nie jest wykonywane przez Obronę.

## TESTY (commit a29c00e93 i stan drzewa; komendy i kody wyjścia)

- `cargo +1.100.1 metadata --locked --no-deps` w rust-port/renderer: exit 0; w src-tauri: exit 0 (manifesty po zmianie parsują się, Cargo.lock bez zmian).
- `node tools/msrv-spojnosc.mjs`: exit 0, „OK, 8 crates and 2 workflow files use MSRV 1.88”.
- `node --test tools/msrv-spojnosc.test.mjs`: 11/11 pass, 0 fail.
- `node tools/cargo-locked-check.mjs`: exit 0.
- `node tools/rust-lint-coverage.mjs`: exit 0, „razem: pokryte=7 wyjatki=1 brak=0 nieaktualne=0”.
- `git diff --check HEAD~1 HEAD`: exit 0; `git diff --check` na obu Cargo.toml: exit 0.
- `node tools/i18n/check-new-code-en.mjs --base f582caab4 --head HEAD --mode error`: „0 hit(s)”.
- Pomiar liczb miejsc (clippy 1.100.1), patrz zarzut 1; w tym samym przebiegu nie wystąpiły błędy kompilacji (`exit 0` w obu renderer, `exit 0` w obu src-tauri).
- Nie uruchamiano ponownie `cargo fmt` ani pełnego clippy `-D warnings` po zmianie: zmiany to wyłącznie komentarze w Cargo.toml, bez wpływu na kod Rust (liczby z pomiarów potwierdzone powyżej).
- Nie uruchamiano testów ani buildów na 1.88 po tej rundzie: w rundzie 3 nie zmieniono kodu Rust; bramki na 1.88 z bd2a31131 zostają jak w ustaleniach Evaluatora (`cargo +1.88.0 check` exit 0).
- Mutacja i CI nie były zakresem tej obrony.

Środowisko po bramkach: src-tauri/frontend-v2/dist (tymczasowy index.html) usunięty; katalog .target usunięty; worktree tematu zachowany.

## BLOKADY

- Zarzut 2 (pliki .cargo/config.toml poza allowlistą R3): nienaprawiony w tej rundzie, decyzja orkiestratora.
- Zarzut 4 (atrybucja): konflikt dispatch D5 z zleceniem rundy 3, decyzja właściciela.
- Zarzut 5 (zakres gałęzi): decyzja orkiestratora/FC, nie kod.
- Z poprzednich rund bez zmian: K7 (przebieg CI na gałęzi) NIE WYKONANO; Windows niezmierzony lokalnie; natywna aplikacja Tauri nie uruchamiana.

## RUNDY

3/5 (obrona rundy 3). Brak FAIL, brak BLOCK.

## NASTĘPNY KROK

Final Control r3: ocenić commit kodu a29c00e93 i commit raportu; rozstrzygnąć zarzuty 2, 4, 5 (decyzje wyżej) przed integracją.

## DEPLOY/PUSH: NIE WYKONANO
