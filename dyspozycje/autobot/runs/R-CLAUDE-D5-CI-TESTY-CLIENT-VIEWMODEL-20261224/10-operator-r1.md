STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-CLIENT-VIEWMODEL-20261224
GOAL: Każdy push zmieniający client, view-model albo ich zależności uruchamia w CI wszystkie testy obu crate'ów, a czerwony test czerwieni CI.
ZMIANY/COMMIT: commit b4c89238c na gałęzi claude-wip/d5-testy-client-vm (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-testy-client-vm), baza 6f4bf5193. Allowlista: .github/workflows/rust-lint.yml (nowe joby view-model-tests i client-tests); tools/rust-lint-coverage.mjs i tools/rust-lint-coverage.test.mjs (druga reguła: testy); tools/bramki-przed-push.map.json (bramki view-model-testy, client-testy; wpisy crate i workflow). Katalog runu: 10-operator-r1.md (plik nieśledzony, poza commitem). Zmian w gra/ brak, bez git add -A.
TESTY:
- Pomiar PRZED (baza, zimny target, cargo +1.100.1 test --locked --all-targets):
  - civ-view-model: 160 passed, 0 failed, 0 ignored; real 10,7 s, user 21,5 s, sys 2,7 s (wliczona kompilacja).
  - civ-client: 293 passed, 0 failed, 0 ignored; real 11 min 20 s, user 14 min 12 s, sys 10,5 s (wliczona kompilacja). 24 wpisy ponad 60 s.
  - Czerwone na bazie: brak. #[ignore]: brak. Ciche pominięcia (return/skip): brak. Testy GPU: brak (feature gpu wyłączona). Odczyt historii Git lub pinu w runtime: brak; pin 07d2fbd72 jest tylko w komentarzach i w fixture tests/fixtures/pin_literals.json dołączanym przez include_bytes.
- Pomiar PO (ten sam kod testów, polecenie z CI, --no-fail-fast; kompilacja już w cache, więc to głównie czas uruchomienia):
  - civ-view-model: 160 passed, 0 failed; real 1,08 s, user 0,89 s.
  - civ-client: 293 passed, 0 failed, 0 ignored; real 10 min 17 s, user 11 min 56 s, exit 0.
  - Uwaga do porównania: PRZED zawiera kompilację, PO nie. Czasy na hoście współdzielonym z innymi tematami (4 rdzenie).
- Reguła przeciw samooszukiwaniu: view-model wykonuje 160 testów = 160 wystąpień #[test] w kodzie. Client wykonuje 293 = 83 testy w tests/ + 35 testów z engine/src/bridge.rs, które są dołączane przez #[path] do 6 binarek (6 x 35 = 210; 83 + 210 = 293). Różnica wyjaśniona, nie zaokrąglana. Ta sama pula 35 testów biegnie więc 6 razy (obserwacja, poza zakresem zmiany).
- Pomiar clippy po testach w tym samym targecie (zgodność z bramkami): client clippy --locked --all-targets -D warnings: exit 0, 30,2 s real; view-model: exit 0, 3,3 s real. Zimny clippy na CI nie był mierzony.
- Mutacje (V7), cofane przez kopię pliku, wynik zweryfikowany cmp:
  - view-model: dopisany #[test] z assert!(false) w tests/hex_yield_dto.rs; polecenie z CI (cargo test --locked --all-targets --no-fail-fast) exit 101, 4 passed i 1 failed w tej binarce. Przywrócony, identyczny.
  - client: dopisany #[test] z assert!(false) w tests/decor_hidden_improvements.rs; polecenie z CI exit 101, 6 passed i 1 failed w tej binarce. Przywrócony, identyczny.
  - strażnik: usunięty krok `cargo test` z joba client-tests; node tools/rust-lint-coverage.mjs exit 1 z liniami "TESTS MISS rust-port/client/Cargo.toml" (test jednostkowy CLI na repo też czerwony). Przywrócony, guard exit 0.
- V8 (po commicie): actionlint 1.7.12 exit 0; node --test tools/*.test.mjs tools/i18n/*.test.mjs: 251/251 pass; node --test tools/rust-lint-coverage.test.mjs: 24/24; node --test tools/bramki-przed-push.test.mjs: 58/58; cargo-locked-check: naruszeń=0; msrv-spojnosc: OK; KOD-EN (tools/i18n/check-new-code-en.mjs, tryb error, komenda z mapy): 0 trafień, exit 0; git diff --check 6f4bf5193: czysto. Diakrytyki polskie w dodanych liniach: brak.

BLOKADY: brak blokad technicznych. Notatki dla właściciela:
- Joby view-model-tests i client-tests są nowymi nazwami checków. Jeśli branch protection wymaga konkretnych nazw, trzeba je dodać (decyzja właściciela).
- Timeout client-tests 45 min wynika z pomiaru na obciążonym hoście (11 min 20 s z kompilacją) z zapasem. Zimnego czasu na runnerze GitHub nie zmierzono; ewentualne przekroczenie wymagałoby korekty limitu.
- Joby są osobne (nie krok w joburach view-model/client), bo kompilacja testów (profil test, pełny codegen) nie korzysta z artefaktów clippy (metadane check), więc dołożenie kroku do joba tylko sumowałoby czas (clippy po testach nie reużywa niczego). Osobny job daje równoległość i nie zmienia nazw ani timeoutów istniejących jobów.
- Paths (V3) nie wymagały zmiany: rust-lint.yml już obejmuje rust-port/client/**, view-model/**, engine/** (w tym engine/data przez include_str), renderer/** (w tym renderer/assets przez include_str z renderer/src/cities/overlay) i **/Cargo.toml. Cargo.lock każdego crate'a leży w jego katalogu (objęty globami), a path-zależności nie używają własnego locka przy --locked. Żaden z czterech crate'ów nie czyta locales/ z korzenia repo (sprawdzone grepem).
- Nie zmieniono nazw istniejących jobów view-model i client (fmt, clippy).

RUNDY: 1/5 (ostatni werdykt: brak; decyzja wymagana: nie)
NASTĘPNY KROK: Evaluator, potem Final Control, na commicie b4c89238c. Integracja i push tylko po osobnej autoryzacji po READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
