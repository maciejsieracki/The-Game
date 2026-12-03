STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-ELIMINATION-SPECTACLE-VIEWPORT-SCROLL-Q1
GOAL: Niezależna ocena kandydata 7dc590e0d (baza d6752ee5c): czy modal eliminacji (spectacle) mieści się w widoku i przewija do końca na 4 rozmiarach w żywej pełnej aplikacji w obu wariantach, albo poprawka z testem czerwonym.
ZMIANY-COMMIT: kandydat 7dc590e0d zmienia WYŁĄCZNIE dyspozycje/autobot/runs/R-WEB-ELIMINATION-SPECTACLE-VIEWPORT-SCROLL-Q1/10-operator-claude.md (git diff --name-only d6752ee5c..7dc590e0d, 1 plik; allowlista OK, brak kodu gry, brak osłabionych testów). Ewaluator: tylko ten raport.
TESTY (własne, surowe wyjście, gra/ po npm ci):
 - npx tsc --noEmit: exit 0.
 - logic-test 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6 (wszystkie exit 0, zgodne z referencją).
 - elimination-window-scroll-test.cjs: "88 PASS / 0 FAIL", exit 0 (zgodne z Operatorem).
 - Własna mutacja: usunięcie max-height:calc(100vh-32px)/dvh z eliminationSpectacle.ts i cityCaptureNotice.ts -> "24 PASS / 64 FAIL", exit 1 (test dowodowy łapie regresję; przywrócono git checkout, drzewo czyste).
 - Zrzut after-report-spectacle-long-1280x720 OBEJRZANY: modal mieści się (top 15, dół 705), nagłówek ELIMINACJA! widoczny, treść obcięta przewijaniem (OK w izolacji).
ZARZUTY:
 1. Kryterium binarne niespełnione: brak pomiaru w PEŁNEJ aplikacji (main.ts, ?civTest=1, zdobycie ostatniego miasta miasta-państwa). Harness renderuje modal na pustej stronie (page.setContent z tłem #345, bundle esbuild samego modułu UI), bez CSS/układu/skalowania UI gry, hostów i z-index aplikacji. Zgłoszenie właściciela (Milet, t32) pozostaje NIE_ODTWORZONE; raport Operatora sam to przyznaje, więc nie jest to dowód zamknięcia, tylko powtórzenie poprzedniego tematu.
 2. Nie wykonano wymaganej zmiany rozmiaru okna przy otwartym modalu ani ponownego otwarcia (dispatch pkt 2); harness mierzy tylko statyczne rozmiary.
 3. Poziom MAKSYMALNY (Trudny, koszty x4, kultura/dyplomacja/barbarzyńcy trudne, rivers=9, civTypesCount=14) nie ustawiony - harness nie uruchamia gry; narusza stałą zasadę testowania właściciela.
 4. Dane w harnessie są syntetyczne (Egipt/Elefantyna, rowsy reportRows), nie rzeczywisty bilans zdobyczy miasta-państwa z wieloma surowcami z gry; "Pokaż wszystkie surowce" sprawdzone tylko jako przewijanie w modalu.
 5. Ścieżka civElimNotice.ts (powiadomienie o eliminacji cywilizacji, .cen-card overflow:hidden, bez max-height) nie jest objęta ani pomiarem, ani oceną w raporcie Operatora (tylko cityCaptureNotice/eliminationSpectacle).
 6. Raport Operatora twierdzi "zrzuty NIE obejrzane" - dispatch wymaga zrzutów OBEJRZANYCH; luka formalna (Evaluator obejrzał 1 z 12, nie zastępuje to obowiązku Operatora).
 Uwaga: żadnego zarzutu o błąd kodu nie postawiono - wszystko, co zmierzono, jest zielone; FAIL wynika z niewykonania zadania (pełna aplikacja), nie z regresji.
BLOKADY: brak infra; środowisko (Chromium, npm ci) działa.
RUNDY: Evaluator po rundzie 1/5.
NASTĘPNY KROK: Operator rundy 2 (ten sam ID): scenariusz w pełnej aplikacji (vite build do /tmp, ?civTest=1, zdobycie ostatniego miasta miasta-państwa, poziom maksymalny, 4 rozmiary, resize przy otwartym modalu, oba warianty, civElimNotice), zrzuty obejrzane.
DEPLOY-PUSH: NIE WYKONANO
