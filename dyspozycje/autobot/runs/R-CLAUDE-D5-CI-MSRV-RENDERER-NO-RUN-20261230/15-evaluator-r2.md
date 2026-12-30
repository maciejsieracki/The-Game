STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230
GOAL: job msrv w rust-renderer.yml kompiluje i linkuje testy na 1.88 (cargo test --no-run), bez Mesa i bez wykonania; nazwa joba i komentarze mówią prawdę; decyzja zapisana.
ZMIANY/COMMIT: ocenianym commitem jest 2c156ebf79 (runda 2; baza c74ee2b751). Diff względem bazy: .github/workflows/rust-renderer.yml, tools/msrv-spojnosc.test.mjs, tools/bramki-przed-push.map.json, katalog runu (00-dispatch.md, 10-operator-r1.md, wpis-REJESTR-RUST.md). Zakres mieści się w allowliście z dispatchu. Nie ma zmian w gra/. Nie dotknięto REJESTR-RUST.md (zgodnie z dopiskiem X3).
TESTY (własny świeży worktree, detach 2c156ebf79, usunięty po pomiarze):
- X1 zakres: job msrv ma teraz checkout, toolchain 1.88.0 i jeden krok `cargo test --locked --all-targets --features gpu --no-run` z CARGO_BUILD_JOBS=2. Mesa usunięta tylko z msrv; linux bez zmian (sprawdzone diffem). Brak innych kroków wymagających lavapipe.
- Lokalnie `cargo +1.88.0 test --locked --all-targets --features gpu --no-run` (rust-port/renderer, prywatny target, CARGO_INCREMENTAL=0, CARGO_BUILD_JOBS=2): exit 0, real 2m35s, 128 binarek testowych, 0 ostrzeżeń. Zgodne z wpisem (2m38s, 128, 0). Target usunięty.
- X2: nazwa joba „MSRV 1.88 compile of test targets (feature gpu, no run)” zawiera słowo MSRV, więc klasyfikacja msrv-spojnosc.mjs pozostaje. W repo nie ma wymogu tej nazwy jako statusu (grep). Komentarze w workflow zgodne z zachowaniem. Dwa punkty nie są zweryfikowane (patrz BLOKADY).
- X3: wpis-REJESTR-RUST.md w katalogu runu, format sekcji „## data — temat” z punktami „- **ID (SHA):**” zgodny z tym, jak REJESTR-RUST.md zapisuje decyzje (origin/claude/rust-sivvrn). SHA 40c687be58 to commit zmiany workflow w tej gałęzi; 2c156ebf79 zmienił też komentarz (limit czasu), co wpis słusznie oznacza jako „zastąpić przy integracji”.
- X4 (świeży worktree 2c156ebf79):
  - node --test tools/*.test.mjs tools/i18n/*.test.mjs: 687 pass, 0 fail.
  - node tools/msrv-spojnosc.mjs: OK, 8 crates, 13 workflow files, 20 pins (4 MSRV 1.88, 16 CI 1.100.1).
  - actionlint .github/workflows/rust-renderer.yml: exit 0.
  - git diff --check c74ee2b751 2c156ebf79: exit 0.
  - node tools/i18n/check-new-code-en.mjs --base c74ee2b751: 0 trafień, 0 ostrzeżeń, 44 linie w zakresie.
  - rust-testy-po-lint.mjs: violations=0. rust-lint-coverage.mjs: covered=6, exceptions=1, missing=0, stale=0. cargo-locked-check.mjs: naruszeń=0.
  - tools/bramki-przed-push.map.json: poprawny JSON; bramki-przed-push.mjs --base c74ee2b751 --plan: exit 0.
  - Mutacje strażnika (w worktree, przywracane): (a) usunięcie linii `--no-run` → 1 fail; (b) dodanie kroku z mesa-vulkan-drivers → 1 fail; (c) usunięcie kroku kompilacji → 1 fail. Po przywróceniu: 25 pass, 0 fail. Strażnik czerwieni się zgodnie z kryterium X4.
- Nie zmierzono (X5 wg dispatchu, robi dział po push): czas joba na CI. Wpis podaje 588–1078 s historycznie i kompilację 205 s na CI; nie weryfikowano liczby 126 przebiegów i 119/7/0 (gh api nie było sprawdzane na poziomie jobów).
BLOKADY:
- Ochrona gałęzi (required status checks) nieczytelna: gh api zwraca 403 dla main i rust-port-wip; lista rulesets pusta ([]). Nie da się potwierdzić, czy stara nazwa joba „MSRV 1.88 build and tests (feature gpu)” nie jest wymaganym checkiem na GitHubie. Dział/właściciel musi sprawdzić w ustawieniach repo przed merge; w repo nie ma takiego wymogu.
- Nie wykonano pełnej bramki bramki-przed-push (tylko --plan), bo pozostałe bramki nie dotykają zmienionych plików poza testami i mapą.
RUNDY: 2/10 (ocena rundy 2; poprzednia runda 1/10 dotyczyła wcześniejszego commita).
NASTĘPNY KROK: integracja orkiestratora po decyzji właściciela (przy integracji zastąpić SHA we wpisie końcowym commitem; sprawdzić wymóg checków na GitHubie). Nie ma poprawek w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO

FINDINGS (nity, poza blokadą):
1. tools/msrv-spojnosc.test.mjs:52 — fixture defaultWorkflows nadal ma starą nazwę joba 'MSRV 1.88 build and tests (feature gpu)'. Fixture nie czyta prawdziwego pliku, więc testy są zielone; dla spójności można ją zaktualizować do nowej nazwy. Nie blokuje.
2. dyspozycje/autobot/workflow/STAN-CI.md zawiera historyczne nazwy joba (dokumentacja historyczna, nie wymaganie). Nie wymaga zmiany w tym temacie.
