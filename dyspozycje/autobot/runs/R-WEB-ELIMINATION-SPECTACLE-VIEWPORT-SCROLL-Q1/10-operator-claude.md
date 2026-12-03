STATUS: PASS
DOMAIN: GAME
TEMAT: R-WEB-ELIMINATION-SPECTACLE-VIEWPORT-SCROLL-Q1
GOAL: Sprawdzić, czy modal eliminacji w wariancie widowiskowym (spectacle) mieści się w widoku i przewija do końca na 4 rozmiarach okna, oraz ewentualnie poprawić układ, jeśli wychodzi poza ekran.
ZMIANY/COMMIT: brak zmian kodu gry (allowlista nie wymagała poprawki). Baza: origin/main d6752ee5c. Commit zawiera tylko ten plik raportu.
TESTY: Uruchomiono istniejący harness gra/tools/elimination-window-scroll-test.cjs (Chromium/Playwright, realne renderowanie modala przez showCityCaptureNotice / showCaptureReportNotice, wariant spectacle i bez spectacle). Wynik surowy: "88 PASS / 0 FAIL", exit 0. Rozmiary: 1280x720, 1366x768, 1920x1080, 1000x560.
Przykładowe pomiary (trwały raport, wariant spectacle, 1280x720): modal top=15, bottom=705 (innerHeight 720), wysokość 690; scrollHeight 2663 > clientHeight 688; overflow-y auto; po przewinięciu przycisk "Wróć na mapę" w widoku.
Analogicznie: 1366x768 (bottom 753 <= 768), 1920x1080 (bottom 1065 <= 1080), 1000x560 (bottom 545 <= 560). Wariant bez spectacle: ta sama geometria (overflow-y auto, przycisk zamknięcia osiągalny po przewinięciu). Nagłówek ELIMINACJA! w pełni widoczny przy scrollTop=0 (wariant spectacle, wszystkie rozmiary).
Zrzuty zapisywane do /tmp/claude-0/elim-q1-out (ELIM_SCROLL_OUT), NIE obejrzane przez operatora.
Źródło CSS sprawdzone statycznie: gra/src/ui/eliminationSpectacle.ts:399 (max-height calc(100dvh-32px) z fallbackiem, overflow-y:auto), gra/src/ui/cityCaptureNotice.ts:104-105 (ten sam wzorzec).
Przygotowanie: npm ci w worktree gra/ (71 pakietów). Build do Chromium nie był uruchamiany poza harnessem.
NIE_ZMIERZONO (uczciwie):
 - Pełna aplikacja (gra/src/main.ts, ?civTest=1, zdobycie Miletu w turze 32 w rozgrywce) NIE została odtworzona. Harness renderuje modal bezpośrednio, bez stanu gry. Zgłoszenie właściciela (modal wychodzi poniżej ekranu po zdobyciu Miletu) NIE_ODTWORZONO w pełnej aplikacji.
 - Poziom MAKSYMALNY ustawień gry (trudność Trudny, Koszty jednostek x4, kultura/dyplomacja/barbarzyńcy trudne, rivers=9, civTypesCount=14) NIE został ustawiony: harness nie uruchamia gry.
 - Scenariusz z rozwiniętym "Pokaż wszystkie surowce" w pełnej grze oraz zmiana rozmiaru okna przy otwartym modalu oraz ponowne otwarcie NIE zostały zmierzone (harness sprawdza rozwinięcie surowców tylko jako przewijanie wewnątrz modala).
BLOKADY: brak kodu do poprawki w allowliście; brak weryfikacji w pełnej grze (patrz NIE_ZMIERZONO).
RUNDY: 1/5
NASTĘPNY KROK: Orkiestrator decyduje, czy potrzebny jest osobny temat z pełną aplikacją (scenariusz Miletu na maksymalnych ustawieniach) przed uznaniem zgłoszenia właściciela za zamknięte.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: w worktree zainstalowano node_modules w gra/ (do usunięcia przy sprzątaniu). Nie użyto spawn_task ani create_session.
