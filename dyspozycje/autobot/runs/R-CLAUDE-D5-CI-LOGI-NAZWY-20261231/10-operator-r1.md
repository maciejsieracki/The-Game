# 10-operator-r1 — R-CLAUDE-D5-CI-LOGI-NAZWY-20261231

STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-LOGI-NAZWY-20261231
GOAL: Poz. 191: strażnik logów (tools/ci-logi-guard.mjs) ma wykrywać kolizje nazw logów run-logged.sh w obrębie joba, w tym nazwy rozwinięte z pętli o stałej liście; nazwy nierozwiązywalne statycznie są obsługiwane przez run-logged.sh (dopisuje, nie nadpisuje), z testem.
ZMIANY/COMMIT: allowlista: tools/ci-logi-guard.mjs, tools/ci-logi.test.mjs, katalog runu (dyspozycje/autobot/runs/R-CLAUDE-D5-CI-LOGI-NAZWY-20261231/10-operator-r1.md). Brak zmian w .github/workflows/ i .github/scripts/ (nie były potrzebne: dziś brak kolizji). Gałąź claude-wip/d5-lnaz, baza 02f7587644, commit: ostatni commit tej gałęzi (SHA w odpowiedzi StructuredOutput). gra/ nietknięta.

## K1 — inwentarz nazw dynamicznych (pomiar PRZED)

Pomiar: skrypt pomocniczy poza repo (scratchpad) przeszedł 14 workflow; wywołania run-logged.sh z nazwą i bez komentarzy.

- Wywołania z nazwą statyczną: 62 (łącznie 63 wywołania z pierwszym dopasowaniem na linii, w tym 1 dynamiczne poniżej; grep zwraca 79 linii, bo obejmuje komentarze i linie z `run-logged.sh` w tekście). Wywołanie z pętli tools-testy (punkt 2) nie trafia w ten regex.
- Nazwy dynamiczne (miejsca plik:linia):
  1. `.github/workflows/frontend-v2.yml:418` (job frontend-v2, krok "Harnesy repin"): `dom-repin-$h`, pętla `for h in run-repin-ui2c run-repin-ui3b run-repin-ui3c run-repin-ui3d` (linia 417). Lista stała, 4 słowa. Rozwinięte nazwy: dom-repin-run-repin-ui2c, -ui3b, -ui3c, -ui3d.
  2. `.github/workflows/tools-testy.yml:93-100` (job tools-testy): `name="node-test-$(printf '%s' "$file" | tr -c 'A-Za-z0-9._-' '_')"`, wywołanie `"$rl" "$name" node --test "$file"`. Lista plików dynamiczna (26 plików z `find tools -name '*.test.mjs'`). Ta nazwa nie jest rozwiązywalna statycznie i nie przechodzi przez regex wywołań run-logged.sh w strażniku (wywołanie idzie przez zmienną $rl).
- Kolizje dziś: brak. Statyczne nazwy w każdym jobie są unikalne (0 duplikatów); rozwinięte nazwy repin są unikalne; 26 nazw tools-testy po sanityzacji jest unikalnych (sprawdzone uniq -d).
- Ryzyko ukryte (nie występuje dziś): sanityzacja `tr` nie jest różnowartościowa. Np. `tools/a/b.test.mjs` i `tools/a_b.test.mjs` dają tę samą nazwę; wtedy run-logged.sh dopisze do jednego logu (tee -a) i liczniki awk w kroku tools-testy wezmą wartości z ostatniego przebiegu. Zgłaszam jako ryzyko, bez zmiany workflow (w tej rundzie).

## K2 — zmiany

1. `tools/ci-logi-guard.mjs`: nowa reguła 5 (`nameCollisions`, wołana per job w `findViolations`):
   - wywołania run-logged.sh wyciągane z linii niebędących komentarzem;
   - nazwa z jedną zmienną `$VAR` jest rozwijana po słowach pętli `for VAR in SŁOWA; do` z tego samego joba;
   - nazwa bez rozwiązania (np. z `$name` ustawianego w pętli plikowej, bez `for`) jest pomijana: ochronę daje run-logged.sh (dopisuje);
   - kolizja (ta sama nazwa rozwinięta dwa razy w jobie) = naruszenie: `plik:linia: job J reuses run-logged.sh NAME X (first at line N); the log would be appended to`.
   - Pętla z powtórzonym słowem też daje naruszenie.
