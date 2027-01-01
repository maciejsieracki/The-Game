STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ANULOWANIA-20261231
GOAL: Poz. 163. Sprawdzić concurrency na rust-port-wip/civ3-claude-20261220, tak aby każdy push na wip (albo ostatni z serii) dostawał pełny przebieg; K1 tabela anulowań z przyczyną, K2 poprawka i test z mutacją, K3 actionlint, tools/*.test.mjs, git diff --check.
ZMIANY/COMMIT: ocenione 97d1dee059e852b4c7826f321966541e758596e8 (gałąź claude-wip/d5-anul, baza f36de2b143). Diff względem bazy: 13 plików .github/workflows (actionlint, bridge-contract, cargo-locked, dependency-audit, frontend-v2, msrv, rust-engine, rust-lint, rust-renderer, tauri-gpu3d, tauri-windows-check, tauri-windows, tools-testy), tools/ci-cancel-wip.test.mjs, katalog runu (00-dispatch.md, 10-operator-r1.md). Wszystko w allowliście. Brak zmian w gra/. Zakres diffu zgodny z dispatchem; zmiana w każdym workflow to ta sama linia group: (plus komentarz i sufiks w tauri-gpu3d). cancel-in-progress na wip pozostaje false we wszystkich 13 plikach.
TESTY:
  - Świeży worktree /tmp/claude-0/s/978716030049/scratchpad/eval-5-CI-ANULOWANIA-20261231-r1 (detached 97d1dee059), usunięty po ocenie.
  - node --test tools/ci-cancel-wip.test.mjs: 8/8 pass.
  - Każdy plik find tools -name '*.test.mjs' (25 plików, także tools/i18n/ i głębiej) osobno przez node --test: 0 fail. Równolegle node --test tools/*.test.mjs (plik główny): 749 testów, 0 fail.
  - actionlint .github/workflows/*.yml: rc 0.
  - git diff --check f36de2b143 97d1dee059: rc 0 (czysto).
  - Mutacja realistyczna (moja, na kopii): tools-testy.yml linia 48 z powrotem na group: tools-testy-${{ github.workflow }}-${{ github.ref }} → czerwone 3 testy (6: 'the branch-rule workflows key the group by github.sha', 7, 8). Plik przywrócony z kopii, git status czysty.
  - Weryfikacja live (gh api, tylko odczyt): na wip po 14:35Z przebiegi cancelled mają created_at z przedziału 16:30:22–21:01:14Z, zgodnie z tabelą operatora (wzorzec: przebieg pending utworzony w sekundach przed późniejszym pushem w tym samym workflow; m.in. 443661c2e7 → f6bfc4d996 w 15:02, 546483fb5d → 9b951a538d w 19:18). Nie sprawdzałem per-przebieg, czy każdy miał 0 jobów (twierdzenie operatora niezweryfikowane co do jobów, zweryfikowane co do czasów).
  - Poprawki na GitHubie nie da się zweryfikować przed pushem (push zabroniony); dowód live po pushu pozostaje otwarty, zgodnie z raportem operatora.
  - Zgodność z dokumentacją GitHuba: w grupie concurrency jest co najwyżej jeden przebieg w toku i jeden oczekujący, a nowo dołączony oczekujący anuluje poprzedniego oczekującego. Diagnoza i poprawka (grupa z github.sha na wip, bez zmiany cancel-in-progress) są merytorycznie poprawne.
BLOKADY: brak blokad technicznych. Ograniczenia: brak live-dowodu po pushu; koszt równoległych przebiegów na wip (decyzja o limicie runnerów, nie blokuje).
RUNDY: 1/10
NASTĘPNY KROK: Obrona poprawia punkty 1–2 poniżej (nie zmieniają zachowania CI); następnie Final Control i integracja orkiestratora. Push wyłącznie po osobnej autoryzacji właściciela.
DEPLOY/PUSH: NIE WYKONANO

Ustalenia (defenseNeeded=true, wszystkie nit lub drobne uzupełnienia dokumentacji; żadna nie zmienia zachowania workflow):

1. Raport operatora, 10-operator-r1.md, tabela anulowań po scaleniu (sekcja „TABELA ANULOWANYCH PO SCALENIU”, koniec tabeli przy wierszu f36de2b143, 21:00:35 → 21:01:15): brakuje przebiegu 8fb1330131 (utworzony 2026-12-31 21:01:14Z, status cancelled wg gh api, workflow Tools tests). Oczekiwana poprawka: dopisać wiersz 8fb1330131 | 1 | 21:01:14 → (czas anulowania z gh api) i zaktualizować „Razem” oraz „Tools tests” (28 → 29, Razem 37 → 38), albo jawnie zaznaczyć, że tabela kończy się na snapshocie 21:01 i 8fb1330131 jest poza nim.
2. Raport operatora, sekcja „TABELA”: tabela nie ma kolumny workflow, więc podział „Tools tests 28, Rust renderer 2, Rust lint 2, Rust engine 2, Tauri gpu3d 1, MSRV 1, Frontend v2 1” nie daje się zweryfikować z wierszy. Oczekiwana poprawka: dodać kolumnę workflow (nazwa z gh api, pole name) albo zaznaczyć, że podział jest z zapytania gh api, a nie z tabeli.
3. tools/ci-cancel-wip.test.mjs:130-135, test 'mutation: a per-ref group on the branch is red': replace(GROUP_SHA_PART, "}}") zostawia w pliku `${{ }}` zamiast per-ref grupy (drugi replace nie trafia). Test jest czerwony, ale z innego powodu niż realny regres. Realny regres (github.ref }} bez części sha) łapie test 'the branch-rule workflows key the group by github.sha' (test 6) i mutacja tauri-gpu3d (test 8). Oczekiwana poprawka: mutacja powinna podmienić tylko część sha, np. text.replace(GROUP_SHA_PART, 'github.ref }}'), tak aby test 7 sprawdzał dokładnie per-ref grupę. Nie blokuje K2 (mutacja jest czerwona).
