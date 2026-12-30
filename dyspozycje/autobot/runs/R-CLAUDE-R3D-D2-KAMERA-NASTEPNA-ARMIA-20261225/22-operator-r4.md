# OPERATOR, runda 4/5

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225
GOAL: Po marszu, który wyczerpał ruch, i po wyprodukowaniu jednostki okno 3D samo zaznacza właściwą armię i przenosi do niej kamerę dokładnie wtedy, gdy robi to web. Cel tej rundy: `next-army.json` w rejestrze danych testów, `testdata-gen-testy` zielone na scaleniu z wip.

## ZMIANY/COMMIT

- `d344a57911613fd7ef9dcf1fcc036ebd653f5016`: scalenie `--no-ff` z lokalnym `origin/rust-port-wip/civ3-claude-20261220` @ `8bd0738bcf271b90b68b0efbdf8f99ab7a1793e3`. Bez konfliktu (`git show --remerge-diff` pusty). Istniejące commity nieprzepisane.
- `3a85a53c9726b03bd0787144fb971daf5c966d80`: jeden wiersz w sekcji `manual` pliku `src-tauri/frontend-v2/tools/testdata-gen.registry.json`:
  `{ "file": "next-army.json", "reason": "No generator and no writer in the repository. Played on the real engine and window by gpu3d/arrival.rs; read by main.nextArmy.test.mjs." }`
- Stan faktyczny pliku: nie ma generatora ani zapisu z testu (w `gpu3d/arrival.rs` brak `_WRITE` i `env::var`, jest tylko `include_str!`). Odgrywa go `arrival.rs` (`a_finished_march_names_its_unit_once`), czyta go też `main.nextArmy.test.mjs`.
- Kodu gry i testu rejestru nie zmieniałem.
- Ten raport jest w osobnym, ostatnim commicie (tylko runs tematu).

## TESTY

Na scalonym drzewie z wpisem (`3a85a53c97`), `RUSTUP_TOOLCHAIN=1.100.1`, każde polecenie cargo pod wspólną blokadą.

| Bramka | Wynik |
|---|---|
| `testdata-gen.test.mjs` przed wpisem (`d344a57911`) | czerwony, kod 1: 14 testów, 9 zielonych, 1 czerwony („next-army.json: must be the output of exactly one generator or a manual entry (0 found)”), 4 pominięte |
| `testdata-gen.test.mjs` z wpisem | zielony, kod 0: 14 testów, 10 zielonych, 0 czerwonych, 4 pominięte (tryby external i excluded z rejestru) |
| `node tools/bramki-przed-push.mjs` (baza `8bd0738bc`) | kod 0: `git-diff-check`, `i18n-kod-en`, `frontend-v2-szybkie` (typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate), `frontend-v2-newgame-rust-path`, `frontend-ci-sciezki-testy`, `testdata-gen-testy` zielone |
| `cargo test --features gpu3d --lib` | 366 zielonych, 0 czerwonych, 11 pominiętych (liczby jak w Final Control r3) |
| `cargo clippy --features gpu3d --all-targets -- -D warnings` | kod 0 |
| `cargo clippy --all-targets -- -D warnings` | kod 0 |
| `cargo fmt --check` | kod 0 |
| front `node --test $(find src tools -name '*.test.mjs')` | 818 testów, 813 zielonych, 0 czerwonych, 5 pominiętych |
| KOD-EN, baza `479f0269ed` i baza wip `8bd0738bcf` | kod 0, 0 trafień; 2 ostrzeżenia o ID tematu w komentarzach (nieblokujące, znane z r3) |
| `git diff --check` względem wip | kod 0 |
| `git merge-tree --write-tree HEAD` wip `8bd0738bcf` | kod 0, bez konfliktu |

Testy: żaden nie usunięty ani nie osłabiony; runda nie dotyka plików testów ani kodu.

Nie uruchamiałem: `bridge_contract` (temat nie zmienia `lib.rs`), kontraktu mostu w JS i części tylko-CI (Windows, MSRV, Tauri gpu3d, harnessy z Chromium). Natywna aplikacja: NIE_ZMIERZONO (zakaz z dispatchu).

`CARGO_TARGET_DIR` usuwany po każdej bramce.

BLOKADY: brak
RUNDY: 4/5
NASTĘPNY KROK: Evaluator, potem Final Control; po PASS push na `-fc` i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
