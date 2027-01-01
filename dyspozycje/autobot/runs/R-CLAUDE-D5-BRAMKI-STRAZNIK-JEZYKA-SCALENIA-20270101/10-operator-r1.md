STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-STRAZNIK-JEZYKA-SCALENIA-20270101
GOAL: Poz. 202: strażnik języka (tools/i18n/check-new-code-en.mjs) w bramkach przed pushem (tools/bramki-przed-push) liczy też linie wniesione scaleniem z gałęzi claude-*, tak jak CI (--unlinted-ref).

ZMIANY/COMMIT: commit fedee335319c5a8d80cecdb5a7314e7f999fc8b3 na gałęzi claude-wip/d5-sjsc (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-sjsc), baza d93770717a (commit dispatchu; baza tematu eea53b98c5).
  - tools/bramki-przed-push.map.json: gate "i18n-kod-en" dostaje parę `--unlinted-ref refs/remotes/origin/rust-port-wip/claude-*` (ten sam wzorzec co CI, code-language.yml), opis uzupełniony o tę regułę. Progi i znaczenie strażnika bez zmian.
  - tools/bramki-przed-push.test.mjs: nowy test `K-SJSC` czyta z code-language.yml wartości --mode, --base-candidate i --unlinted-ref i porównuje je z poleceniem bramki i18n-kod-en.
  - Poza allowlistą: nic. Nie zmieniono tools/i18n/**, gra/, WERSJE.md. Brak git add -A (dodane dwa konkretne pliki).

POMIAR K1 (odtworzenie różnicy, repozytorium testowe: /tmp/claude-0/s/978716030049/scratchpad/sjsc-repro):
  - Scenariusz: wip rust-port-wip/civ3-x (P=e9dc621) + gałąź rust-port-wip/claude-feat2 z linią `// Funkcja zwraca wynik dla użytkownika` w tools/feat.mjs; scalenie claude-feat2 do wip, potem commit kończący (head = commit nie-scaleniowy, scalenie na ścieżce pierwszego rodzica).
  - CI (argumenty z code-language.yml, z --unlinted-ref): rc=1, 1 hit, linia policzona jako "merged from unlinted branch".
  - Bramka PRZED zmianą (argumenty z map, bez --unlinted-ref): rc=0, 0 hit, "merges not linted 1; merged-in not counted 1". CZERWONA CI, ZIELONA BRAMKA: różnica potwierdzona.
  - Bramka PO zmianie (te same argumenty + --unlinted-ref): rc=1, 1 hit. Zgodna z CI.
  - Uwaga: prosty scenariusz "scalenie jako head" był już wykrywany przez --check-merged-side (rc=1 przed i po zmianie), więc różnica dotyczy scalenia, które NIE jest head (commit po scaleniu).
  - Wariant ze stale remote-tracking wip i wariant bez ref wip: bramka nie przepuszcza (rc=1 lub rc=3 NIE SPRAWDZONO), bez zmiany.

TESTY:
  - PRZED zmianą, test K-SJSC w tools/bramki-przed-push.test.mjs dołożony: czerwony po cofnięciu map do HEAD (1 fail, AssertionError: "gate i18n-kod-en passes --unlinted-ref refs/remotes/origin/rust-port-wip/claude-* as CI does").
  - PO zmianie: `node --test tools/bramki-przed-push.test.mjs`: tests 85, pass 85, fail 0.
  - `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: tests 929, pass 929, fail 0, rc 0.
  - `git diff --check`: czysto.
  - Strażnik języka na zakresie commitu (`--base d93770717a`, own-branch claude-wip/d5-sjsc): 0 hit(s); 16 in-scope linii w 1 pliku; rc 0.
  - Cargo: nie dotyczy (brak zmian w Rust); CARGO_TARGET_DIR nie był tworzony, nic do usunięcia. Nie uruchamiano natywnej aplikacji Tauri ani npm w gra/.

POMIAR CZASU (ten sam klon, te same warunki, równolegle działają inne tematy na 4 rdzeniach):
  - PRZED (bramka bez --unlinted-ref): real 0,45 s; user 0,37 s; sys 0,09 s; rc 0.
  - PO (bramka z --unlinted-ref): real 56,1 s; user 46,4 s; sys 10,0 s; rc 0; wynik identyczny (0 hit, 16 linii).
  - Koszt wynika z listowania wszystkich tipów gałęzi claude-* w tym klonie (rev-list i blame); CI ponosi ten sam koszt. Nie zmieniano algorytmu strażnika (poza zakresem zadania; wymaga osobnej decyzji, jeśli czas bramki ma być krótszy).

BLOKADY: brak. Poza zakresem świadomie: --own-branch nie jest przekazywany przez bramkę lokalną (udokumentowana różnica w nagłówku check-new-code-en.mjs, linie 68-70); --check-merged-side jest tylko lokalny (udokumentowana różnica, CI tego nie wywołuje). Obie różnice zostawiono bez zmian, bo nie są błędem zgłoszenia.

ODCHYLENIE OD DISPATCHU: trailery commita. Dispatch prosił o `Co-Authored-By: Claude <noreply@anthropic.com>`, a sesja ma obowiązującą regułę atrybucji (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>) oraz Claude-Session. Użyto reguły sesji; linie Claude-Session są zgodne z dispatchem.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (runda 1) weryfikuje K1-K3 na commicie fedee335319c5a8d80cecdb5a7314e7f999fc8b3 i na scenariuszu sjsc-repro; potem Final Control. Integracja wyłącznie przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
