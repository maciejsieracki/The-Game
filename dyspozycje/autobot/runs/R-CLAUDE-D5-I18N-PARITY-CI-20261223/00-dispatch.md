# 00-dispatch — R-CLAUDE-D5-I18N-PARITY-CI-20261223

TEMAT: R-CLAUDE-D5-I18N-PARITY-CI-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: a997a2781edc4f75f7cd9690d0d1dc2433c6a618
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-parity-ci, gałąź claude-wip/d5-parity-ci

## WYZWALACZ
Rejestr D5 poz. 28: src-tauri/frontend-v2/tools/i18n-parity.test.mjs nie działa w CI. Recon na BAZIE: we frontend-v2 i tools jest 39 plików *.test.mjs, a frontend-v2.yml uruchamia tylko wymienione z nazwy (linie 57, 60–70, 73) i nie uruchamia `npm run check` (bramki bajtowe względem weba), więc także nowe testy bramek z poz. 10 działają tylko lokalnie.

## NAJPIERW — stan PRZED
Tabela wszystkich *.test.mjs w src-tauri/frontend-v2/{src,tools} i tools/: czy uruchamia je jakiś workflow (plik:linia), wynik lokalny, czas ścienny i CPU, wymagania (obiekty pinów git, Playwright, cargo, sieć). To samo dla `npm run check`.

## GOAL
Każdy test frontendu z repo, w tym i18n-parity, oraz `npm run check` działają w CI, a nowy plik testu wchodzi do CI bez ręcznego dopisywania.

## KRYTERIA KOŃCA (binarne)
- K1: i18n-parity.test.mjs w frontend-v2.yml; pokazane, że czerwienieje, gdy brakuje klucza w en albo pl.
- K2: krok uruchamia wszystkie testy frontend-v2 przez wyszukanie plików, nie ręczną listę; pusty wynik wyszukiwania = błąd. Testy wymagające czegoś, czego job nie ma, dostają to w jobie albo jawny wyjątek z powodem. Dotychczasowe kroki z tymi samymi testami usunięte, żeby nie biegły dwa razy, bez utraty żadnego testu (lista przed/po).
- K3: `npm run check` w CI, z dociągnięciem potrzebnych obiektów pinów (płytki checkout; wzór: istniejący krok „Fetch web pin object (newgame)”). Pokazane na płytkim klonie: bez pinów czerwono albo jawny błąd, z pinami zielono.
- K4: testy z katalogu tools/ w korzeniu repo, których nie uruchamia żaden workflow: tylko wypisz jako kandydatów, bez zmian.
- K5: filtry paths obejmują pliki, od których testy zależą. Czas joba w szacunku poniżej limitu 15 min; ostatni przebieg trwał 3,5 min.
- K6: przebieg CI na gałęzi — po pushu przez dział; w raporcie NIE WYKONANO.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Warunki CI odtwarzaj na płytkim klonie bez katalogów kontenera (/opt/node-tools i /opt/pw-browsers niewidoczne): poz. 19 padła w CI właśnie dlatego, że lokalny dowód korzystał ze ścieżki kontenera. Każdy test z wynikiem „skipped” wypisz osobno; pominięty nie jest zielony.

## ALLOWLISTA
.github/workflows/frontend-v2.yml, src-tauri/frontend-v2/package.json (tylko skrypty testowe), nowy skrypt pomocniczy w src-tauri/frontend-v2/tools/ jeśli potrzebny, raporty w runs/<ID>/. Treści testów nie zmieniaj; jeśli test zależy od ścieżki kontenera, dozwolona jest tylko minimalna poprawka ścieżki, opisana w raporcie.
Równolegle poz. 12 zmienia locales i tools/i18n-*: nie dotykaj ich.

## BRAMKI
Pełny krok testów w układzie jak w CI, npm run check, typecheck, actionlint (/usr/local/bin), node tools/cargo-locked-check.mjs, git diff --check.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
