STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230
GOAL: Krok, którego porażka nie czerwieni CI, nie liczy się jako pokrycie fmt, Clippy ani testów.
ZMIANY/COMMIT: commit 1ed70045ccf27d0d5f1ea33be82052d4b56c5fd9 na gałęzi claude-wip/d5-straznik-luki (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-straznik-luki), baza 57157e176f7af333d45f2812c66a6dd808360f3a. Allowlista zachowana: tools/rust-lint-coverage.mjs (+147/-26) i tools/rust-lint-coverage.test.mjs (+143). Workflow, gra/ i inne pliki nietknięte. Ten raport (runs/.../10-operator-r1.md) jest niezacommitowany. Cargo nie uruchamiano (zgodnie z dispatchem), nie było czego czyścić.

P1 (spis sposobów i pomiar PRZED, próbki z tools/rust-lint-coverage.mjs przed zmianą; PRZEPUSZCZA = strażnik liczy jako pokrycie):
- step continue-on-error: true (klucz na kroku i w formie „- continue-on-error”): fmt PRZEPUSZCZA, clippy PRZEPUSZCZA, test odrzuca (już był).
- job continue-on-error: true: fmt PRZEPUSZCZA, clippy PRZEPUSZCZA, test odrzuca.
- step/job if: false, if: ${{ false }}: fmt PRZEPUSZCZA, clippy PRZEPUSZCZA, test odrzuca.
- step if: failure(): fmt PRZEPUSZCZA, clippy PRZEPUSZCZA, test PRZEPUSZCZA (błąd: uruchamia się tylko po czerwieni).
- „|| true”, „|| :”, „|| exit 0”, „|| echo …”, „; true”: fmt PRZEPUSZCZA, clippy PRZEPUSZCZA, test PRZEPUSZCZA (nota N1 potwierdzona).
- set +e: fmt PRZEPUSZCZA, clippy PRZEPUSZCZA, test PRZEPUSZCZA.
- potok (| tee) bez pipefail: fmt PRZEPUSZCZA, clippy PRZEPUSZCZA, test PRZEPUSZCZA.
- Dodatkowo potwierdzone w kodzie: reguła fmt/clippy nie sprawdzała w ogóle continue-on-error ani if (analyzeJob, dawny komentarz „fmt and clippy are deliberately unchanged here”; dispatch wskazał linię 120, dokładnie tam jest ten komentarz).

P2 (wdrożenie): analyzeJob liczy fmt, clippy -D warnings i cargo test (bez --no-run) jako pokrycie tylko przy zadaniu i kroku bez continue-on-error / if: false / if: failure() / if: cancelled(), bez set +e, bez „||”-ogona i „; true”, oraz przy potoku z pipefail (jawnym albo shell: bash). Każde takie polecenie trafia do wykazu BYPASS: plik:linia job=… step="…" rodzaj – powód. Wykaz powoduje exit 1. Komunikaty są po angielsku (nowy kod, KOD-EN). Ścieżka w zadaniu nie zmienia się dla poprawnych kroków.

P3 (testy): 93 testy w tools/rust-lint-coverage.test.mjs (było 35):
- dla każdej formy z P1 po trzy testy (fmt, clippy, test): brak pokrycia i wpis BYPASS z właściwym rodzajem (17 form x 3 = 51 testów);
- kontrole, które mają dalej liczyć się jako pokrycie: potok z set -eo pipefail, potok w kroku shell: bash, continue-on-error: false, if: (success() || failure()) && … (4 formy x 3 = 12 testów);
- test pola wykazu: plik, linia, zadanie, krok, powód;
- wszystkie prawdziwe workflow: wykaz pusty (brak fałszywych alarmów);
- mutacje prawdziwego rust-lint.yml: „|| true” dodane do każdego clippy -D warnings → wykaz z rodzajem clippy; continue-on-error dodane do każdego kroku cargo test → wykaz z rodzajem test.

P1/P3 pomiar PO (ten sam skrypt próbek, commit 1ed70045cc): wszystkie formy odrzucone dla fmt, clippy i test; kontrole nadal PRZEPUSZCZA. Pełne zestawienia: /tmp/claude-0/s/978716030049/scratchpad/straznik-pomiar/PRZED.txt i /tmp/claude-0/s/978716030049/scratchpad/straznik-pomiar/PO.txt.

P4 (bramki, wszystko na commicie 1ed70045cc):
- node --test tools/rust-lint-coverage.test.mjs: 93/93 zielone.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 542/542 zielone (log: /tmp/claude-0/s/978716030049/scratchpad/straznik-pomiar/node-test-po.log).
- node tools/rust-lint-coverage.mjs --root . : exit 0; fmt: pokryte=7 wyjatki=1 brak=0 (bez zmian względem PRZED); testy: covered=6 exceptions=1 missing=0 stale=0; bypass total: 0.
- actionlint .github/workflows/*.yml: exit 0 (workflow bez zmian).
- node tools/i18n/check-new-code-en.mjs --base 57157e176f7af333d45f2812c66a6dd808360f3a --mode error: 0 trafień, 264 dodanych linii sprawdzonych.
- git diff --check: zielone (przed commitem, także na zmianach).
- Czas testów strażnika (ten sam host, równoległe tematy na rdzeniach, dlatego orientacyjnie): PRZED 35 testów real 0,215 s / user 0,178 s; PO 93 testy real 0,470 s / user 0,252 s. Pełny zestaw node --test PO: real 24,4 s / user 14,4 s (pomiaru PRZED pełnego zestawu nie wykonano).

BLOKADY: brak. Nie uruchamiano CI na GitHubie (lokalnie sprawdzono strażnik na prawdziwych workflow i testy). Ograniczenia znane, nie zamykane w tym temacie: reguły są tekstowe (nie parser powłoki), więc nie łapią np. „|| { …; }”, „|| (…)”, shell: pwsh, anchorów YAML ani workflow wywoływanych jako reusable. Traktowanie nieokreślonej powłoki jako bez pipefail jest celowo ostrożne (domyślna powłoka GitHub to bash -e bez pipefail).

RUNDY: 1/5 (Operator). Brak zmiany rundy w sesji.

NASTĘPNY KROK: Evaluator (ta sama gałąź, to samo ID) – weryfikacja przez ponowne uruchomienie próbek i bramek P4 na commicie 1ed70045cc, przegląd allowlisty i komunikatów. Nie integrować, nie mergować, nie pushować.

DEPLOY/PUSH: NIE WYKONANO

Uwagi:
- Co-Authored-By w commicie: wpisano Claude Haiku 5.5 <noreply@anthropic.com> zgodnie z atrybucją z konfiguracji sesji, a nie literał z dispatchu („Claude <noreply@anthropic.com>”). Do decyzji orkiestratora, czy ujednolicić.
- Wiadomość commita i wpisy w tym raporcie są po polsku; kod, komentarze i komunikaty strażnika po angielsku.
