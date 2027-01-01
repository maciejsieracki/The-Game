# 13-final-control-r1 — R-CLAUDE-D5-BRAMKI-SCALENIE-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SCALENIE-20261231
GOAL: Scalić gałęzie claude-d5-kbp-fc (26d5e6ef31) i claude-d5-okol-fc (56d8fba45) w claude-wip/d5-bsc, bez konfliktu z rust-port-wip/civ3-claude-20261220, z zachowaniem bramki repin-render3, strażnika harnessu i trybu --wszystkie.
ZMIANY/COMMIT: stan oceniany d8955976986c4a094c838849ee78deef84eb50db (claude-wip/d5-bsc). Zakres diff vs baza 02f7587644: 39 plików. Wszystkie w allowliście (tools/**, .github/**, src-tauri/frontend-v2/tools/**, katalog runu) albo w plikach z merge (runy innych tematów z gałęzi kbp/okol: 30 plików dyspozycje/, wszystkie pod katalogiem `dyspozycje/autobot/runs/`). gra/: zero zmian (`git diff 02f7587644 HEAD -- gra` puste). Brak zmian w tym ocenieniu; worktree tymczasowy usunięty.

## Tabela kryteriów końca (K1–K3 z dispatchu; dopisków rund brak — dispatch ma tylko RUNDA 1/10)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: merge --no-ff kbp | `git show -s --format=%P 63d36f69d4` → parent 2 = `26d5e6ef31` = `origin/rust-port-wip/claude-d5-kbp-fc` (zweryfikowany po świeżym fetch) | spełnione |
| K1b: merge --no-ff okol po kbp | `git show -s --format=%P a38382b37e` → parenty `63d36f69d4` (1) i `56d8fba45` (2) = `origin/rust-port-wip/claude-d5-okol-fc` | spełnione |
| K1c: bramka repin-render3 zachowana | `git grep -n 'frontend-v2-repin-render3' HEAD -- tools/bramki-przed-push.map.json`: wpis w linii 246; workflow `frontend-v2.yml:203-204` | spełnione |
| K1d: strażnik harnessu zachowany | testy K2 harness (`tools/bramki-przed-push.test.mjs`, linie 870, 876) przechodzą w 902/902 (patrz K2) | spełnione |
| K1e: --wszystkie zachowany | `tools/bramki-przed-push.mjs` parsuje `--wszystkie` (linia 582); testy K1 --wszystkie przechodzą | spełnione |
| K1f: obie strony zachowane (brak zgubionych bramek i grup) | skrypt porównania: 51 bramek z każdej strony strony kbp i okol, `missing in HEAD: none`, grupy: `none`; HEAD ma 52 bramki | spełnione |
| K1g: obie strony zachowane (testy) | porównanie nazw `test('…')` w `tools/bramki-przed-push.test.mjs` i `tools/bramki-dlugie.test.mjs` z obu stron: jedyne brakujące to dwie nazwy (B1 i „repository: the real map…”), patrz uwaga U2 — zamienione świadomie przez D5-165 (7fa876d8b8); `ci-logi.test.mjs` i `ci-cancel-wip.test.mjs` bez braków | spełnione (z uwagą U2) |
| K2a: testy tools/**/*.test.mjs | `node --test $(git ls-files 'tools/*.test.mjs')`: tests 902, pass 902, fail 0, skipped 0 | spełnione |
| K2b: frontend-v2 testy po npm ci | `npm ci` w src-tauri/frontend-v2 (rc=0); polecenie bramki `frontend-v2-testy-node` z mapy: 1016 pass, 0 fail, 7 skipped, rc=0 (3m22s wall, user 4m56s) | spełnione |
| K2c: actionlint | `actionlint -no-color` w korzeniu repo: rc=0 | spełnione |
| K2d: check-dom-harness-ci | `node --test src-tauri/frontend-v2/tools/check-dom-harness-ci.test.mjs`: 22/22 pass; `node tools/check-dom-harness-ci.mjs`: rc=0 „ok; harness files reached from CI: 59” | spełnione |
| K2e: K-series z CI zielone | NIEMIERZALNE lokalnie (patrz sekcja „Niemierzalne”) | niemierzalne |
| K3: merge-tree z origin/rust-port-wip/civ3-claude-20261220 bez konfliktów | `git merge-tree --write-tree HEAD origin/rust-port-wip/civ3-claude-20261220`: exit 0, drzewo 41ef2e4e3a | spełnione |

Dodatkowo: `git diff --check 02f7587644 HEAD` → rc=2, dwa przypadki trailing whitespace (patrz N1). `tools/bramki-przed-push.map.json` parsuje się jako JSON.

### Niemierzalne
- K2e „K-series z CI zielone”: wynik CI powstaje dopiero po push na remote. Push jest zabroniony tej roli, a dla stanu d8955976 nie ma uruchomienia CI, więc nie da się tego zmierzyć w tym ocenieniu. Trzeba to sprawdzić w CI po integracji i przed READY_FOR_DEPLOY.

## Ocena zarzutów (numer = numer zarzutu; brak odpowiedzi liczy się jak PRZYJMUJĘ)

1. **ODDAL.** Teza „pole SHA to placeholder” jest fałszywa. `10-operator-r1.md`, linia 8 zawiera konkretny SHA `53521c7e53`. `git log -1 53521c7e53` potwierdza, że to commit „Raport Operatora R1: scalenie kbp i okol w d5-bsc (R-CLAUDE-D5-BRAMKI-SCALENIE-20261231)”, czyli commit tego raportu. Zdanie „SHA commita obrony nadaje orkiestrator” jest jawnym wskazaniem. Poprawka nie jest potrzebna.

2. **DO DECYZJI CZŁOWIEKA (niebloking).** Teza jest prawdziwa tylko częściowo. Skrypt `src-tauri/frontend-v2/tools/dom-harness/mutate-k08c-literals.mjs` kończy się EXIT 1 dla batcha `owned`, bo dwa wpisy (`k08b-owned.ts:78` i `:80`) mają status NIEZMIERZONO. To jest zamierzone: komentarz w linii 44–47 mówi „Status NIEZMIERZONO nie przechodzi bramki (exit 1)”, a `mutate-k08c-przezycia.json` przy tych wpisach mówi „Do decyzji orkiestratora”. Skrypt nie jest wpięty w `tools/bramki-przed-push.map.json` ani w `.github` (`git grep` nie znajduje odwołań), więc bramki nie blokuje. Wybór semantyki (EXIT 1 czy traktowanie NIEZMIERZONO z powodem jako dopuszczalne) jest decyzją narzędziową poza grą. Nie jest to blokada integracji.

3. **ODDAL.** Sprawdzone na stanie: `git config core.hooksPath` jest puste, nie ma `.husky/` ani `.githooks/`, a `git rev-parse --git-common-dir`/hooks zawiera tylko próbki. Nie było więc hooka do pominięcia. Uwaga jest już odnotowana w `10-operator-r1.md` (sekcja TESTY) i w `12-obrona-r1.md`. Nie wpływa na wynik. Jeśli orkiestrator chce wpisu w rejestrze, to zadanie rejestru, nie bramki.

## Uwagi FC (bez zarzutu)

- U1 (nit, pre-existing z gałęzi okol): `git diff --check 02f7587644 HEAD` zgłasza trailing whitespace w `dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-K08C-MUTANTY-20261231/12-obrona-r1.md`, linie 5 i 33. Nie blokuje integracji. Poprawka kosmetyczna, jeśli orkiestrator i tak dotyka tego pliku.
- U2 (informacyjna, nie defekt): w `tools/bramki-przed-push.test.mjs` test `B1: a change of frontend or locales selects the fast frontend gate and the long node test gate` (obecny na obu gałęziach) zniknął w HEAD i został zastąpiony testem `D5-165: …runs the fast frontend gate and the node test gate by default` (commit 7fa876d8b8, BRAMKI-FRONT). Stary test zakładał, że `frontend-v2-testy-node` jest długą bramką, a D5-165 zmienił to na szybką. Zamiana jest spójna z mapą w HEAD i z testami przechodzącymi. Analogicznie `repository: the real map has long gates for client, bridge and frontend…` w `tools/bramki-dlugie.test.mjs` ma w HEAD nową treść („frontend-* gates are all quick”). Sprawdzone: nie ma utraconego kryterium.
- U3 (informacyjna): merge wnosi 30 plików z katalogów runów innych tematów (kbp/okol). Są w zakresie „pliki z merge” allowlisty; nie są zmianą tego tematu.

## Werdykt

PASS-WITH-NOTES. Kryteria K1, K2 (poza K-series CI) i K3 są spełnione na d8955976986c4a094c838849ee78deef84eb50db. Zarzuty 1 i 3 są oddalone, zarzut 2 jest przekazany człowiekowi jako niebloking. Poprawki przed integracją nie są wymagane (defenseNeeded=false). Przed READY_FOR_DEPLOY trzeba sprawdzić zielone K-series w CI po integracji.

DEPLOY/PUSH: NIE WYKONANO
RUNDY: 1/10
NASTĘPNY KROK: orkiestrator integruje gałąź claude-wip/d5-bsc (integracja, nie deploy), a po integracji sprawdza zielone CI K-series.
