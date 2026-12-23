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

## DOPISEK 2026-12-23 18:13 UTC — pomiar działu w CI i zakres rundy 2

Trzy przebiegi diagnostyczne w CI (Chromium HeadlessChrome/153, gałąź rust-port-wip/claude-d5-newgame-stab-diag, nie do scalenia):
- 51396109692: pełny harness, 15 maszyn: stary sposób zrzutu 4 awarie na 16, settleForCapture z rundy 1 4 na 14. Poprawka z rundy 1 NIE usuwa błędu. Brak zależności od modelu procesora.
- 51398920687: k2-epoka, 7 zrzutów co 100 ms: dla 1280x720 istnieją dokładnie dwa obrazy (6cf80d2a i 2a25d472), każdy stały w czasie; oba występują po OBU stronach (web 2a25d472 16/80, port 25/80). 360x640 zawsze ten sam. Różnica: 4014 pikseli, bbox x 35–733, y 1–73 (górny pasek), 1839 pikseli o 1 poziom, reszta na krawędziach napisów. Czekanie nic nie zmienia.
- 51401537708, 4 ramiona po 100 prób k2-epoka: bez zmian 43 awarie; --disable-partial-raster 29; wyłączone animacje i przejścia od wczytania strony 41; PEŁNE PRZERYSOWANIE przed zrzutem 0, w 200/200 zrzutach obraz 6cf80d2a.
Wniosek: Chromium zostawia w górnym pasku wynik zależny od historii rysowania poprzednich kroków. To nie jest błąd gry ani niedokończone dekodowanie obrazu.

Zakres rundy 2:
- R2-1: przed każdym zrzutem wymuszone pełne przerysowanie, dokładnie w sprawdzonej postaci: documentElement.style.display = 'none', dwie klatki RAF, przywrócenie poprzedniej wartości (i usunięcie pustego atrybutu style), dwie klatki RAF. Dla wszystkich scenariuszy i obu stron. Sprawdź, że nie zmienia porównywanego stanu (DOM, przewinięcie .content, fokus, liczniki); jeśli zmienia np. scrollTop, zachowaj go i przywróć, albo zrób DOM przed przerysowaniem. Baza i liczby oczekiwanych różnic bez zmian.
- R2-2: usuń błędną diagnozę (dekodowanie hero-intro.png) z capture-settle.mjs, README i komentarzy; wpisz powyższą przyczynę i liczby. To, co z settleForCapture nie jest potrzebne, usuń albo uzasadnij.
- R2-3: gałąź przebazuj na aktualny wip (najnowszy z origin w chwili pracy; 28 może wejść w każdej chwili), co najmniej 0bd2ba4f77594add63a45807c98f7fae1119820f (merge), bo frontend-v2.yml i testy zmieniła poz. 28; krok artefaktu zostaje.
- R2-4: testy pomocników wchodzą do CI przez wyszukiwanie plików (poz. 28). newgame-diag/ dopisz do .gitignore frontendu (allowlista rozszerzona o ten plik).
- R2-5: K5 zaliczony powyższym pomiarem dla sposobu z R2-1; lokalnie 20 powtórzeń k2-epoka i 2 pełne przebiegi. Dział uruchomi po pushu pełny harness wielokrotnie w CI.
- K6: mutacje M35 i M36 nadal czerwone.
