STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-BRAMKI-REPIN-20261231
GOAL: Ustalić, które weryfikacje/selftesty repin są poza CI, wpiąć te, które przechodzą, czerwone opisać z przyczyną (00-dispatch, GOAL).
ZMIANY/COMMIT: gałąź claude-wip/d5-repinb, stan badany f4fecbcd6c207d88749b6110bd13114a59422048 (tip; patrz uwaga o SHA niżej). Baza 31236b43b4 (merge-base zgodny). Zakres: .github/workflows/frontend-v2.yml (+16), src-tauri/frontend-v2/tools/selftest-verify-repin-ui3d.mjs (import i18n-overlay.mjs, port-web-diff.mjs, kopia z dowiązaniami node_modules/locales), katalog runu. Zakres mieści się w allowlist (src-tauri/frontend-v2/{package.json,tools/**}, .github/workflows/frontend-v2.yml, katalog runu). gra/ nietknięte. git diff --check 31236b43b4..HEAD: czysto.

GOAL-zgodność: wpięty selftest ui3d przechodzi (kontrola EXIT=0, 10/10 mutacji wykrytych). Repin render3 jest czerwony i nie jest wpięty; opis przyczyny w wyjściu weryfikatora (patrz K1).

TABELA KRYTERIÓW (K1-K3 z dispatchu; brak dopisków rund poza rundą 1):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: lista verify/selftest repin: w check / w workflow / poza | Inwentarz: `grep` package.json (scripts verify:*, selftest:*) i `grep` po .github/workflows/*.yml. Wynik: verify-repin-ui2-copies.mjs, verify-repin-ui3-copies.mjs, verify-repin-r4-exclusions.mjs, verify-pin-copies.mjs, verify-port-completeness.mjs = w `npm run check`. selftest-verify-repin-ui3d.mjs (verify:repin-ui3d:self-test) = NIE w check, w workflow (nowy krok "Selftest weryfikatora repin ui3d", linia 165-179). verify-repin-render3-scope.mjs (verify:repin-render3) oraz jego --self-test (verify:repin-render3:mutate) = POZA (ani check, ani workflow). | spełnione (klasyfikacja kompletna; render3 opisany jako poza) |
| K2a: wpięte przechodzą | Kroki CI odtworzone lokalnie (env RUNNER_TEMP, GITHUB_WORKSPACE, NODE_OPTIONS z probe, git archive 9b019a7d8 gra/src gra/data, `npm run verify:repin-ui3d:self-test -- --web-dir`): exit 0, wall 28,3 s, user 21,4 s, sys 4,3 s; "KONTROLA EXIT=0 verify-repin-ui3-copies ... niezgodnych=0"; "przypadków=10 wykrytych=10 przeżyło=0". | spełnione |
| K2b: mutacja czerwieni przynajmniej jeden z każdego rodzaju | Wyjście selftestu: PORT-D N1-N6 (EXIT=1), DISJ N7, DUP N8, DEPS(ui3d) N9, SHA N10 — każdy EXIT=1 z właściwą regułą. | spełnione |
| K2c: wpięte szczelnie (odczyt repo i pin w CI) | `check-frontend-ci-paths.mjs --dynamic` na logu probe z kroku: "repo files read outside frontend-v2: 1; not covered by paths: 0", ok. `check-web-pins-ci.mjs --job frontend-v2`: "every pin named by a git call is listed for job frontend-v2", exit 0. | spełnione (lokalnie; na runnerze nieuruchomione) |
| K3a: npm run check | `npm run check` w src-tauri/frontend-v2 (po npm ci): exit 0. | spełnione |
| K3b: tools/*.test.mjs | `node --test tools/*.test.mjs`: tests 208, pass 203, fail 0, skipped 5, todo 0; exit 0. | spełnione |
| K3c: actionlint | `actionlint .github/workflows/frontend-v2.yml`: exit 0. | spełnione |
| K3d: git diff --check | `git diff --check 31236b43b4 HEAD`: exit 0 (brak uwag). | spełnione |
| Zakaz npm run build/dev w gra/ | Nie uruchamiano; diff nie dotyka gra/. | spełnione |
| Brak push/merge/PR/deploy | Nie wykonano. Usunięto własny worktree fc-CI-BRAMKI-REPIN-20261231-r1 (git worktree remove). Nie użyto cargo (brak bramek cargo w dispatchu). | spełnione |

Kryteria niemierzalne tutaj: wynik pierwszego przebiegu CI na runnerze (czas kroku selftestu w 5-minutowym timeoucie, odczyty/pinów w środowisku GitHub). Powód: brak dostępu do runnera; nie wolno puszczać rerunów CI (dispatch, GRANICE).

ZARZUTY (rozstrzygnięcie per numer):
1. Brak wad w zakresie tematu. Zweryfikowane: selftest 10/10, check zielony, testy tools zielone, actionlint czysty. Rozstrzygnięcie: ODDAL (nie ma wady do naprawy).
2. Krok selftestu ui3d nie był uruchomiony na runnerze CI; lokalnie 28 s wall (dispatch podaje 27 s), timeout 5 min. Zweryfikowane lokalnie (K2a), na CI nie. Rozstrzygnięcie: ODDAL jako niebloker; warunek: sprawdzić czas kroku po pierwszym przebiegu CI (nie blokuje integracji).
3. verify-repin-render3-scope czerwony (2 FAIL: rust-port/renderer/src/gpu/part_lod.rs i token_signs.rs zawierają "smallPartLod", a manifest ma status L3 ODLOZONA; C3). Zweryfikowane: `npm run verify:repin-render3` exit 1, `verify:repin-render3:mutate` exit 2 (własny selftest odmawia przy czerwonym przebiegu bazowym). Weryfikator poza check i workflow, zgodnie z GOAL. Rozstrzygnięcie: DO DECYZJI CZŁOWIEKA (właściciel planu/manifestu decyduje: czy luka L3 została podjęta, czy manifest/plan ma być zaktualizowany). Poza tym tematem, nie blokuje integracji wpięcia ui3d.

USTALENIA DODATKOWE (nie zarzuty, bez wpływu na werdykt):
- Stan końcowy w dispatchu (f4fecbcd6c4d2b2a2a1e3b7c0a6d1e8f5c9b0a21) nie istnieje w repo; prefiks pasuje do tipu gałęzi f4fecbcd6c207d88749b6110bd13114a59422048 (git rev-parse). Badano tip gałęzi. Do poprawienia w następnym dispatchu, nie w kodzie.
- Nie czytano katalogu raportów Operatora/Obrony (zakaz z zadania), więc nie sprawdzono, czy opis przyczyny render3 jest tam zapisany. Przyczyna jest widoczna w wyjściu weryfikatora (zob. zarzut 3).

BLOKADY: brak blokad technicznych. Jedyna otwarta sprawa: decyzja właściciela dotycząca render3 (zarzut 3).

RUNDY: 1/10. Werdykt bez poprawek kodu; defenseNeeded=false.

NASTĘPNY KROK: integracja orkiestratora (po Final Control), bez zmian w kodzie tematu; decyzja właściciela w sprawie render3 jako osobny temat; po pierwszym przebiegu CI potwierdzić czas kroku selftestu ui3d.

DEPLOY/PUSH: NIE WYKONANO
