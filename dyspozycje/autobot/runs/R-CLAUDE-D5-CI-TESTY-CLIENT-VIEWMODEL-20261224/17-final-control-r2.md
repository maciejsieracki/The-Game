# 17-final-control-r2 — R-CLAUDE-D5-CI-TESTY-CLIENT-VIEWMODEL-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-CLIENT-VIEWMODEL-20261224
GOAL: Każdy push zmieniający client, view-model albo ich zależności uruchamia w CI wszystkie testy obu crate'ów, a czerwony test czerwieni CI.
ZMIANY/COMMIT: Stan końcowy 5625bb113c348d4efdf9dc5329f167aba0995059 (gałąź claude-wip/d5-testy-client-vm), baza 6f4bf519330a9f3fe07e4076e64599af1be0d3c2 (merge-base = baza). Zakres = allowlista, 5 plików, +481/−17: .github/workflows/rust-lint.yml, tools/rust-lint-coverage.mjs, tools/rust-lint-coverage.test.mjs, tools/bramki-przed-push.map.json, runs/R-CLAUDE-D5-CI-TESTY-CLIENT-VIEWMODEL-20261224/00-dispatch.md. Brak zmian w rust-port/ i gra/. `git diff --check` czysto. FC nie commitował ani nie zmieniał kodu.
TESTY: Ponowny pomiar na 5625bb113 (worktree FC, detached, usunięty po bramkach): patrz tabela K1 poniżej. Bramki: actionlint (wszystkie workflow) 0; node --test tools/*.test.mjs tools/i18n/*.test.mjs 262/262; node --test tools/rust-lint-coverage.test.mjs 35/35; node tools/rust-lint-coverage.mjs exit 0; node tools/cargo-locked-check.mjs naruszeń=0; node tools/msrv-spojnosc.mjs OK; tools/i18n/check-new-code-en.mjs 0 trafień.
BLOKADY: (1) Zarzut 5 — treści pkt 2 ustalenia rundy 1 FC nie da się zweryfikować w tym repo ani w worktree (katalog raportów nie był czytany zgodnie ze zleceniem). Decyzja: DO DECYZJI CZŁOWIEKA; Orkiestrator dostarcza treść przed integracją. (2) Realny przebieg GitHub Actions na ubuntu-latest nie jest mierzony (brak push; poza zakresem FC) — czasy są lokalne.
RUNDY: 2/5
NASTĘPNY KROK: Orkiestrator: (a) potwierdza treść pkt 2 rundy 1 przed integracją; (b) potwierdza wybór osobnych jobów view-model-tests i client-tests (zarzut 3); (c) opcjonalnie zakłada osobny temat na pkt 4 (bridge.rs 6 × 35) i na lukę `|| true` (Notatka N1). Integracja i READY_FOR_DEPLOY dopiero po Final Control i decyzji (a).
DEPLOY/PUSH: NIE WYKONANO

## Tabela K1 (kryteria z dispatchu i dopisków rund, pomiar na 5625bb113)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| V1 testy view-model | `cargo +1.100.1 test --locked --all-targets --no-fail-fast` w rust-port/view-model: 21 binarek wynikowych, 160 passed, 0 failed, 0 ignored, exit 0; real 8,8 s, user 17,6 s | spełnione |
| V1 testy client | to samo w rust-port/client: 8 binarek testowych, 293 passed, 0 failed, 0 ignored, exit 0; real 9 min 47 s, user 12 min 15 s (pomiar na stanie końcowym; kod testów nie zmieniony względem bazy, `git diff --stat` nie obejmuje rust-port/) | spełnione |
| V1 czerwone na bazie | brak czerwonych testów w pomiarze (oba crate'y exit 0) | spełnione |
| V1 pominięcia (GPU, pin weba, historia Git) | `git grep '#\[ignore'` w client/view-model: 0; `#[cfg` gating testów: 0; `required-features` w Cargo.toml: 0; gpu OFF (civ-renderer bez cechy); `env::var`/`Command::new`/`env!` w testach client i view-model: 0; odwołania do gra/ tylko w komentarzach z pinem 07d2fbd72 | spełnione |
| V2 kroki CI | rust-lint.yml: job view-model-tests (timeout 20 min, Rust 1.100.1, `cargo test --locked --all-targets --no-fail-fast`) i client-tests (timeout 45 min, to samo); actionlint exit 0 | spełnione |
| V2 uzasadnienie miejsca pomiarem | vm-clippy.log: clippy --locked --all-targets -D warnings real 6,4 s / user 9,5 s; vm-testbuild.log: test --locked --all-targets --no-run po clippy real 6,8 s / user 14,2 s, 7 linii Compiling (serde_core, zmij, itoa, memchr, serde, serde_json, civ-view-model). Wariant client nie mierzony na zimno (mechanizm ten sam) | spełnione |
| V3 paths | `paths` identyczne w pull_request i push. Rozwiązanie includów/path w engine, renderer, view-model, client (1639 odwołań): poza crate'em tylko rust-port/engine/tests/bridge_contract.rs → src-tauri/src/lib.rs (src-tauri/** w paths). civ-i18n jest tylko w src-tauri/Cargo.toml, więc locales/** nie jest czytane ani kompilowane przez testy client/view-model | spełnione |
| V4 granice kodu | diff 6f4bf519..5625bb113: brak zmian w rust-port/, gra/, src-tauri/; brak #[ignore]; brak osłabienia asercji | spełnione |
| V5 bramki lokalne | tools/bramki-przed-push.map.json: wpisy view-model-testy (szybka: true) i client-testy (szybka: false), polecenia identyczne z CI; wpisy w rust-lint.yml.lokalne; testy mapy w 262/262 | spełnione |
| V6 strażnik | `node tools/rust-lint-coverage.mjs` exit 0 (TESTS OK ×6, WYJATEK spike z powodem). Mutant: --no-run + continue-on-error na kroku client → exit 1, `TESTS MISS rust-port/client/Cargo.toml`. Mutant: usunięty job client-tests → exit 1. Pliki przywrócone (cmp) | spełnione |
| V7 mutacje testów | zepsuty test w view-model/tests/validate.rs (assert!(false)) → polecenie CI exit 101, `fc_mutant_red` FAILED; ten sam w client/tests/empty_map_frame_rejection.rs, pełna komenda CI → exit 101. Pliki przywrócone (cmp), brak zmian w drzewie | spełnione |
| V8 bramki końcowe | actionlint (wszystkie workflow) 0; node --test 262/262; cargo-locked-check naruszeń=0; msrv-spojnosc OK (8 crate'ów, 12 workflow, 20 pinów); check-new-code-en --base 6f4bf519 → 0 trafień (423 linie); --push 151c165ac → 0; git diff --check 0 | spełnione |
| Reguła przeciw samooszukiwaniu | client: 83 własne #[test] + 6 binarek × 35 testów bridge.rs (#[path]) = 210 → 293 = wynik cargo. Per binarka zgodne: advance 1+35=36, bunt 4+35=39, decor 6, empty_map 1, engine_bridge_renderer 27+35=62, r3d 3+35=38, save_load 7+35=42, siege 34+35=69. view-model: 160 #[test] = 160 wykonanych | spełnione |
| Allowlista | 5 plików zgodnie z dispatchem (rust-lint.yml, rust-lint-coverage.mjs i test, bramki map, katalog runu) | spełnione |
| Granice (R-PROC-AUTOBOT §9) | FC nie pushował, nie mergował, nie tworzył PR, nie uruchamiał rerunów CI, nie zmieniał gra/; target Cargo prywatny, usunięty wraz z worktree FC | spełnione |
| Niemierzalne osobno | (a) realny run GitHub Actions na runnerze: brak push, poza zakresem FC; (b) treść pkt 2 r1 (zarzut 5): katalog raportów nieczytany zgodnie ze zleceniem | nie mierzono |

## Orzeczenia per zarzut

1. NAPRAW (wykonane w 5625bb113). Zarzut potwierdzony: przed poprawką pomiar na pliku z 151c165ac dał exit 0 dla mutanta (--no-run + continue-on-error, client TESTS OK). Po poprawce ten sam mutant daje exit 1 i `TESTS MISS rust-port/client/Cargo.toml`. Osiem nowych testów w tools/rust-lint-coverage.test.mjs (wiersze 307–368) czerwieni się na starym mjs, zgodnie z odpowiedzią. Rozstrzygnięcie: poprawka przyjęta, zweryfikowana. Pozostała luka opisana w N1.
2. NAPRAW (wykonane). TEST_ATTR w tools/rust-lint-coverage.mjs:55 obejmuje #[tokio::test(...)], #[async_std::test], #[rstest], #[test_case]; nie obejmuje #[cfg(test)] ani #[testing_helper]. Testy w tools/rust-lint-coverage.test.mjs:369 i :380 przechodzą. git grep po *.rs: brak wariantów poza #[test]. Wynik strażnika na repo bez zmian.
3. ODDAL. Rozumowanie w komentarzu rust-lint.yml (wiersze 121–126) jest wsparte pomiarem wariantu view-model: logi vm-clippy.log i vm-testbuild.log zgadzają się z odpowiedzią co do czasów, użytkowników i 7 linii Compiling (serde jest przebudowywany po clippy). Wariant client nie mierzony na zimno (ok. 11 min), ale mechanizm jest ten sam. Wybór osobnych jobów pozostaje w gestii Orkiestratora (jak zapisuje sam zarzut); nie jest wadą kodu.
4. ODDAL (obserwacja poza zakresem). Liczba potwierdzona: 35 testów bridge.rs × 6 binarek = 210 z 293 wykonań; różnica wyjaśniona, zgodnie z regułą przeciw samooszukiwaniu. Nie jest błędem tego tematu. Propozycja osobnego tematu, bez zmiany tutaj.
5. DO DECYZJI CZŁOWIEKA. FC nie może zweryfikować treści pkt 2 ustalenia rundy 1 (katalog raportów nieczytany zgodnie ze zleceniem). Nie przyjmuję ani nie odrzucam. Jeśli pkt 2 był wadą, musi zostać wskazany i naprawiony przed integracją, poza diffem tego tematu.

## Notatki (bez wymogu poprawki przed integracją)

- N1 (luka strażnika, nit). tools/rust-lint-coverage.mjs (analyzeJob, wiersz 163) liczy jako pokrycie krok `cargo test ... || true` oraz `cargo test ...; echo ignored`. Sprawdzone: covered=1 dla obu. Obecne workflow tego nie mają, a regułę zgłoszenia (continue-on-error, --no-run, if: false) spełniono. Opcjonalnie: osobny temat i test w tools/rust-lint-coverage.test.mjs.
- N2. Przed integracją Orkiestrator potwierdza pkt 2 rundy 1 (zarzut 5). To warunek organizacyjny, nie zmiana w tym diffie.
- N3. Czasy: pomiar FC client 9 min 47 s real / 12 min 15 s user; komentarz w workflow podaje 11 min 20 s / 14 min 12 s z pomiaru Operatora na współdzielonym hoście. Różnica w tym samym rzędzie, timeout 45 min zachowuje zapas.

Worktree FC (detached 5625bb113) usunięty wraz z .target. Worktree wt-testy-client-vm nie był zmieniany poza zapisem tego raportu (untracked, bez commita).
