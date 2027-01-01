STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-LOGI-NAZWY-20261231
GOAL: Strażnik logów (tools/ci-logi-guard.mjs) wykrywa kolizje nazw run-logged.sh składanych w pętlach (poz. 191); wrapper nie nadpisuje logu po cichu.
ZMIANY/COMMIT: Badany stan 6cc9ff6c01171ec509d9d332f4bd59c990d85724 (gałąź claude-wip/d5-lnaz). merge-base z bazą 02f7587644 = 02f7587644. Zmienione pliki poza runem: .github/workflows/tools-testy.yml, tools/ci-logi-guard.mjs, tools/ci-logi.test.mjs (wszystkie w allowliście). gra/: 0 zmian. git diff --check 02f7587644..HEAD: czysto. Nie commituję, nie pushuję, nie zmieniam kodu.
TESTY: patrz tabela K1 poniżej oraz sekcja "Pomiary". Wynik zbiorczy: 26/26 plików tools/**/*.test.mjs zielonych (0 fail), actionlint 1.7.12 na .github/workflows/*.yml rc=0, guard na repo rc=0 ("ok (14 workflows, 34 jobs)"), ci-logi.test.mjs 22/22.
BLOKADY: brak blokad technicznych. Ustalenie poza tematem (zarzut 2) nie blokuje K1-K3.
RUNDY: 1/10
NASTĘPNY KROK: Obrona r2 naprawia ustalenie FC-3 (tools/ci-logi-guard.mjs, nameCollisions: mapowanie pętli po zmiennej w obrębie joba). Po naprawie: ponowny Evaluator i Final Control z tym samym ID. Zarzut 2 do osobnego tematu (poza tym tematem).
DEPLOY/PUSH: NIE WYKONANO

---

## Kryteria końca (K1-K3 z dispatchu; brak dopisków rund w dispatchu)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: lista miejsc z nazwą dynamiczną (plik:linia) | `grep -rnE 'run-logged\.sh\s+"?[^ ]*\$\|"\$rl"\s+"\$name"' .github/workflows/` -> 2 miejsca: tools-testy.yml:108 (`"$rl" "$name"`, NAME = node-test-NNN-<ścieżka>, pętla tools-testy.yml:101 po 26 plikach) oraz frontend-v2.yml:418 (`dom-repin-$h`, pętla frontend-v2.yml:417 po 4 słowach: run-repin-ui2c, run-repin-ui3b, run-repin-ui3c, run-repin-ui3d) | spełnione |
| K1: czy dziś gdzieś się powtarzają | Nazwy z tools-testy: 26 plików, NNN unikalne z konstrukcji; zduplikowanych nazw po samej sanityzacji `tr` także 0 (`git ls-files` + `tr -c | sort | uniq -d` = 0). Nazwy repin: dom-repin-run-repin-{ui2c,ui3b,ui3c,ui3d}, brak powtórzeń i brak kolizji ze statycznymi NAME joba frontend-v2 (guard = ok). Statyczne NAME: 67 wywołań run-logged.sh w .github/workflows, brak kolizji w obrębie joba (guard = ok) | spełnione |
| K2: strażnik czerwienieje przy kolizji statycznej | Test "two static NAMEs that are equal in one job" (ci-logi.test.mjs:164) przechodzi; mutacja M1 (zdublowane cargo-locked-guard-self-test w cargo-locked.yml) -> exit 1, komunikat "reuses run-logged.sh NAME" | spełnione |
| K2: strażnik czerwienieje przy kolizji rozwiniętej z pętli o stałej liście | Testy ci-logi.test.mjs:177 i :184 przechodzą; mutacja M2 (statyczny dom-repin-run-repin-ui3d w jobie frontend-v2) -> exit 1. Ale: przypadek dwóch pętli o tej samej zmiennej w jednym jobie NIE czerwienieje (M4, patrz FC-3) | niespełnione w przypadku brzegowym (FC-3); spełnione dla obecnych workflow |
| K2: przypadki nierozwiązywalne statycznie: wrapper nie nadpisuje po cichu, dopisuje, z testem | run-logged.sh:36 `tee -a`; test ci-logi.test.mjs:198 "the wrapper appends to a reused NAME" przechodzi (log = "first\nsecond\n") | spełnione |
| K3: mutacje czerwienią | M1 (statyczny duplikat) exit 1; M2 (kolizja z rozwiniętej pętli) exit 1; M3 (dwie nazwy z pętli, kolizja przez zmienną) exit 1; mutacje na kopiach poza worktree, bez git checkout | spełnione |
| K3: actionlint zielony | `actionlint .github/workflows/*.yml` -> rc=0 (actionlint 1.7.12) | spełnione |
| K3: tools/**/*.test.mjs zielone | 26 plików, `node --test <plik>` każdy rc=0; łącznie np. ci-logi 22/22, bramki-przed-push 73/73, rust-lint-coverage 229/229, i18n/check-new-code-en 122/122 | spełnione |
| Zakres: allowlista tools/**, .github/scripts/**, .github/workflows/**, katalog runu | Zmienione pliki: 3 pliki poza runem (wyżej) + pliki katalogu runu; gra/: 0 | spełnione |

Kryteria niemierzalne: brak. Kryterium "usuń worktree po bramkach" dotyczy Cargo (nieużywany w tej rundzie).

## Pomiary dodatkowe

- Worktree FC (fc-5-CI-LOGI-NAZWY-20261231-r1) utworzony na 6cc9ff6c, po bramkach usunięty (`git worktree remove --force`, `prune`). Pliki mutacji i wyjścia testów usunięte.
- Obecność tools/dom-harness: `git ls-files | grep '^tools/dom'` = 0; `git show 02f7587644:tools/dom-harness` i `29ef628eb6:tools/dom-harness` -> fatal (brak). W .github/workflows odwołania do dom-harness: 40 linii (m.in. frontend-v2.yml:255-304, 333, 418).

## Ustalenia FC (wpisane do werdyktu)

FC-3 (nowe, nie z zarzutów; w zakresie tematu, K2): tools/ci-logi-guard.mjs, funkcja nameCollisions (linie ~100-129). Mapa `loops` jest budowana po zmiennej (`loops.set(loop[1], ...)`) dla całego joba i nadpisywana przez kolejną pętlę o tej samej zmiennej. Wszystkie wywołania są potem rozwijane po ostatniej liście. Odtworzenie (job z pętlą A `for h in one two; do run-logged.sh dom-$h`, pętlą B `for h in three; do echo; done`, krokiem D `run-logged.sh dom-one`): findViolations = [] (brak wykrycia kolizji dom-one z A). Skutek: dwa wywołania wrappera z tą samą nazwą w jednym jobie mogą dopisać do tego samego logu bez czerwieni. Stan repo: aktualnie w całym .github/workflows jest jedna pętla `for h` z run-logged (frontend-v2.yml:417), więc defekt jest utajony i nie zmienia wyniku dzisiejszego workflow. Poprawka (Obrona r2): rozwijać każde wywołanie po pętli najbliżej wcześniejszej w kolejności tekstu (stos lub mapa zmienna->lista aktualizowana w kolejności linii), plus test w ci-logi.test.mjs dla dwóch pętli o tej samej zmiennej (kolizja z pierwszej pętli czerwienieje).

## Werdykty zarzutów

1. Zarzut 1 (tools-testy.yml, nazwa z pętli plikowej nieobjęta regułą 5): ODDAL. Teza o sanityzacji nieinjektywnej jest prawdziwa dla stanu sprzed fd27dd0187 (tools/a/b.test.mjs i tools/a_b.test.mjs dają ten sam ciąg). W badanym stanie NAME ma prefiks numeru: `node-test-$(printf '%03d' "$file_no")-...` (tools-testy.yml:96-99). Numer jest unikalny dla każdego pliku, więc nazwa jest injektywna z konstrukcji; dziś 26 nazw, 0 kolizji. Brak powodu na osobny temat o nazewnictwie. Luka w tym, że guard nie sprawdza nazw rozwijanych w runtime, nie ma wpływu na K1-K3 (wrapper dopisuje, a nazwy są unikalne).

2. Zarzut 2 (brak tools/dom-harness/, odwołania w frontend-v2.yml): ODDAL w tym temacie. Teza jest prawdziwa: katalogu nie ma w 02f7587644 ani w 29ef628eb6 (ani w 6cc9ff6c), a frontend-v2.yml odwołuje się do niego w liniach 255-304, 333, 418. Problem istnieje przed tym diffem i leży poza allowlistą tematu. Do zgłoszenia w orkiestratorze jako osobny temat; wymaga decyzji właściciela (przywrócić katalog czy usunąć odwołania). Nie blokuje tego tematu.

3. FC-3 (ustalenie Final Control, mapowanie pętli po zmiennej): NAPRAW w Obronie r2, patrz wyżej. Nie blokuje merytorycznie K1 ani obecnych workflow, ale K2 w tym przypadku brzegowym nie jest spełnione, a poprawka mieści się w allowliście.

## Werdykt

PASS-WITH-NOTES: K1 spełnione; K2 spełnione dla obecnych workflow i testów, z ustaleniem FC-3 w przypadku brzegowym (dwie pętle o tej samej zmiennej w jobie); K3 spełnione (mutacje, actionlint, 26/26 testów tools). defenseNeeded=true wyłącznie z powodu FC-3.

DEPLOY/PUSH: NIE WYKONANO
