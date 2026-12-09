# R-WEB-SMOKE-ROBOCZA-F980-LIVE-PLAYTHROUGH-Q1 — raport Operatora (runda 3/5, Sonnet 5.5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (weryfikacja na żywo; kod gry NIE zmieniany — `gra/` bez zmian, build poza repo)
TEMAT: R-WEB-SMOKE-ROBOCZA-F980-LIVE-PLAYTHROUGH-Q1
GOAL: przejść w headless Chromium (1920x1080 i 1366x768) bundle zbudowany z origin/main jak gracz i raportować co działa/nie działa, ze zrzutami i logiem konsoli — przy MAKSYMALNYCH ustawieniach kreatora, z odczytem wartości z UI.
BAZA/KANDYDAT: kod gry testowany = `origin/main` 760d52ecb6b0fb22075595fd6e8c538dc8bbc455 (FALA 982, ROBOCZA 066a88a7; zawiera FALE 972–982). Praca na gałęzi bazowej 633d86b51 (dokumentacja runu; `gra/` nie była zmieniana). Bundle: `vite build --outDir /home/user/smoke-dist` z `git archive origin/main gra` (index.html 17 841 949 B, MD5 81fec2ce…); katalogi tymczasowe usunięte po pracy.
ZMIANY/COMMIT: tylko `dyspozycje/autobot/runs/R-WEB-SMOKE-ROBOCZA-F980-LIVE-PLAYTHROUGH-Q1/**` (harness v3 `pomiary/playthrough-harness.cjs`, wyniki JSON, logi konsoli, 22 zrzuty w `pomiary/r3/`, ten raport). Nie użyto `git add -A`, nie pushowano.
RUNDY: 3/5 (Operator Sonnet — wyjątek od zasady modeli z pisemnym uzasadnieniem w dodatku do dispatchu: 2 nieudane rundy Haiku tego samego ID).

## Wynik w jednym zdaniu
Pełne 25 tur zostało przejętych jak gracz w OBU rozdzielczościach (1920x1080: 25/25; 1366x768: 25/25) przy maksimach kreatora (24 ustawienia ustawione i odczytane z UI), z zapisem i wczytaniem ze slotu UI, przełącznikiem „Korzystaj z zapasów” włączonym domyślnie, 0 błędów konsoli i 0 wyjątków strony; nie zmierzono: bitwy, składnika „Cywilizacja” w pełnym panelu rywala, napisu o limicie rywali w Kamieniu dla „Bardzo ogromny”, mapy w maksymalnej geometrii (przerwane przez środowisko).

## Środowisko, narzędzia i ograniczenia uczciwości
- Przeglądarka: Chromium z `tools/_chrome-path.cjs`, headless, swiftshader. Maszyna 4 rdzenie, w trakcie pracy obciążona innymi workflow (load average do ~21), więc CZASY SĄ ZAWYŻONE i zmienne.
- Użyte haki testowe (NIE ścieżka gracza): (1) `__cityStateStartUnitsTestDebug.foundPlayerStartCity()` — założenie stolicy (jak klik w podświetlony heks; nie klik myszą); (2) odczyt `dumpState()` (tura, liczba miast/jednostek); (3) `?civTest=1` w URL tylko po to, by użyć `__frozenTestDebug.focus/screenOf` (współrzędne ekranowe miasta rywala — miasta rysuje canvas, brak DOM do kliknięcia); sam klik w miasto i okna to prawdziwa ścieżka UI. Pozostałe: klik przycisków UI (kreator, „Zakończ turę”, menu pauzy, zapis/wczytanie, karty/okna, panel Spichlerza).
- Wyniki na przebiegach tej samej wersji harnessu: PRZEBIEG A (1920x1080, 25/25) i PRZEBIEG B (1366x768, 25/25) — komplet kroków. PRZEBIEG A2 (1920x1080) zatrzymany w turze 16 (patrz niżej). PRZEBIEG D (wcześniejsza wersja harnessu, 1920x1080, 25 tur wg liczników gry) — tylko jako dowód zapowiedzi skarbca.
- Harness v3 jest rozszerzeniem v2 (633d86b51): pętla tury obsługuje okna (×/Zamknij/OK/Dalej, ekran powitalny pierwszego kontaktu, karta technologii, „Wróć na mapę”), decyzję „Produkcja: kolejka pusta” (przez UI wybór budynku), blokadę skarbca (karta blokady z przyciskiem „Zwiększ podatek do X%”), zapis/wczytanie przez okno UI, panel rywala, przełącznik zapasów; czas tury mierzony osobno od obsługi okien.

