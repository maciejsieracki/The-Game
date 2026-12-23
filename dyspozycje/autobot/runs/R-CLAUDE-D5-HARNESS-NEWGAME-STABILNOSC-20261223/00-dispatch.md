# 00-dispatch — R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC-20261223

TEMAT: R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 285d3634ec3eed28e9ec2e2c3388de53823aa892
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-newgame-stab, gałąź claude-wip/d5-newgame-stab

## WYZWALACZ
PILNE. Krok „Harness nowej gry (newgame, Chromium)” w frontend-v2.yml (poz. 19) jest niestabilny: 3 z 15 ukończonych przebiegów od 2026-12-23 13:10 UTC padły identycznie, na gałęziach, które tego ekranu nie zmieniały: 51375830713 (claude-r3d-wybrzeze), 51370954618 (claude-d1-etykiety-skala-zoom), 51383652786 (claude-d5-numer-zgl). Zawsze jedna nieoczekiwana różnica: `k2-epoka [PIX:png 1280x720]`, pozostałe zgodne z bazą. Chromium w CI: HeadlessChrome/153.

## NAJPIERW — stan PRZED
1. Co porównuje k2-epoka i kiedy harness robi zrzut: tools/dom-harness/run-repin-ui2f.mjs (page.evaluate(DRIVER), zrzuty, porównanie PNG web/port). Co na tym ekranie może być jeszcze w ruchu: ładowanie i dekodowanie obrazów, fonty, przejścia i animacje CSS, hover lub kursor, przewijanie, opóźnione zapytania portu.
2. Odtworzenie: uruchamiaj tylko scenariusz k2-epoka (argument filtra harnessu) wielokrotnie, bez obciążenia i ze sztucznym obciążeniem CPU lub throttlingiem (CDP Emulation.setCPUThrottlingRate), aż padnie. Zachowaj obie grafiki i mapę różnic: gdzie i jak duża jest różnica. Podaj częstość.

## GOAL
Harness nowej gry daje ten sam wynik przy każdym uruchomieniu tego samego kodu, bez osłabienia porównania pikselowego.

## KRYTERIA KOŃCA (binarne)
- K1: przyczyna wskazana na dowodzie (obszar różnicy i element, który ją daje), nie przypuszczenie. Jeśli nie da się jej odtworzyć, napisz to wprost i zbierz dowód w CI (artefakt z K4).
- K2: naprawa przez deterministyczny stan przed zrzutem (np. document.fonts.ready, img.decode dla wszystkich obrazów, zakończone animacje, dwie klatki bez zmian), dla wszystkich scenariuszy, nie tylko k2-epoka. Stałe sleep nie jest naprawą.
- K3: zakaz: progu tolerancji pikseli, ponawiania do skutku, wpisania różnicy do bazy, usunięcia zrzutu. Liczby oczekiwane i known_bug bez zmian.
- K4: przy nieoczekiwanej różnicy PIX harness zapisuje oba PNG i mapę różnic, a workflow dołącza je jako artefakt (tylko przy porażce, retention najwyżej 7 dni).
- K5: dowód stabilności: w warunkach, w których błąd padał przed naprawą, co najmniej 60 powtórzeń k2-epoka i 5 pełnych przebiegów bez nieoczekiwanej różnicy; podaj częstość przed i po.
- K6: harness nadal wykrywa prawdziwą różnicę: mutacja wizualna ekranu epoki (np. kolor lub 1 px przesunięcia) → czerwony.
- K7: przebiegi CI na gałęzi — po pushu przez dział; w raporcie NIE WYKONANO.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Kilka zielonych przebiegów nie dowodzi naprawy przy częstości ok. 20%: pokaż, że ten sam układ bez poprawki pada, a z poprawką nie, i podaj liczbę prób w obu.

## ALLOWLISTA
src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2f.mjs, run-newgame-current.mjs, nowy pomocnik w tools/dom-harness/ i jego test, README harnessu, .github/workflows/frontend-v2.yml (tylko krok artefaktu; ten plik zmienia też poz. 28, nie ruszaj innych kroków), raporty w runs/<ID>/. Bez zmian w src/, gra/ i w expected-newgame-diffs.json.

## BRAMKI
harness:newgame, harness:i18n, harness:mapa-duza, node --test (tools), typecheck:harness, actionlint, git diff --check. Warunki CI odtwarzaj bez katalogów kontenera (jak runda 2 poz. 19).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
