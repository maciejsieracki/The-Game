STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ANULOWANIA-20261231
GOAL: Poz. 163. Ustalić, dlaczego przebiegi na rust-port-wip/civ3-claude-20261220 są anulowane mimo cancel-in-progress: false, i zapewnić, że każdy push na wip (albo ostatni z serii) dostaje pełny przebieg.
ZMIANY/COMMIT: allowlista .github/workflows/**, tools/**, katalog runu. Commit w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-anul, gałąź claude-wip/d5-anul (SHA podany w polu commit wyniku). Nie pushowano.
  - .github/workflows/{actionlint,bridge-contract,cargo-locked,dependency-audit,frontend-v2,msrv,rust-engine,rust-lint,rust-renderer,tauri-windows-check,tauri-windows,tools-testy}.yml: linia group: zmieniona z `${{ github.ref }}` na `${{ github.ref == 'refs/heads/rust-port-wip/civ3-claude-20261220' && github.sha || github.ref }}` (pozostałe gałęzie bez zmian).
  - .github/workflows/tauri-gpu3d.yml: ta sama zmiana przed sufiksem reczny/auto (linia 137); komentarz nad concurrency (linie 127-134) przepisany (poprzedni opis limitu kolejki był nieprawdziwy dla wip).
  - tools/ci-cancel-wip.test.mjs: nowa stała GROUP_SHA_PART, findGroupViolations, test „the branch-rule workflows key the group by github.sha” (>= 13 plików), dwie mutacje (per-ref w tools-testy, per-ref z sufiksem w tauri-gpu3d); mutacja msrv przepięta na linię cancel-in-progress (poprzednia podmieniała pierwsze wystąpienie ref, które teraz trafia w group).
  cancel-in-progress na wip pozostaje `github.ref != 'refs/heads/rust-port-wip/civ3-claude-20261220'` we wszystkich 13 plikach; code-language.yml bez zmian.

POMIAR PRZED (gh api, odczyt; ostatnie 1000 przebiegów repo z gałęzi wip, próbka na chwilę ok. 21:01 UTC):
  - anulowane łącznie w próbce: 221.
  - przed scaleniem ci-cancel (SHA z cancel-in-progress: true, czyli stara konfiguracja): 184. Przyczyna: anulowanie przez nowszy push zgodnie z tą konfiguracją (nie weryfikowałem jobów każdego z nich).
  - po scaleniu ci-cancel (1a0a5c76d2, 14:35:23Z): 37 anulowanych, WSZYSTKIE na SHA z regułą wip, WSZYSTKIE z 0 jobami (przebieg nigdy nie wystartował).
  - po 14:35Z w próbce: 141 przebiegów = 79 success, 13 failure, 37 cancelled, 12 w toku/w kolejce.

TABELA ANULOWANYCH PO SCALENIU (przyczyna: pending zastąpiony przez późniejszy pending w tej samej grupie concurrency; 0 jobów):
  SHA | liczba anulowanych przebiegów | okno utworzenie→anulowanie (UTC)
  1a0a5c76d2 | 1 | 14:35:23 → 14:51:22
  e42bc9cf78 | 6 | 14:51:21 → 15:25:58
  443661c2e7 | 1 | 14:54:03 → 15:02:22
  f6bfc4d996 | 1 | 15:02:21 → 15:02:44
  643b2578d6 | 1 | 15:23:14 → 15:25:03
  0194bd9b35 | 1 | 15:25:02 → 15:25:58
  0d5dbe1a0d | 1 | 15:40:52 → 15:42:26
  bd7a1f49f2 | 1 | 15:42:25 → 15:47:48
  0aa9b72515 | 1 | 16:30:22 → 16:30:44
  4cdff8dbfb | 1 | 16:30:43 → 16:38:18
  8f56964a3a | 1 | 16:38:17 → 16:40:04
  b835d7110b | 1 | 16:40:03 → 16:42:12
  da8bccffa4 | 1 | 16:42:11 → 16:56:59
  b1a4d89422 | 1 | 16:56:58 → 16:57:24
  1481635c9c | 1 | 16:57:23 → 16:58:00
  578aee89fa | 1 | 17:14:50 → 17:29:46
  b122257893 | 1 | 17:29:44 → 17:48:41
  b8c6bb409e | 1 | 17:48:40 → 18:10:25
  546483fb5d | 1 | 18:10:24 → 19:18:25
  7b3ae882e3 | 1 | 18:35:09 → 18:39:11
  f8f416132c | 1 | 18:39:10 → 18:47:45
  9b951a538d | 3 | 19:18:24 → 19:28:29
  e1fd0a42ab | 1 | 19:27:02 → 19:28:29
  3cb9216cbc | 1 | 19:56:05 → 19:58:02
  75c7ec5366 | 1 | 20:13:35 → 20:15:23
  3f32a01348 | 1 | 20:15:56 → 20:16:25
  a157421eb3 | 1 | 20:57:00 → 20:57:17
  1b08dd3a6a | 1 | 20:57:16 → 20:58:14
  e1beeed3ed | 1 | 20:58:13 → 21:00:36
  f36de2b143 | 1 | 21:00:35 → 21:01:15
  Razem: 37 (Tools tests 28, Rust renderer 2, Rust lint 2, Rust engine 2, Tauri gpu3d 1, MSRV 1 , Frontend v2 1).

PRZYCZYNA (dowód): reguła GitHub: grupa concurrency ma jeden przebieg w toku i co najwyżej jeden oczekujący; nowo dołączony oczekujący anuluje poprzedni oczekujący, zanim wystartuje. Przy grupie per-ref (`<workflow>-${{ github.ref }}`) każdy push na wip trafia do tej samej grupy, więc przy trzech pushach w trakcie jednego przebiegu środkowe są anulowane bez jobów. Potwierdzenie czasowe: przebieg Tools tests 443661c2e7 został anulowany 15:02:22, a w tym samym workflow utworzono f6bfc4d996 o 15:02:21; Rust engine 546483fb5d anulowany 19:18:25, a Rust engine 9b951a538d utworzony 19:18:24. Anulowanie przez cancel-in-progress (stara konfiguracja, 184 przebiegi) jest inną przyczyną i już nie dotyczy SHA z regułą.

POPRAWKA (K2): grupa na wip zawiera github.sha, więc każdy push ma własną grupę i nie zastępuje oczekującego przebiegu. Poza wip grupy są bez zmian. cancel-in-progress na wip nadal false.
  Koszt (do decyzji właściciela, nie blokuje): na wip przebiegi jednego SHA nie czekają już na poprzedni SHA, więc równolegle może działać więcej przebiegów (większe obciążenie runnerów i limit współbieżności planu). Ręczny przebieg tauri-gpu3d czeka tylko na przebieg tego samego SHA.
  Ograniczenie: poprawka działa dla pushy po scaleniu do wip. Przebiegi już zakolejkowane (SHA 8fb1330131 i starsze) nie są zmieniane. Stan origin wip w trakcie pracy: 49012d1684 (nie dotykany).

TESTY:
  - actionlint .github/workflows/*.yml: rc 0 (po zmianie i na bazie).
  - git diff --check: OK.
  - node --test tools/ci-cancel-wip.test.mjs: 8/8 pass (w tym nowe testy grup i 2 mutacje w pamięci).
  - Mutacja plikowa: tools-testy.yml z powrotem na `${{ github.ref }}` → node --test tools/ci-cancel-wip.test.mjs: 3 testy czerwone (6, 7, 8); plik przywrócony (cmp zgodny).
  - Wszystkie tools/**/*.test.mjs (25 plików, każdy osobnym node --test jak w tools-testy.yml): 0 fail w worktree; czas ścienny 1m15s, user 38,5s (inne tematy obciążają 4 rdzenie).
  - POMIAR PO vs PRZED dla całego zestawu tools NIE jest porównywalny: baza z `git archive HEAD tools .github` nie ma gra/, więc 11 plików web-compare kończy się błędem (33,6s, user 17,3s). Nie używam tej liczby jako dowodu.
  - Cargo/Tauri nie uruchamiane (brak zmian w Rust); CARGO_TARGET_DIR nie utworzony, nic do usunięcia.
  - Ostateczny efekt w CI na GitHubie nie został sprawdzony: push zabroniony. Brak dowodu live, że nowe przebiegi nie są anulowane.

K1 (tabela): powyżej. K3: actionlint, tools/*.test.mjs, git diff --check: zielone.

BLOKADY: brak. Ograniczenia: (1) brak weryfikacji live po pushu; (2) koszt równoległych przebiegów na wip (decyzja o planie runnerów, nie o progu CI); (3) poprawka nie cofa już zakolejkowanych przebiegów.

RUNDY: 1/10

NASTĘPNY KROK: Evaluator ocenia diff (allowlista: 13 workflow, tools/ci-cancel-wip.test.mjs, katalog runu). Po FC i integracji orkiestratora: push tylko po osobnej autoryzacji; po pushu sprawdzić na wip, że każdy nowy SHA ma przebieg.

DEPLOY/PUSH: NIE WYKONANO
