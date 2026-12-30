STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKA-KOD-EN-NA-WIP-20261225
GOAL: Bramka języka kodu (`i18n-kod-en`) na tipie wip kończy się w kilka sekund i nie zgłasza linii, których uruchamiający nie dodał; na gałęzi z własnymi zmianami wykrywa to samo co dziś.
ZMIANY/COMMIT: ocenianym commitem jest 3e286d82913476e1171595dff9334e1e55b1e890 (dopisek działu, gałąź claude-wip/d5-kod-en-wip). Diff względem bazy dopisku 8d8cccf419 (wip): 4 pliki, wszystkie w allowliście lub w katalogu runu: tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKA-KOD-EN-NA-WIP-20261225/00-dispatch.md, .../10-operator-r1.md. Sam commit 3e286d82 zmienia tylko 00-dispatch.md (+3 linie). Brak zmian w gra/, workflow, tools/bramki-przed-push.map.json, tools/bramki-przed-push.mjs. Kod z commitu 78b360569c (Operator). Ewaluator nie commitował i nie zmieniał kodu.
TESTY:
- `node --test tools/i18n/check-new-code-en.test.mjs`: 115/115, 0 fail.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 486/486, 0 fail (raport Operatora podał 405; liczba wzrosła po scaleniu wip).
- `git diff --check 8e2d54576378891c1c77c1586ab45aee17df3bd4 3e286d82913476e1171595dff9334e1e55b1e890`: czysto.
- `node tools/i18n/check-new-code-en.mjs --base 8e2d54576378891c1c77c1586ab45aee17df3bd4`: rc 0, 0 trafień, 1 ostrzeżenie, 2307 linii in-scope w 25 plikach, 4 własne commity (Operator podał 105 linii w 2 plikach, ale to pomiar sprzed scalenia wip).
- Bramka z tools/bramki-przed-push.map.json (`i18n-kod-en`, bez --own-branch), pomiary we własnych worktree Ewaluatora (kod 3e286d82 jest w worktree, tip wip 6db6401526 w drugim worktree; klon z lokalną gałęzią odrzucony, bo płytki; stan lokalnej gałęzi symulowany przez --own-branch o tej samej nazwie, którą orkiestrator dostaje z currentBranchOf):
  | Przypadek | Kod | Stan HEAD | Wynik | real / user | rc |
  |---|---|---|---|---|---|
  | P0 PRZED: tip wip 6db6401526, odłączony | kod sprzed zmiany (6db6401526) | detached | 17981 trafień, baza origin/main, 1215 commitów | 152,6 s / 130,1 s | 1 |
  | P1 tip wip 6db6401526, odłączony | 3e286d82 | detached | 0 trafień, baza = tip wip, nota "no own lines" | 0,38 s / 0,34 s | 0 |
  | P2 tip wip 6db6401526, gałąź o nazwie rust-port-wip/civ3-claude-20261220 | 3e286d82 | branch = nazwa kandydata | 17981 trafień, baza origin/main, 1215 commitów | 161 s / 136 s | 1 |
  | P3 tip wip 6db6401526, own-branch claude-wip/d5-fresh-r1 (nowa nazwa) | 3e286d82 | nazwa inna niż wip | 0 trafień, baza = tip wip | 0,41 s / 0,35 s | 0 |
  | P4 HEAD 3e286d82 (dział po scaleniu wip), odłączony | 3e286d82 | detached | 0 trafień, 105 linii in-scope w 2 plikach, 4 własne commity, baza = tip wip (5 commitów) | 0,42 s / 0,34 s | 0 |
- Scalenie lokalne (--check-merged-side) bez refu wip: pokryte testem "H4 merge head without any wip ref" (przechodzi w 115/115); nie powtórzono pomiaru na prawdziwym scaleniu.
- actionlint: nie uruchamiano, workflow nie zmieniony.
- Cargo: nie dotyczy.

BLOKADY: brak blokad technicznych. Ustalenie merytoryczne poniżej (pkt 1–3) blokuje PASS.

Odpowiedź na pytanie z dopisku działu: GOAL i H3 są spełnione dla polecenia z mapy tylko wtedy, gdy HEAD jest odłączony albo leży na gałęzi o innej nazwie (P1, P3, P4). Na gałęzi o nazwie kandydata wip, na jej tipie (układ orkiestratora, P2), nie są spełnione: wynik to 17981 trafień w 161 s, czyli ten sam błąd co PRZED.