## KROK 2 — ustawienia kreatora: tabela „zadane | odczytane” (maksimum z read-backiem)
Odczyt = `.sv` wiersza UI po ostatnim kliknięciu strzałki (ustawienie → odczyt, dwukrotnie: przed „Przywróć domyślne” i po ponownym zadaniu przed startem; 24/24 OK).

| Ustawienie (panel) | Zadane | Odczytane z UI |
|---|---|---|
| Liczba cywilizacji (główny) | max liczbowe | 7 (przy rozmiarze Standardowy; przy „Bardzo ogromny” maks. = 8) |
| Miasta-państwa | max liczbowe | 7 (przy „Bardzo ogromny” = 9) |
| Trudność miast-państw | Trudny | Trudny |
| Prędkość gry | Długa | Długa |
| Wojna epoki | Włączona | Włączona |
| Poziom trudności | Trudny | Trudny |
| Barbarzyńcy | Trudny | Trudny |
| Zasięg ruchu (zaaw.) | Długi | Długi |
| Limit miast zakładanych | 20 miast | 20 miast |
| Wzrost surowców z epoką | Włączone | Włączone |
| Dyplomacja i wojna | Trudna | Trudna |
| Kultura i religia — gracz / AI | Duży wpływ (trudny) | Duży wpływ (trudny) / Duży wpływ (trudny) |
| Wymagaj rozpatrzenia ofert handlowych | Włączona | Włączona |
| Wzrost ludności | Wysoki | Wysoki |
| Koszty budynków / jednostek | Wysoki | Wysoki / Wysoki |
| Jakość grafiki mapy | Wysoka | Wysoka |
| Szczegółowość świata (FALA 973) | Wysoka | Wysoka |
| Surowce / Rzeki / Pustynie / Las / Góry | Dużo | Dużo ×5 |

Które maksimum uznano i dlaczego (niejednoznaczne): „Prędkość gry” — „Długa” (najdroższy czas/koszt badań); „Zasięg ruchu” — „Długi” (najwyższy poziom nazwy); „Wzrost ludności” — „Wysoki” (najwyższa etykieta; pamiętać, że to poziom nazwy, nie „trudniej dla gracza”). NIE zmieniano jako niejednoznacznych (zostają domyślne): Typ świata (Kontynenty/Pangea/Wyspy/Ziemia nie są skalą), Warunki zwycięstwa, Chatki, Administratorzy (WYŁ. — potrzebne, by decyzje produkcji szły ręcznie), Mgła F, Bitwy (ręczna i automatyczna), Trafienia (Pewne). Geometria mapy: główne przebiegi A/A2/B na rozmiarze Standardowym i 30% lądu (patrz „Geometria maksymalna” niżej).

Kroki kreatora (obie rozdzielczości): wysokość kart kroku 4 — wszystkie 14 wierszy siatki mają tę samą wysokość 101 px, a kontrolki (strzałki) leżą w tym samym przesunięciu 60 px od góry karty (dwie ostatnie karty „Administratorzy”, „Odkrywanie mapy klawiszem F” identyczne z resztą) → FALA 978 DZIAŁA. „Szczegółowość świata” widoczna w „Zaawansowane” → OK. „Przywróć domyślne”: po ustawieniu maksimów wartości realnie wracają do standardowych (Trudność miast-państw Trudny→Normalny, Prędkość Długa→Standardowa, Poziom Trudny→Normalny, Barbarzyńcy Trudny→Normalny, Miasta-państwa 7→6) — zrzut `1920-krok4-po-przywroc.png` → OK. Licznik „Ustawień innych niż standard: N” pokazuje 5 przy zadanych maksimach głównej siatki (4 zmienione + liczba miast-państw 7≠6) — zgodne.

## KROK 3 — przebieg 25 tur, 1920x1080 (PRZEBIEG A, TAG r3) — 25/25
Świat wygenerowany w 101 s (wysoka szczegółowość, Standardowy); pętla 25 tur 435 s. Czas tury (klik → zmiana licznika, bez obsługi okien): min 2,4 s, mediana 3,7 s, max 6,0 s, średnia 3,9 s. Obsługa okien osobno: max 19,1 s (tura 2: decyzja produkcji), suma 87,7 s. Konsola: 0 error, 0 pageerror, 0 crash; 73 warning (rejestrowane niżej).

| Krok | Wynik | Dowód |
|---|---|---|
| Start menu, kreator 1–4, start | OK | `1920-krok4-*.png`, `1920-start-stolica.png` |
| Założenie stolicy | OK (przez hak) | `1920-start-stolica.png` |
| Przełącznik „Korzystaj z zapasów” (FALA 979) | OK — WŁĄCZONY domyślnie (checkbox `checked=true`, widoczny pill „on”); po wczytaniu zapisu nadal włączony | `1920-start-spichlerz-panel.png`, `1920-po-wczytaniu-spichlerz.png` |
| Tura 2: „Produkcja: Ateny — kolejka pusta” | OK — karta „Otwórz →” → panel miasta → w stanie Kamień jedyna odblokowana budowa to Pałac (320 Pracy, ~107 tur) wybrana przyciskiem „Buduj”, „Wróć na mapę” → tura przeszła | `1920-produkcja-po-wyborze.png` |
| Zapis → wczytanie ze slotu UI (tura 10) | OK — Menu → Zapisz → nazwa → „Zapisz” → Menu → Wczytaj → wiersz → „Wczytaj”: tura 10=10, miasta 64=64, jednostki 97=97, przełącznik zapasów włączony=włączony (stan zgodny); kontynuacja do tury 25 po wczytaniu | `1920-zapis-okno.png`, `1920-wczytanie-okno.png`, `1920-po-wczytaniu.png` |
| Panel miasta rywala (FALA 977) | częściowo — patrz „NIE ZMIERZONO” | `1920-rywal-klik-city1.png`, `1920-rywal-panel-city1.png` |
| 25 tur bez blokady | OK — 25/25, licznik tury rośnie 1 po 1 | `1920-tura5/15/25.png`, wynik JSON |

## KROK 4 — 1366x768 (PRZEBIEG B, TAG r3) — 25/25
Świat 47 s; pętla 603 s. Czas tury: min 1,8 s, mediana 3,1 s, max 114,1 s (tury 19 i 20 — patrz uwaga o ekranie powitalnym), średnia 12,0 s; obsługa okien max 10,9 s. Konsola: 0 error, 0 pageerror, 0 crash. Wszystkie kroki jak w 1920 (kreator wysokości kart 101/60 px, maksima 24/24, Przywróć domyślne, zapis→wczytanie zgodne 10=10, 65=65 miast, 108=108 jednostek, zapasy włączone; panel Informacja miasta-państwa). Tura 25 blokada skarbca rozwiązana przyciskiem „Zwiększ podatek do 60%” z karty blokady (`1366-karta-blokady-konca-tury.png`). Awarii/crashu Chromium w tych przebiegach: 0 (liczba wystąpień = 0; patrz też PRZEBIEG A2/C poniżej).

## Blokady końca tury obsłużone przyciskami UI (FALA 972)
- Przebieg D (wersja wcześniejsza harnessu, ta sama logika bramki): tura 15 — karta „Skarbiec pod presją: Za ok. 3 tury skarbiec nie wystarczy na koszty tury…” (ZAPOWIEDŹ, 3 tury przed blokadą), tura 18 — blokada „Nie można zakończyć tury. Skarbiec: zabraknie …” → przycisk „Zwiększ podatek do 80%” → tura przeszła. Plik `pomiary/r3/wynik-1920x1080-przebieg-D-wczesniejsza-wersja-harnessu.json`.
- Przebieg B: blokada w turze 25 → „Zwiększ podatek do 60%” → OK. Przebieg A: bez blokady skarbca w 25 turach.
- UWAGA: w przebiegach A2 i B zapowiedź „Skarbiec pod presją” NIE została zarejestrowana przez harness w turach przed blokadą (A2 t16, B t25) — harness czyta tylko tekst widoczny w DOM i zrzuty robi co 5 tur; NIE ZMIERZONO, czy zapowiedź wystąpiła (dowód zapowiedzi istnieje tylko z przebiegu D).

## PRZEBIEG A2 (1920x1080, ta sama wersja harnessu) — zatrzymanie w turze 16 (konkretna przyczyna)
15/16 tur; w turze 16 przycisk „Zakończ turę” zablokowany przez bramkę skarbca: „Nie można zakończyć tury. Skarbiec (złoto): po zakończeniu tury zabraknie 7. Pomogą: podatek złota: +3 złota/turę; rozwiązanie jednostek (złoto): +16 złota/turę. Nawet maksymalny podatek nie wystarczy — zmniejsz wydatki (rozwiąż jednostki).” Jedyny przycisk karty to „Zmienię sam” (otwiera panel podatków); harness nie wydaje rozkazu rozwiązania jednostki, więc tura nie przeszła. To jest zamierzona reguła przy kosztach „Wysoki” (por. DIAG-HIGHCOST), nie błąd gry; ograniczenie harnessu. Zrzuty: `1920-przebieg2-blokada-tura16.png`, `1920-przebieg2-karta-blokady.png`. Konsola: 0 error.

## Geometria maksymalna (PRZEBIEG C, TAG max) — NIE ZMIERZONO
Zadane „Rozmiar mapy = Bardzo ogromny”, „Udział lądu = 80% lądu / 20% morze” (przy tym rozmiarze maks. Liczba cywilizacji = 8, Miasta-państwa = 9; podgląd startu: „9 rywali miast-państw, 7 obcych cywilizacji na mapie”; read-back OK, `1920-GEOM-max-krok4-maksima.png`). Generowanie świata w Chromium nie zakończyło się w ~22 min (start 21:58:27, przerwane 22:20:31); o 22:20:31 DWA niezależne przebiegi (C i A2) straciły przeglądarkę w tej samej sekundę („Target page, context or browser has been closed”) — to przerwanie z zewnątrz (najpewniej sprzątanie procesów Chrome przez inny workflow na tej samej maszynie), nie błąd gry. Wniosek: czas generowania mapy „Bardzo ogromny + 80% lądu” w headless Chromium > 22 min (zgodne z kandydatem K-LAND80-CZAS z #369: >900 s) — przebiegów 25 tur dla tej geometrii nie wykonano.

## Napis o limicie rywali w Kamieniu (FALA 970 / Q104=C) — NIE ZMIERZONO / nie dotyczy
Przy rozmiarze Standardowym napis się nie pojawia (zgodnie z Q104=C: tylko Duży/Ogromny). Przy „Bardzo ogromny” (przebieg C) napis „W Epoce Kamienia jest tylko N cywilizacji…” nie był widoczny na zrzucie kroku 4 w widocznej części strony; NIE ZMIERZONO, czy znajdował się niżej (harness nie przewijał).

## Bitwa (zadanie 6) — NIE ZMIERZONO
W żadnym z przebiegów (A, A2, B, D — łącznie ~90 tur gry przy Barbarzyńcach „Trudny”) nie powstała bitwa ani okno ataku/wyboru „automatyczna/ręczna”; brak zdarzeń do obsłużenia, więc scena bitwy nie została załadowana. Skutek: ładowanie sceny, jednostki i zakończenie bitwy NIE ZMIERZONO w tej rundzie.

## Panel miasta rywala (FALA 977, zadanie 4) — częściowo
Klik w miasto-państwo (Sparta) po ruchu kamery: gra pokazuje okno „Obce miasto / Sparta — Co chcesz zrobić? INFORMACJA | DYPLOMACJA | ANULUJ”; po „INFORMACJA” otwiera się panel „POLE MAPY — KLIKNIĘTY HEKS” z rozbiciem plonów pola i wierszami „Miasto: Sparta · miasto-państwo; Właściciel: Sparta · Grecy · miasto-państwo; Ludność: N” — brak błędu konsoli, brak wyjątku (OK, 1920 i 1366). Składnik „Cywilizacja” rozbicia wzrostu w tym widoku NIE występuje (panel pola mapy nie ma rozbicia wzrostu miasta); nie znalazłem ścieżki UI do pełnego panelu miasta (cityPanel) obcego miasta → składnik „Cywilizacja” w panelu rywala NIE ZMIERZONO na żywo (test FALI 977 sprawdza funkcję liczącą, nie UI). Drugie rywalskie miasto (AI, poza polem widzenia) nie otworzyło panelu przy kliku (ten sam panel poprzedniego pola) — NIE ZMIERZONO.

## Log konsoli (error + warn)
Wszystkie 3 przebiegi (A, B, A2): error = 0, pageerror = 0, crash = 0. Warning (unikalne, bez wpisów `[EndTurn] START/DONE tura N`): (1) `GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels` (swiftshader, jednorazowo); (2) `[clusters] capital-sep: 25 niewykonalne dla 7 civ na 168x120, obnizono do 23/24` (informacyjne: separacja stolic obniżona automatycznie); (3) `[ClusterStart] deferred foreign clusters: założono 42 z 48 (6 odrzuconych przez canFoundCity)` — 6 z 48 klastrów obcych cywilizacji (12,5%) odrzuconych przy starcie (patrz kandydaci). Surowe logi: `pomiary/r3/konsola-*.log`.

## Kandydaci błędów gry (z dowodem; NIE poprawiano)
| P | Opis jednym zdaniem (skutek dla gracza) | Dowód |
|---|---|---|
| P3 | W kreatorze krok 4 napis „Ustawień innych niż standard: N” jest prawie niewidoczny (bardzo mały i ciemnoszary na ciemnym tle), więc gracz nie zauważy, że zmienił 5 ustawień. | `1920-krok4-maksima.png`, `1366-krok4-maksima.png` |
| P3 | Przy starcie 12,5% klastrów obcych cywilizacji (6 z 48) jest odrzucanych (`canFoundCity`), więc na mapie jest mniej miast-państw/rywali niż zadano; w podglądzie kreatora liczby są zadane, nie osiągnięte. | log konsoli „założono 42 z 48”, `r3/konsola-1920x1080-przebieg-OK.log` |
| P3 | Gdy podatek nie wystarcza do uniknięcia blokady skarbca, karta blokady oferuje tylko „Zmienię sam”; brak przycisku/skrótu do rozwiązania jednostki — gracz musi sam znaleźć jednostki. | `1920-przebieg2-karta-blokady.png` (UX; reguła zamierzona wg Q109) |
| P3 | Ekran powitalny pierwszego kontaktu otwarty po fazie AI wstrzymuje zakończenie przejścia tury do zamknięcia (w B tury 19–20: ~114 s czekania harnessu 90 s bez pollingu okien) — gracz widzi to od razu, to ograniczenie harnessu, nie błąd. | `wynik-1366x768-przebieg-OK-25z25.json` tury 19–20 |
| info | Dla „Bardzo ogromny + 80% lądu” generowanie świata w Chromium > 22 min (por. K-LAND80-CZAS, #369). | przebieg C |
Brak kandydatów o priorytecie P1/P2 (żadnych wyjątków, crashu gry ani nieprzechodzącej tury z winy gry).

## Zgodność z dispatchem (KRYTERIA)
Tabela kroków (OK/BŁĄD/NIE ZMIERZONO + zrzut): jw.; 25 tur z czasem tury: 1920x1080 25/25 (mediana 3,7 s), 1366x768 25/25 (mediana 3,1 s); log konsoli: 0 błędów; lista kandydatów z dowodem: jw.; surowe małe dane: `pomiary/r3/` (3 wyniki JSON + 1 wynik D/C + 3 logi, 22 PNG; razem z plikami z rund 1–2 liczba PNG w `pomiary/` ≤ 40).
BLOKADY: brak blokady procesowej. Utrata przeglądarki 22:20:31 (infrastruktura, wspólna maszyna) uniemożliwiła przebieg „Bardzo ogromny”.
NASTĘPNY KROK: Evaluator (SONNET) — sprawdzić zgodność liczb z `pomiary/r3/*.json` i zrzutów; ewentualny temat uzupełniający: bitwa na żywo (np. przez hak `?civTest=1` z `addUnit`/`setWar`), pełny panel obcego miasta, geometria maksymalna z obniżonym udziałem lądu.
DEPLOY/PUSH: NIE WYKONANO
