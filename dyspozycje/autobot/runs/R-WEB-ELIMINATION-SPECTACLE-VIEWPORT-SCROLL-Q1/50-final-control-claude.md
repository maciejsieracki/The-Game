STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ELIMINATION-SPECTACLE-VIEWPORT-SCROLL-Q1
GOAL: Potwierdzić w pełnej grze, że modal eliminacji (spectacle i bez) mieści się w widoku i przewija do końca na 4 rozmiarach okna; poprawić układ, jeśli nie.
ZMIANY/COMMIT: kandydat 2df8118be (baza d6752ee5c; merge-base --is-ancestor = OK). git diff --stat: 4 pliki, +198/-30: gra/src/ui/civElimNotice.ts (1 linia CSS: .cen-card max-height calc(100dvh-40px), overflow-y:auto, overscroll-behavior:contain), gra/tools/elimination-window-scroll-test.cjs, 2 raporty runs/<ID>/ (10, 30). Wszystko w allowliście; zero zmian logiki gry ani gra/data.
TESTY (własne, surowe wyjście, worktree na 2df8118be, npm ci):
- tsc --noEmit: 0 błędów
- logic-test 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0
- elimination-window-scroll-test.cjs: 136 PASS / 0 FAIL, exit 0
- Mutacja (usunięcie max-height/overflow z .cen-card): 124 PASS / 12 FAIL (czerwony) — test łapie defekt; poprawka przywrócona, drzewo czyste.
OCENA ZARZUTÓW:
1 (brak pomiaru w pełnej aplikacji): ODDAL jako uwaga. Brak haka ?civTest=1 na zdobycie ostatniego miasta miasta-państwa; dispatch dopuszcza alternatywę "poprawka z testem czerwonym na bazie" — spełniona dla civElimNotice (realny defekt: karta bez max-height; 16 FAIL na bazie wg obrony, 12 FAIL w mojej mutacji). Zgłoszenie właściciela (Milet, t32) pozostaje NIE_ODTWORZONE w żywej grze.
2 (resize przy otwartym modalu, ponowne otwarcie): obrona NAPRAWIŁA; harness zawiera sekcję [4], PASS.
3 (poziom maksymalny ustawień): ODDAL jako uwaga; harness renderuje modale bezpośrednio, ustawienia gry nie mają tu wpływu; NIE_ZMIERZONO w żywej grze.
4 (dane syntetyczne): NAPRAWIONE (etykiety z data/resources.json, 15 surowców, wersja 30 pozycji).
5 (civElimNotice nieobjęty): NAPRAWIONE (sekcja [5] + poprawka CSS).
6 (zrzuty nieobejrzane): obrona obejrzała 4 z 16, Evaluator 1; ja zrzutów nie oglądałem, opieram się na asercjach geometrii (top>=0, bottom<=innerHeight, przycisk OK w widoku po przewinięciu). Uwaga, nie blokada.
BLOKADY: brak blokad technicznych. Otwarte (niewstrzymujące wdrożenia poprawki CSS): brak pomiaru w pełnej grze.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora (2df8118be) i deploy wg osobnej autoryzacji. UWAGI-DLA-ORKIESTRATORA: osobny temat na hak w civ-test-hooks.ts (podbój ostatniego miasta miasta-państwa) + pomiar w pełnej grze na ustawieniach maksymalnych, jeśli właściciel chce potwierdzenia zgłoszenia z Miletu.
DEPLOY/PUSH: NIE WYKONANO