Ocena poszczególnych kryteriów:
- H1: pomiar PRZED powtórzony (P0) i zgodny z raportem Operatora (17981 trafień, ok. 150 s wobec 118 s na starszym tipie).
- H2: przyczyna potwierdzona w kodzie: sprzed zmiany `if (sha === headSha || sha === fallbackSha)` (chooseZeroBase) i `if (sha !== headSha)` (candidateTips); po zmianie kandydat na HEAD jest pomijany tylko gdy jest "own" (isOwnCandidate), a own jest wyprowadzany z bieżącej gałęzi (pkt 1).
- H3: NIE SPEŁNIONE dla układu z gałęzią o nazwie wip (P2), SPEŁNIONE dla P1, P3, P4.
- H4: spełnione (test i kod), nie zmierzono na prawdziwym scaleniu.
- H5: nie powtórzono pełnej tabeli R1–R8 Operatora; przechodzi test "H3 push of the wip branch itself" (jawny --own-branch, zachowanie CI). Przyjęto tabelę Operatora, z zastrzeżeniem.
- H6: nie powtórzono tabeli mutacji; testy jednostkowe (115/115, w tym kontrola z trafieniem polskiej linii w commicie własnym) przechodzą. Przyjęto z zastrzeżeniem.
- H7: spełnione (pkt 2 poniżej dotyczy opisu, nie testów zielonych).

FINDINGS:
1. tools/i18n/check-new-code-en.mjs:1448-1449 (runCli: `if (!opts.ownBranch) opts.ownBranch = currentBranchOf(opts.repo);`) razem z tools/i18n/check-new-code-en.mjs:628 (chooseZeroBase) i :679 (candidateTips), które pomijają kandydata na HEAD tylko gdy isOwnCandidate. Lokalne uruchomienie na gałęzi o nazwie `rust-port-wip/civ3-claude-20261220`, z HEAD na tipie wip 6db6401526 (polecenie z mapy bez flagi), liczy 17981 trafień, 161 s, rc 1 (P2). Ten sam tip odłączony daje 0 trafień w 0,4 s (P1). Łamie GOAL i H3. Uzasadnienie "celowo" z R-a nie jest wystarczające: CI przekazuje --own-branch jawnie, więc lokalne uruchomienie nie powinno wyprowadzać ownBranch z bieżącej gałęzi (usunąć inferencję w runCli, zostawić tylko jawny --own-branch albo LANG_LINT_OWN_BRANCH). Kandydat na HEAD, który nie jest jawnie własny, ma być pomijany jak w P1. Po poprawce: ponowić P0–P4 oraz test "H3 push of the wip branch itself" (musi przejść bez zmian).
2. Nieprawdziwe opisy po zmianie: tools/i18n/check-new-code-en.mjs:44 ("The own branch ... does not change which commits are counted"), tools/i18n/check-new-code-en.mjs:1435-1437 ("The name no longer changes which commits are counted ... a local run gives the same count with or without it") oraz tools/bramki-przed-push.map.json:524 (pole "powod": "Flaga --own-branch nie zmienia wyniku: CI podaje ja z GitHub, lokalnie nie jest potrzebna" i opis wykluczeń dla gałęzi bez refu). P1 i P2 pokazują, że nazwa gałęzi zmienia wynik. Poprawić po poprawce z pkt 1.
3. Luka testowa: tools/i18n/check-new-code-en.test.mjs:1632-1652 ("H3 fresh branch at the wip tip") używa gałęzi o nazwie `fresh`, więc nie pokrywa P2. Dodać test: HEAD na gałęzi o nazwie kandydata wip (bez --own-branch, tak jak w mapie) na tipie wip → 0 trafień, baza = tip wip, nota "no own lines"; plus kontrola: polska linia w nowym commicie tej gałęzi nadal daje trafienie. Na obecnym kodzie ten test powinien być czerwony (dowód luki).

NASTĘPNY KROK: Obrona (Operator, ten sam ID, ta sama gałąź) poprawia pkt 1–3 w tools/i18n/check-new-code-en.mjs, check-new-code-en.test.mjs (ewentualnie tools/bramki-przed-push.map.json tylko dla opisu w pkt 2); potem kolejny Evaluator (runda 2/5) z tymi samymi pomiarami P0–P4. Nie zmieniać zachowania CI (H5). Final Control dopiero po PASS.
RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO
