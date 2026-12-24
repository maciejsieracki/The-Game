# 00-dispatch — R-CLAUDE-D5-I18N-DLUGOSC-TEKSTU-20261224

TEMAT: R-CLAUDE-D5-I18N-DLUGOSC-TEKSTU-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 17b3646007267fdb9bbc121783bb5c4e8c0f3370
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-dlugosc-tekstu, gałąź claude-wip/d5-dlugosc-tekstu

## WYZWALACZ
Rejestr D5 poz. 64. Angielskie teksty mają inną długość niż polskie, a wygląd był dopasowany do polskich. Nikt nie sprawdził, czy w EN (i w PL na małym oknie) teksty nie są ucięte albo nie wychodzą poza przycisk lub kartę.

## GOAL
Na ekranach podłączonych dziś do gry żaden tekst przycisku, karty ani nagłówka nie jest ucięty bez możliwości przeczytania i nie wychodzi poza swój element, w PL i EN.

## KRYTERIA KOŃCA (binarne)
- D1: pomiar w Chromium na istniejących scenach harnessów (menu, kreator nowej gry, HUD, lista armii, panel pola, okno ataku, panel miasta i dyplomacja, jeśli są podłączone w main.ts): PL i EN, okna 1280x720 i 360x640. Wykrywa: scrollWidth/scrollHeight większe niż widoczny obszar przy overflow hidden/clip lub text-overflow ellipsis, tekst wychodzący poza prostokąt przycisku/karty, nachodzące na siebie elementy tekstowe w jednym wierszu.
- D2: tabela wszystkich trafień: ekran, element, język, okno, tekst, o ile pikseli, czy pełny tekst jest dostępny (title/aria), oraz czy web (pin 07d2fbd72) zachowuje się tak samo. Do każdego typu trafienia zrzut ekranu; obejrzyj go i opisz.
- D3: poprawki tylko tam, gdzie gracz traci treść: styl (zawijanie, min-width, mniejszy odstęp) albo krótszy tekst EN o tym samym znaczeniu. Wygląd PL przy 1280x720 bez zmian piksel w piksel (zrzuty przed i po). Zachowanie identyczne z webem w PL zostaje i jest wypisane.
- D4: 360x640: jeśli ekran w webie też nie jest przystosowany do tak małego okna, tylko wypisz; nie przebudowuj układu.
- D5: pomiar zostaje jako skrypt uruchamiany ręcznie (do ok. 200 linii), nie jako blokująca bramka CI. Wyjątek w spisie harnessów spoza CI (tools/dom-harness-ci-exceptions.json lub odpowiednik) z powodem, jeśli wymagany.
- D6: przebieg CI po pushu przez dział; agenci wpisują NIE WYKONANO; to nie jest powód DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Trafienie i brak trafienia potwierdzaj zrzutem, nie samą liczbą. Pokaż, że pomiar wykrywa celowo za długi tekst (mutacja), i podaj, ile elementów z tekstem sprawdzono na każdym ekranie.

## ALLOWLISTA
Nowy skrypt pomiaru w src-tauri/frontend-v2/tools/dom-harness/, style i znaczniki w src-tauri/frontend-v2/src/ui (tylko układ tekstu), wartości w locales/en/ (tylko skrócenia; wypisz je, bo równolegle poz. 26 zmienia pisownię w tych samych plikach), manifesty repin z uzasadnieniem, spis wyjątków harnessów, raporty i zrzuty (do 10 plików, każdy do 300 kB) w runs/<ID>/. Bez zmian w locales/pl, Rust, workflow i gra/.

## BRAMKI
We frontend-v2 (npm ci dozwolone): typecheck, typecheck:harness, check, test:i18n, harness:i18n, harness:newgame, harness:mapa-duza, node --test wszystkich *.test.mjs, repin ui2c/3b/3c/3d (web: git archive 9b019a7d8 gra/src gra/data poza repo); git diff --check; tools/i18n/check-new-code-en.mjs --mode error. Zmienne Chromium: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright. Kod i komentarze po angielsku. Trailery z argumentów Workflow. Raporty jako .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU D5 — RUNDA 2 (24.12)

1. Dokończ D1: panel miasta (wszystkie zakładki dostępne dla gracza), okno ataku na miasto i lista miast. Dane weź z istniejących fixtur (src/cityPanel.fixture.mjs, src-tauri/src/gpu3d/testdata/city-panel.json i city-attack.json), nie wymyślaj własnych. Główne okno: 1280x720; to jest ważniejsze niż małe okno.
2. 360x640: wyniki z rundy 1 (opisy epok, siatka ustawień, nagłówek) mają ten sam styl w webie, więc zostają tylko wypisane; rozstrzygnięte, nie zgłaszaj jako blokady. Dla nowych ekranów to samo: wypisz krótko, bez poprawek. Podaj minimalny i domyślny rozmiar okna z src-tauri/tauri.conf.json.
3. Porównanie z webem: wystarczy wskazać tę samą regułę CSS i strukturę w `git show 07d2fbd72:gra/src/...` (plik:linia) dla każdego trafienia, w którym gracz traci treść. Uruchamianie weba nie jest wymagane.
4. Poprawki tylko dla utraty treści przy 1280x720 (D3). Jeżeli takich trafień nie ma, temat kończy się pomiarem bez zmian w kodzie gry; to jest prawidłowy wynik.
5. Rozmiar skryptu do ok. 400 linii razem z atrapą: przyjęty, jeśli wystarczy dla nowych ekranów; nie rozbudowuj go ponad potrzebę.
6. Raport r2: jedna krótka tabela ekran × język × okno: liczba tekstów, liczba utrat treści, pozycje do decyzji. Pełna lista w tsv.

## DOPISEK DZIAŁU D5 — zamknięcie jako pomiar (24.12)

1. 1280x720, PL i EN: menu, kreator, widok gry, dyplomacja, armia i okno ataku bez utraty treści.
2. Górny pasek panelu miasta (Praca, Żywność, Skarbiec | Nauka, Kultura, Religia) nie mieści się przy 1280 px. Dodatkowy pomiar działu, zakres lewej i prawej części w px przy oknie 1280: „brak danych” −331…507 i 812…1611; „+12” −74…507 i 812…1354; „1234 (+123)” −315…507 i 812…1595. Także z krótkimi liczbami pasek wychodzi poza okno i wchodzi pod panele boczne (lewy do 333 px, szyna ikon do ok. 405 px). Układ i style identyczne jak w webie (cityPanel.ts:2594-2595, 2647, 11316-11317), więc zgodnie z zasadą zostaje jak w webie; ewentualna zmiana układu to osobna decyzja produktowa.
3. Lista miast: przycisk „Miasta” na pasku nie jest podłączony (web: gra/src/main.ts:26650); przekazane orkiestratorowi.
4. 360x640: wypis, ten sam styl w webie. Okno gry domyślnie 1280x800, bez minimum.
5. Kodu gry nie zmieniono; skrypt pomiaru (518 linii) zostaje na gałęzi -fc, bez integracji. Evaluator i Final Control nie oceniały rundy 2; wynik potwierdza zrzut 14-zrzut-05 i pomiar działu.
