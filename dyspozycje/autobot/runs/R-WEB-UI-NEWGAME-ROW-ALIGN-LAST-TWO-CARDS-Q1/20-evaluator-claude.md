STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-NEWGAME-ROW-ALIGN-LAST-TWO-CARDS-Q1
GOAL: wszystkie karty siatki kroku 4 kreatora mają tę samą wysokość i wyrównanie kontrolek; G-2 rozstrzygnięte.
ZMIANY/COMMIT: oceniany kandydat e358242147dd2d6f56a33349172890a46da36a4e (baza 6b1aa1c74). Allowlista (git diff --name-only): 10-operator-claude.md, 2 PNG w pomiary/, gra/src/ui/newGameFlow.ts (1 reguła CSS .srow-hdr min-height 28->39 px), gra/tools/newgame-sett-grid-layout-test.cjs (tylko część G-2). Zgodne z allowlistą; brak zmian w gra/data i silniku; asercje nie osłabione (stara asercja 16 px zachowana dla stanu bez napisu, dodane nowe dla stanu z .stone-opp-notice).
TESTY (własne odtworzenie, surowe wyjście):
- newgame-sett-grid-layout-test: 76 pass / 0 fail (rc=0).
- Własna mutacja: cofnięcie CSS 39->28 px na kandydacie = 68 pass / 8 fail (rc=1) -> test wykrywa regres (kontrolki/wartość kart). Przywrócono plik.
- tsc --noEmit: tylko znany eventViewport.ts(38,24) TS2488.
- logic-test 213/213; tech-tree-test 20/0; research-test ALL GREEN; unit-replace-test 21/21; combat-test "All sanity checks passed".
- newgame-adv-tooltip 30/0; bottom-navigation 270/0; menu-reorder PASS (6 konfiguracji); settings-layout-reposition PASS.
- NIE ZMIERZONO: newgame-defaults, stone-age-opponents-notice (nie uruchomione w tej rundzie Evaluatora); własne zrzuty przed/po (zweryfikowano tylko istnienie PNG Operatora i pomiar liczbowy testu).
BLOKADY: brak.
UWAGI:
1. (nota, nie zarzut) Poprawka podnosi WSZYSTKIE karty o 11 px (90->101), a nie tylko dwie; to skutek wizualny do zaakceptowania lub skrócenia etykiety (decyzja tekstowa). Wartość 39 px jest zakodowana na 3 linie etykiety; dłuższa/zawinięta do 4 linii etykieta (inny język, węższy viewport) znów rozjedzie kontrolki.
2. (nota) Mutacja CSS-only daje 8, nie 10 czerwonych asercji, bo test po poprawce G-2 akceptuje napis; dowód mutacyjny G-1 jest pełny.
3. Testy nadpisują pliki evidence w innych runs/ (przywrócone git checkout, poza commitem).
RUNDY: Evaluator 1/5
NASTĘPNY KROK: Obrona / Final Control
DEPLOY/PUSH: NIE WYKONANO