2. `tools/ci-logi.test.mjs`: 6 nowych testów:
   - dwie statyczne nazwy równe w jobie -> naruszenie;
   - ta sama nazwa w dwóch jobach -> brak naruszenia;
   - nazwa z pętli kolidująca z nazwą statyczną -> naruszenie;
   - powtórzone słowo w pętli -> naruszenie;
   - pętla o różnych słowach i nazwa z ścieżki pliku -> brak naruszenia;
   - run-logged.sh przy ponownym użyciu NAME dopisuje do logu (test zachowania wrappera, nie nadpisuje).
3. Workflow i run-logged.sh bez zmian: dziś nie ma kolizji, a wrapper już dopisuje (`tee -a`), więc K2 dla nazw nierozwiązywalnych jest spełnione testem wrappera.

## K3 — mutacje (na kopiach .github, w scratchpadzie; oryginał nietknięty)

- M1: w `frontend-v2.yml:417` lista pętli z powtórzonym `run-repin-ui2c` (zamiast ui3d) -> strażnik EXIT 1: `frontend-v2.yml:418: job frontend-v2 reuses run-logged.sh NAME dom-repin-run-repin-ui2c (first at line 418)`.
- M2: w `frontend-v2.yml` po linii 418 dodane statyczne wywołanie `dom-repin-run-repin-ui3d` -> EXIT 1, `frontend-v2.yml:419 ... reuses ... (first at line 418)`.
- M3: w `rust-engine.yml:118` nazwa `engine-bench-release` zmieniona na `engine-parity` (kolizja z linią 97 w tym samym jobie `linux`) -> EXIT 1, `rust-engine.yml:118: job linux reuses run-logged.sh NAME engine-parity (first at line 97)`.
- M4 (kontrola, bez zmiany treści): kopia bez mutacji -> EXIT 0, `ok (14 workflows, 34 jobs)`.

## TESTY (pomiar PRZED i PO)

- Przed: `node --test tools/ci-logi.test.mjs` 16/16 pass; wszystkie `tools/**/*.test.mjs` (26 plików): 891 pass, 0 fail, real 35.3 s, user 33.2 s, sys 13.6 s (obciążenie równoległe innych tematów, czasy porównywalne tylko orientacyjnie).
- Po: `node --test tools/ci-logi.test.mjs` 22/22 pass; wszystkie `tools/**/*.test.mjs`: 897 pass, 0 fail, real 36.2 s, user 33.4 s, sys 12.6 s.
- `actionlint .github/workflows/*.yml`: EXIT 0 (przed i po; workflow nietknięte).
- `node tools/ci-logi-guard.mjs` na worktree: EXIT 0, `ok (14 workflows, 34 jobs)`.
- `git diff --check`: czysto.
- Cargo: nie uruchamiano (zmiany tylko w tools/ i katalogu runu); CARGO_TARGET_DIR nie powstał, nic do usunięcia. npm ci nie było potrzebne (testy node:test bez zależności).

## BLOKADY

- Brak w zakresie tej rundy.
- Uwaga poza zakresem: w worktree tematu brak katalogu `tools/dom-harness/`, do którego odwołuje się frontend-v2.yml (linie 255-304, 418). Strażnik jest statyczny i tego nie sprawdza; nie zmieniałem. Do weryfikacji przez Evaluatora (sprawdzić, czy na gałęzi bazowej katalog istnieje, czy to skutek stanu worktree).

## RUNDY

1/10. Poprzednich rund tego tematu brak.

## NASTĘPNY KROK

Evaluator R1 (sprawdzenie K1–K3 niezależnie: diff dwóch plików, mutacje M1–M3, pomiar kolizji tools-testy, uwaga o dom-harness), potem Final Control.

## DEPLOY/PUSH: NIE WYKONANO
