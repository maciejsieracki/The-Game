# 00-dispatch — R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224

TEMAT: R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 0e5c01ce764775fc58ace92d04a7aae163a3a126
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-lokalnie, gałąź claude-wip/d5-kod-en-lokalnie

## WYZWALACZ
Rejestr D5 poz. 71 (uwagi działu D2). Krok i18n-kod-en w tools/bramki-przed-push.mjs myli: przy braku refs/remotes/origin/main pokazuje CZERWONA, a po próbnym scaleniu wip z gałęzią nic nie mówi, że linii scalonej gałęzi nie sprawdzono.

## GOAL
Wynik kroku i18n-kod-en przed pushem jest prawdziwy: awaria środowiska nie wygląda jak błąd w kodzie, a zielony wynik nie ukrywa niesprawdzonych linii.

## STAN (sprawdzony przez dział)
- Bramka w mapie: `node tools/i18n/check-new-code-en.mjs --mode error --base 000… --fallback-base origin/main --base-candidate refs/remotes/origin/rust-port-wip/civ3-* --push`.
- check-new-code-en.mjs kończy 1 przy trafieniach, 2 przy błędzie konfiguracji lub Git; sprawdza tylko własne commity (first-parent bez scaleń). Uwaga: kod 2 obejmuje też dopuszczenie bez powodu, a to JEST błąd autora, nie środowiska.
- Bramki z poz. 70 mają już pola `wymagaObiektowGit`, `podpowiedz` i status NIE SPRAWDZONO z powodem.

## KRYTERIA
- L1: brak refs/remotes/origin/main (albo brak wspólnej historii w płytkim klonie) daje NIE SPRAWDZONO z gotowym poleceniem naprawy, nigdy CZERWONA ani ZIELONA. Kod wyjścia całego skryptu jak dla innych NIE SPRAWDZONO.
- L2: błąd autora (trafienie; dopuszczenie bez powodu) nadal CZERWONA.
- L3: gdy HEAD jest scaleniem, krok sprawdza także własne linie scalanej gałęzi względem wip (najprościej drugi przebieg z `--base <strona wip> --head <druga strona>`), bez zgłaszania linii, które już są na wip. Oba kierunki scalenia: „wip do gałęzi” i „gałąź do wip”. Gdy strony nie da się ustalić, wynik wyraźnie mówi, czego nie sprawdzono, i nie jest ZIELONA. Scalenie głębiej niż HEAD: wystarczy opisana granica.
- L4: zwykły przypadek (HEAD nie jest scaleniem) bez zmiany wyniku i czasu; CI (code-language.yml) bez zmiany zachowania.
- L5: 0 fałszywych czerwieni: uruchom bramkę na aktualnym wip (rust-port-wip/civ3-claude-20261220) scalonym próbnie w tymczasowym worktree z co najmniej 3 istniejącymi gałęziami -fc różnych działów; wyniki w raporcie, każde trafienie sprawdzone ręcznie.
- L6: testy na prawdziwych małych repo tymczasowych dla L1–L4; mutacja usuwająca drugi przebieg i mutacja zamieniająca NIE SPRAWDZONO na CZERWONA czerwienią testy.
- L7: `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, actionlint, `node tools/i18n/check-new-code-en.mjs --mode error --base <BAZA>`, `git diff --check` zielone.

## ALLOWLISTA
tools/bramki-przed-push.mjs, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, tools/i18n/check-new-code-en.mjs i jego test (tylko gdy bez tego się nie da, np. rozróżnienie kodu wyjścia), katalog runu. Komentarze i nazwy testów po angielsku.

## PLAN TESTÓW
L5–L7. Cargo niepotrzebne. Nie usuwaj refs/remotes/origin/main w repo głównym ani w tym worktree (wspólne dla innych tematów): brak refa odtwarzaj w osobnym klonie tymczasowym.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz pisania „sprawdza linie scalanej gałęzi” bez pokazania, że linia z polskim komentarzem dodana na scalanej gałęzi czerwieni się po scaleniu, a ta sama linia obecna już na wip nie.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU, RUNDA 3 (2026-12-24): sprzeczność L3 i L4 rozstrzygnięta (decyzja techniczna działu)
Sprawdzanie drugiej strony scalenia jest TYLKO lokalne i włącza je osobna flaga (np. `--check-merged-side`), którą podaje bramka i18n-kod-en w mapie. CI jej nie podaje.
- Bez flagi: zachowanie dla scaleń dokładnie jak na bazie 0e5c01ce7 (wynik i kod wyjścia), więc code-language.yml bez zmian zachowania. Powód: linie scalanej gałęzi sprawdził już push tej gałęzi.
- Z flagą: strona nieustalona = NIE SPRAWDZONO (kod 3), nigdy zielone; trafienie = czerwone.
- Kod 3 zamiast 2 dla awarii środowiska może zostać także w CI (job i tak jest czerwony); komentarz code-language.yml:57-61 popraw. Ten plik jest dopisany do allowlisty tylko dla komentarza.
- Test B7 mapy (te same flagi co CI) dopuszcza tę jedną różnicę jawnie, z powodem w `rozbieznosci`.
- Naprawa F1 z testem regresji i powtórzone L5 na aktualnym wip z co najmniej 3 gałęziami -fc są obowiązkowe. Porównanie „bez flagi = baza” pokaż na co najmniej 3 prawdziwych scaleniach z historii wip.
Praca idzie dalej jako runda 3 z 5, to samo ID; nie zgłaszaj tej sprawy ponownie jako DECISION_REQUIRED.

## DOPISEK DZIAŁU PO FINAL CONTROL R4 (2026-12-25): wyjątek N1 przyjęty (decyzja techniczna działu)
Zwykły commit na gałęzi o nazwie wip (rust-port-wip/civ3-*): linie już wypchnięte na tę gałąź nie są lokalnie liczone drugi raz. Powód: sprawdził je push tej gałęzi, a CI przy kolejnym pushu też liczy tylko nowe commity. Gałęzi działów (claude-d…) to nie dotyczy.
Sprawdzone przez dział na repo tymczasowym: nowa gałąź civ3-* z polskim komentarzem w wywołaniu CI (baza zerowa, ref gałęzi równy HEAD) daje kod 1 na bazie 0e5c01ce7 i na c981cff76.
Zarzut 4: tabela L5 z 24-obrona-r4.md zgadza się z pomiarem Final Control (29, 11, 2, 0 trafień). FC uznał wszystkie punkty techniczne za spełnione; otwarta była tylko ta decyzja, więc rundy 5 nie ma.
