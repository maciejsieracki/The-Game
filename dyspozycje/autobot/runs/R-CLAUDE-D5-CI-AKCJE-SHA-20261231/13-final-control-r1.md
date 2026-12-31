STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-AKCJE-SHA-20261231
GOAL: Poz. 118. Akcje GitHub przypięte ruchomymi tagami przypiąć do pełnego SHA z komentarzem wersji, sprawdzane testem. Wersje bez zmian (ten sam commit co tag).
ZMIANY/COMMIT: Ocenione stan a009f67c5d601e36df7cb9e2d6a5bb5cc5315e4c (gałąź claude-wip/d5-akcje, baza 53342442ca, merge-base zgodny z bazą). Zakres diff 53342442ca..HEAD: 23 pliki, mieszczą się w allowliście (.github/workflows/* 14 plików, tools/* 8 plików, katalog runu 2 pliki). Poza allowlistą: brak. gra/ nietknięte. Ocena bez zmian w kodzie i bez commitów.
TESTY: Świeży worktree --detach a009f67c5d, usunięty po pomiarach.

K1 (każde uses: ma pełny SHA; wyjątki obsłużone jawnie):
- grep -rnE "^\s*-?\s*uses:" .github | grep -vE "@[0-9a-f]{40}( |$)" -> 0 wyników (brak ruchomych tagów, brak ref lokalnych).
- find . -name action.yml (akcje lokalne) -> 0 wyników.
- Każdy uses: ma komentarz wersji (# v5 / # v6 / # 1.100.1 / # 1.88.0), zgodnie z testem "a SHA pin with a version comment".
- dtolnay/rust-toolchain: 22 wystąpienia uses:, 22 wejścia toolchain: (18 x 1.100.1, 4 x 1.88.0), każde równe wersji z komentarza. Wyjątek dtolnay opisany i obsłużony: wersja niesiona przez ref zastąpiona jawnym with: toolchain:.
- Weryfikacja SHA niezależna od gh (gh api: brak dostępu do repo akcji w tej sesji, HTTP 403). Użyto git ls-remote na publicznych repo:
  actions/checkout refs/tags/v5 = fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09 (zgodne)
  actions/setup-node refs/tags/v5 = a0853c24544627f65ddf259abe73b1d18a591444 (zgodne)
  actions/upload-artifact refs/tags/v6 = b7c566a772e6b6bfb58ed0dc250532a479d7789f (zgodne)
  actions/cache refs/tags/v5 = caa296126883cff596d87d8935842f9db880ef25 (zgodne)
  dtolnay/rust-toolchain refs/heads/1.100.1 = be52e43a62bf64eb2a436df752ae83cd2f34e88b (zgodne)
  dtolnay/rust-toolchain refs/heads/1.88.0 = b0370f15e7a32973a9170f1a645263f87c5f1d19 (zgodne)
  Uwaga: dtolnay wersje to gałęzie (refs/heads), nie tagi; to zgodne z użyciem w akcji.
- Stare ref w diffie (git diff -U0 53342442ca HEAD): @v5, @v6, @1.100.1, @1.88.0 odpowiadają nowym komentarzom. Wersje bez zmian.

K2 (test node czerwieni na ruchomym tagu; strażniki zielone):
- node --test tools/workflows-sha-pin.test.mjs -> pass 9, fail 0 (w tym "red on a moving tag (actions/checkout@v5)", "red on a SHA pin without a version comment", "red on a dtolnay SHA pin without the toolchain input", "red on ... toolchain input differs", "mutation on the real repo: ... turns it red").
- node --test tools/workflows-node24.test.mjs -> pass 9, fail 0.
- node --test tools/msrv-spojnosc.test.mjs -> pass 25, fail 0.
- node --test tools/ci-persist-credentials.test.mjs -> pass 11, fail 0.
- Inne testy czytające uses: (rust-lint-coverage 229/229, tauri-windows-check 53/53, cargo-locked-check 18/18, cargo-lock-wersje 9/9, ci-cancel-wip 5/5, check-web-pins-ci 9/9, bramki-przed-push 69/69, ignorowane-testy 52/52) -> fail 0.

K3 (actionlint, wszystkie tools/*.test.mjs, git diff --check):
- actionlint 1.7.12 .github/workflows/*.yml -> rc=0, bez komunikatów.
- Wszystkie pliki testów: 26 (25 x .mjs node --test, 1 x .sh). Wyniki:
  bramki-dlugie 11/11; bramki-przed-push 69/69; cargo-lock-wersje 9/9; cargo-locked-check 18/18; check-web-compare-high 21/21; check-web-pins-ci 9/9; ci-cancel-wip 5/5; ci-persist-credentials 11/11; ci-raport 24/24; fixtures-generatory 19/19; fixtures-repro 27/27; gpu3d-czasy 22/22; gpu3d-filtr 23/23; i18n/check-new-code-en 122/122; ignorowane-testy 52/52; msrv-spojnosc 25/25; rust-lint-coverage 229/229; rust-testy-po-lint 32/32; tauri-windows-check 53/53; test-sh-uruchomione 7/7; web-compare-lokalnie 28/28; web-compare-pin 3/3; web-compare-podsumowanie 31/31; workflows-node24 9/9; workflows-sha-pin 9/9 (wszystkie: fail 0); clean-test-binaries.test.sh -> rc=0, 85 ok, 0 FAIL, 0 SKIP.
- git diff --check 53342442ca HEAD -> rc=0.
- Testy nie były uruchamiane przez npm; cargo nie był potrzebny (brak bramek cargo w tym zakresie), więc nie używano CARGO_TARGET_DIR i nie było czego usuwać.

Tabela K1-K3 (kryterium | pomiar | wynik):
K1 | grep non-SHA uses: 0 wyników; SHA = tag (ls-remote, 6 par) | spełnione
K2 | node --test workflows-sha-pin (red-on-moving-tag), node24, msrv, persist: 0 fail | spełnione
K3 | actionlint rc=0; 26/26 plików testów fail 0; git diff --check rc=0 | spełnione

Kryteria niemierzalne: brak. Pomiar SHA przez gh api niemożliwy (brak dostępu w sesji), zastąpiony git ls-remote na publicznym repo; wynik zgodny.

Zarzuty: brak (lista pusta, nic do rozstrzygania). Odpowiedzi: brak.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Integracja orkiestratora (bez merge do wip, bez PR, bez deployu wg dispatchu). Przed READY_FOR_DEPLOY orkiestrator wykonuje integrację zgodnie z obiegiem.
DEPLOY/PUSH: NIE WYKONANO
