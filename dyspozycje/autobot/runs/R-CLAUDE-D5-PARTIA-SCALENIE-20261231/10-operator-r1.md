STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PARTIA-SCALENIE-20261231
GOAL: Jedna gałąź działu D5 do scalenia przez orkiestratora, bez konfliktów: baza claude-d5-bsc-fc (= ffec6a0cd3) + kolejno `git merge --no-ff` origin/rust-port-wip/claude-d5-k04cd-fc, claude-d5-lnaz-fc, claude-d5-sond-fc, claude-d5-kenz-fc oraz origin/rust-port-wip/civ3-claude-20261220 na końcu.

ZMIANY/COMMIT:
- Gałąź: claude-wip/d5-part, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-part, nie pushowana.
- Baza: ffec6a0cd3 (HEAD przed scaleniem to 6a2412a5d9 = ffec6a0cd3 + commit dispatchu). Ref `claude-d5-bsc-fc` nie istnieje lokalnie ani zdalnie; bazą jest więc ffec6a0cd3 wskazany w dispatchu.
- Pomiar PRZED (merge-tree względem bazy): k04cd 0 konfliktów (34 commity przed, 13 za), lnaz 0 (29/7), sond 3 konflikty, wszystkie w tools/bramki-przed-push.map.json (193/4), kenz 0 (63/74), civ3 0 (63/76).
- Scalenia w kolejności z dispatchu (--no-ff):
  - b05aed1fe8 k04cd (czysto)
  - 41471eea6b lnaz (czysto)
  - 0987c9bc76 kenz (czysto)
  - d4c875f794 civ3 (czysto)
  - c77e11cddb sond: jedyny konflikt w tools/bramki-przed-push.map.json, dwa bloki. Rozstrzygnięcie: blok "polecenia" frontend-v2-harnesy-kb: zachowany wrapper sond (NODE_OPTIONS z probami, k_rc, straznicy --dynamic i pinów) oraz dopisane z bazy polecenia run-k06a-units ... run-k08c-owned-purchase-pin, run-k04c-units, run-k04d-units (17 pozycji, każda z wrapperem `|| { echo ::error::...; k_rc=1; }`). Blok "rozbieznosci": wpisy sond plus 17 wpisów odstępstw z bazy (k04c/k04d i k06a-k08c).
  - 51397e3496 poprawka po K2: w c77e11cddb nie weszło 17 wpisów "rozbieznosci" z bazy (błąd mojego skryptu scalającego: porównanie `is` zamiast `==`). Dopisane z wersji d4c875f794 tekstem, bez zmian pozostałych wpisów. Test K2 wrócił na zielono.
- Allowlista: zmieniony tylko tools/bramki-przed-push.map.json (konflikt) i pliki z merge (tools/**, .github/**, src-tauri/frontend-v2/tools/**, katalog runu). gra/ nietknięty. git status czysty, git diff --check czysty.
- Commity wykonane lokalnie w worktree tematu, bez push, bez merge do wip, bez PR.

TESTY:
- Pomiar PO (stan po 5 scaleniach, przed poprawką 51397e3496): tools node --test 928 testów: 927 pass, 1 fail (K2 w tools/bramki-przed-push.test.mjs: run-k06a-units bez odstępstwa). Czas 56,4 s real.
- Stan końcowy (51397e3496):
  - tools: `node --test` wszystkie *.test.mjs z tools/: 928 pass, 0 fail.
  - frontend-v2 (npm ci w worktree, 60 pakietów): `node --test` src/ i tools/ *.test.mjs: 1038 testów, 1031 pass, 0 fail, rc 0; czas 5m14s real, 4m50s user. Pozostałe 7 to nie-pass bez błędu, nie sprawdzałem ich typu.
  - bash -n polecenia frontend-v2-harnesy-kb: OK; brak zduplikowanych harnessów w łańcuchu.
  - Bramka frontend-v2-harnesy-kb (K-seria B, bash z polecenia, katalog src-tauri/frontend-v2): rc 0, 56 s real, 27 s user; straznik pinów i check-frontend-ci-paths --dynamic: ok (57 odczytów poza frontend-v2, 0 niepokrytych).
  - Bramka frontend-v2-harnesy-k (K-seria A): rc 0, 6,4 s real; PRZYPADKI=17 OK=17 ROZNICA=0.
  - verify:repin-render3: OK (9 plików webu, 3 kotwice Rust); verify:repin-render3:mutate: rc 0.
  - check-dom-harness-ci.mjs (src-tauri/frontend-v2/tools): ok; harnessy dosiężone z CI: 61, run-*.mjs poza CI z wpisem: 20.
  - ci-logi-guard.mjs: rc 0. ci-wyzwalacze.mjs: rc 0.
  - actionlint .github/workflows/*.yml: rc 0.
  - merge-tree HEAD vs origin/rust-port-wip/civ3-claude-20261220 po scaleniu: rc 0 (już scalone, bez konfliktów).
- Cargo: nie uruchamiano (dispatch nie wymaga bramek cargo dla tego zakresu, zmian w Rust nie robiono). Prywatny CARGO_TARGET_DIR nie powstał, nic do usunięcia. Natywnej aplikacji Tauri nie uruchamiano.
- node_modules: npm ci w src-tauri/frontend-v2 worktree tematu (gitignore, status czysty).

BLOKADY:
- Brak dla zakresu tematu.
- Nie uruchamiano bramek cargo (frontend/tools/harnessy/actionlint wykonane).
- Uwaga: tools/check-dom-harness-ci.mjs nie leży w tools/ w korzeniu, tylko w src-tauri/frontend-v2/tools/; uruchomiłem go stamtąd.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator weryfikuje diff (c77e11cddb, 51397e3496) i zgodność z allowlistą; Final Control potwierdza; orkiestrator integruje. Nie mergować do wip bez tej bramki.
DEPLOY/PUSH: NIE WYKONANO
