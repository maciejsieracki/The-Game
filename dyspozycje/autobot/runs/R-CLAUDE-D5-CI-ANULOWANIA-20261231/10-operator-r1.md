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
  - po scaleniu ci-cancel (1a0a5c76d2, 14:35:23Z): 37 anulowanych w snapshocie (38 po dopisaniu 8fb1330131, patrz tabela), WSZYSTKIE na SHA z regułą wip, WSZYSTKIE z 0 jobami (przebieg nigdy nie wystartował).
  - po 14:35Z w próbce: 141 przebiegów = 79 success, 13 failure, 37 cancelled, 12 w toku/w kolejce.

TABELA ANULOWANYCH PO SCALENIU (przyczyna: pending zastąpiony przez późniejszy pending w tej samej grupie concurrency; 0 jobów)
Źródło: gh api repos/maciejsieracki/The-Game/actions/runs?branch=rust-port-wip/civ3-claude-20261220 (odczyt), filtr conclusion=cancelled i created_at >= 14:35:23Z (scalenie 1a0a5c76d2). Kolumna workflow to plik z pola name. Tabela ma 38 przebiegów: 37 ze snapshotu operatora (do 21:01:15Z) plus 8fb1330131 (utworzony 21:01:14Z, anulowany 21:01:55Z), dopisany w rundzie 1 po zarzucie Evaluatora 1.

| # | SHA | workflow (plik) | run id | utworzony (UTC) | anulowany (UTC, updated_at) |
|---|---|---|---|---|---|
| 1 | 1a0a5c76d2 | tools-testy.yml | 52982856648 | 14:35:23 | 14:51:22 |
| 2 | e42bc9cf78 | tools-testy.yml | 52985182816 | 14:51:21 | 14:54:05 |
| 3 | e42bc9cf78 | rust-lint.yml | 52985182647 | 14:51:21 | 15:25:58 |
| 4 | e42bc9cf78 | frontend-v2.yml | 52985182648 | 14:51:21 | 15:25:58 |
| 5 | e42bc9cf78 | rust-renderer.yml | 52985182683 | 14:51:21 | 15:25:58 |
| 6 | e42bc9cf78 | tauri-gpu3d.yml | 52985182690 | 14:51:21 | 15:25:58 |
| 7 | e42bc9cf78 | msrv.yml | 52985182713 | 14:51:21 | 15:25:58 |
| 8 | 443661c2e7 | tools-testy.yml | 52985574293 | 14:54:03 | 15:02:22 |
| 9 | f6bfc4d996 | tools-testy.yml | 52986784659 | 15:02:21 | 15:02:44 |
| 10 | 643b2578d6 | tools-testy.yml | 52989939978 | 15:23:14 | 15:25:03 |
| 11 | 0194bd9b35 | tools-testy.yml | 52990209053 | 15:25:02 | 15:25:58 |
| 12 | 0d5dbe1a0d | tools-testy.yml | 52992569033 | 15:40:52 | 15:42:26 |
| 13 | bd7a1f49f2 | tools-testy.yml | 52992797216 | 15:42:25 | 15:47:48 |
| 14 | 0aa9b72515 | tools-testy.yml | 52999940196 | 16:30:22 | 16:30:44 |
| 15 | 4cdff8dbfb | tools-testy.yml | 52999997857 | 16:30:43 | 16:38:18 |
| 16 | 8f56964a3a | tools-testy.yml | 53001141106 | 16:38:17 | 16:40:04 |
| 17 | b835d7110b | tools-testy.yml | 53001394063 | 16:40:03 | 16:42:12 |
| 18 | da8bccffa4 | tools-testy.yml | 53001714441 | 16:42:11 | 16:56:59 |
| 19 | b1a4d89422 | tools-testy.yml | 53003865974 | 16:56:58 | 16:57:24 |
| 20 | 1481635c9c | tools-testy.yml | 53003921671 | 16:57:23 | 16:58:00 |
| 21 | 578aee89fa | tools-testy.yml | 53006504278 | 17:14:50 | 17:29:46 |
| 22 | b122257893 | tools-testy.yml | 53008671279 | 17:29:44 | 17:48:41 |
| 23 | b8c6bb409e | tools-testy.yml | 53011391851 | 17:48:40 | 18:10:25 |
| 24 | 546483fb5d | rust-engine.yml | 53014496656 | 18:10:24 | 19:18:25 |
| 25 | 7b3ae882e3 | tools-testy.yml | 53018041120 | 18:35:09 | 18:39:11 |
| 26 | f8f416132c | tools-testy.yml | 53018596458 | 18:39:10 | 18:47:45 |
| 27 | 9b951a538d | rust-engine.yml | 53024056486 | 19:18:24 | 19:28:29 |
| 28 | 9b951a538d | rust-lint.yml | 53024056505 | 19:18:24 | 19:28:29 |
| 29 | 9b951a538d | rust-renderer.yml | 53024056573 | 19:18:24 | 19:28:29 |
| 30 | e1fd0a42ab | tools-testy.yml | 53025244478 | 19:27:02 | 19:28:29 |
| 31 | 3cb9216cbc | tools-testy.yml | 53029101823 | 19:56:05 | 19:58:02 |
| 32 | 75c7ec5366 | tools-testy.yml | 53031446654 | 20:13:35 | 20:15:23 |
| 33 | 3f32a01348 | tools-testy.yml | 53031772802 | 20:15:56 | 20:16:25 |
| 34 | a157421eb3 | tools-testy.yml | 53037097090 | 20:57:00 | 20:57:17 |
| 35 | 1b08dd3a6a | tools-testy.yml | 53037129135 | 20:57:16 | 20:58:14 |
| 36 | e1beeed3ed | tools-testy.yml | 53037245774 | 20:58:13 | 21:00:36 |
| 37 | f36de2b143 | tools-testy.yml | 53037546385 | 21:00:35 | 21:01:15 |
| 38 | 8fb1330131 | tools-testy.yml | 53037643915 | 21:01:14 | 21:01:55 |

Razem: 38 (tools-testy.yml 29, rust-renderer.yml 2, rust-lint.yml 2, rust-engine.yml 2, tauri-gpu3d.yml 1, msrv.yml 1, frontend-v2.yml 1). Liczba 37 w linii „po scaleniu” wyżej to stan snapshotu operatora; 38 to stan po dopisaniu 8fb1330131.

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
