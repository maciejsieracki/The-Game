# 17 — Final Control, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-LOGI-NAZWY-20261231
GOAL: strażnik logów (tools/ci-logi-guard.mjs) wykrywa kolizje NAME logów składanych w czasie działania (pętle o stałej liście), a przypadki nierozwiązywalne statycznie nie nadpisują logu po cichu.
ZMIANY/COMMIT: stan oceniany 815ac57b99cfa72e3e9aa24cbcd277494ce7f68e (gałąź claude-wip/d5-lnaz), baza merge-base 02f7587644. Zakres diffu względem bazy (allowlista tools/**, .github/scripts/**, .github/workflows/**, katalog runu): tools/ci-logi-guard.mjs, tools/ci-logi.test.mjs, .github/workflows/tools-testy.yml, katalog runu. Poza allowlistą: brak. gra/: 0 zmian. `git diff --check`: czysto. Nic nie zmieniono w repo przez Final Control.
TESTY: szczegóły w tabeli niżej.
BLOKADY: brak blokad technicznych. Nie czytano treści raportów katalogu runu (zgodnie z zakresem zadania); zarzut 2 oceniono na podstawie liczników z kodu i obecności plików.
RUNDY: 2/10
NASTĘPNY KROK: integracja orkiestratora po Final Control (bez zmian kodu wymaganych przed integracją). Uwaga nieblokująca: w raportach rund 1–2 uzgodnić liczniki testów z 27 i 902 (patrz zarzut 2).
DEPLOY/PUSH: NIE WYKONANO

## Kryteria końca (K1–K3 z 00-dispatch.md)

Uwaga o źródle kryteriów: 00-dispatch.md z gałęzi claude-wip/d5-lnaz ma 27 linii i zawiera tylko rundę 1/10 z kryteriami K1–K3. Nie znaleziono w nim dopisków rund z dodatkowymi kryteriami, więc mierzone są K1–K3.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: lista wszystkich miejsc z nazwą dynamiczną (plik:linia) i czy dziś się powtarzają | `grep -rnE 'run-logged\.sh\s+"?[^ "]*\$' .github tools` oraz `grep -rnE '"\$rl"\|run-logged\.sh"? +"?\$' .github`. Wynik: (a) `.github/workflows/frontend-v2.yml:418` NAME `dom-repin-$h`, pętla `for h in run-repin-ui2c run-repin-ui3b run-repin-ui3c run-repin-ui3d` (4 rozwinięcia, każde unikalne; brak innego statycznego `dom-repin-*` w `.github`/`tools`); (b) `.github/workflows/tools-testy.yml:106-108` NAME `node-test-NNN-<ścieżka>` z licznikiem `file_no` wywoływany jako `"$rl" "$name"` (unikalny z konstrukcji). Dziś brak powtórzeń. | spełnione |
| K2a: strażnik czerwienieje przy kolizji nazw statycznych | Mutacja (kopia pliku, przywrócona): w `frontend-v2.yml` po pętli dodane `run-logged.sh dom-repin-run-repin-ui3b node x.mjs` → `frontend-v2.yml:423: job frontend-v2 reuses run-logged.sh NAME dom-repin-run-repin-ui3b (first at line 418)`, EXIT 1. Plik przywrócony, EXIT 0. | spełnione |
| K2b: strażnik czerwienieje przy kolizji nazw rozwiniętych z pętli o stałej liście (także wieloznacznych) | Mutacja: `dom-repin-$h-$h` w linii 418 plus statyczne `dom-repin-run-repin-ui3b-run-repin-ui3b` po pętli → EXIT 1 (`frontend-v2.yml:423 ... reuses ... dom-repin-run-repin-ui3b-run-repin-ui3b (first at line 418)`). Testy jednostkowe `a loop NAME whose expansion collides…`, `a NAME with two loop variables collides…`, `two loops over one variable…` przechodzą (27/27). | spełnione |
| K2c: nierozwiązywalne statycznie: run-logged.sh nie nadpisuje po cichu (dopisuje albo błąd), z testem | `node --test tools/ci-logi.test.mjs` → test `the wrapper appends to a reused NAME and does not overwrite the log` przechodzi (dwa wywołania `reuse` dają `first\nsecond\n`). `run-logged.sh` używa `tee -a` (linia 36). | spełnione |
| K3a: mutacje czerwienią | M2 i M3 powyżej: EXIT 1. Mutacja `dom-repin-$h-$h` bez kolizji daje EXIT 0, co jest poprawne (nazwy rozwinięte są unikalne). | spełnione |
| K3b: actionlint zielony | `actionlint .github/workflows/*.yml` → EXIT 0 (bez wyjścia). | spełnione |
| K3c: tools/**/*.test.mjs zielone | `node --test $(find tools -name '*.test.mjs')` → `# tests 902 # pass 902 # fail 0` (26 plików). Guard: `node tools/ci-logi-guard.mjs` → `ok (14 workflows, 34 jobs)`, EXIT 0. | spełnione |

Kryteria niemierzalne: brak.

## Zarzuty

**Zarzut 1 (strażnik nie rozwija nazw wieloznacznych, `vars.length !== 1` w nameCollisions): ODDAL.**
- Cytowana linia `if (vars.length !== 1 || !loops.has(vars[0]) ...) continue;` istnieje tylko w `ff0e4249bf` (tools/ci-logi-guard.mjs:118). W `815ac57b99` nie istnieje (`grep -c 'vars.length !== 1'` → 0).
- W 815ac57 `nameCollisions` rozwija iloczyn kartezjański po unikalnych zmiennych (tools/ci-logi-guard.mjs:120-124). Nazwa `dom-$h-$k` jest rozwijana po wszystkich parach.
- Mutacja `dom-repin-$h-$h` z zarzutu daje EXIT 0, ale to poprawny wynik: rozwinięte nazwy `dom-repin-run-repin-ui2c-run-repin-ui2c` itd. są unikalne. Po dodaniu kolizji strażnik czerwienieje (M2, EXIT 1).
- Nota nieblokująca (nie wymaga poprawki przed integracją): pętle z nagłówkiem rozbitym na wiele linii (`for x in a \` + `b; do`) oraz listy słów z `$(...)` nie są rozwijane. Nazwa z takiej pętli jest traktowana jako nierozwiązywalna statycznie, a `run-logged.sh` dopisuje do logu (K2c). Dziś w repo nie ma takiego przypadku (grep po `^\s*for .* in [^;]*$` w `.github/workflows` pusty).

**Zarzut 2 (rozbieżność liczników testów i brak raportu Operatora rundy 2): ODDAL w części o brakującym raporcie; liczniki NIE BLOKUJĄ.**
- Brak raportu Operatora rundy 2 jest nieprawdziwy: `14-operator-r2.md` i `16-obrona-r2.md` są dodane w `815ac57` (diff względem bazy). Treści nie oceniano.
- Liczniki w 815ac57: `tools/ci-logi.test.mjs` ma 27 testów (`grep -c '^test('`), pełny zestaw tools 902 testy zielone. W `ff0e4249bf` pliku ci-logi jest 24 testy (zgodnie z zarzutem), ale zarzut podaje 899 dla całości, czego nie zmierzono dla ff0e. Liczby 22 i 897 z raportów rund 1 są nieaktualne względem obu commitów; treści raportów nie czytano, więc nie potwierdzono, co dokładnie podają.
- Werdykt NAPRAW (nieblokujący): uzgodnić w raporcie rundy 2 liczniki 27 i 902 z faktycznym stanem 815ac57. Nie wpływa na zielone bramki ani na zakres.

## Ustalenia dla DEFENSE

Brak ustaleń wymagających poprawki kodu przed integracją. Jedyna uwaga: liczniki testów w raportach (zarzut 2, część nieblokująca).

## Werdykt

PASS-WITH-NOTES. Wszystkie kryteria K1–K3 spełnione na 815ac57b99cfa72e3e9aa24cbcd277494ce7f68e. Zarzut 1 nieaktualny dla badanego stanu (odrzucony). Zarzut 2 nieblokujący. Brak DEPLOY/PUSH.

## Porządki

Worktree Final Control `fc-5-CI-LOGI-NAZWY-20261231-r2` usunięty (`git worktree remove --force`). Żadne pliki poza tym raportem nie zostały zapisane w repo. Brak cargo, brak `npm` w `gra/`, brak `git add`, brak push.
