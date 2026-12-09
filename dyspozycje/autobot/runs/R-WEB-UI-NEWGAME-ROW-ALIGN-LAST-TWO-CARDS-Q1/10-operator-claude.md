STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-NEWGAME-ROW-ALIGN-LAST-TWO-CARDS-Q1
GOAL: wszystkie karty siatki kroku 4 kreatora nowej gry mają tę samą wysokość i wyrównanie kontrolek (G-1); G-2 (odstęp siatka→„Twój start” 36,98 px) rozstrzygnięty jako zamierzony napis, poprawiony test.
ZMIANY/COMMIT: baza 6b1aa1c74 (= origin/main = kandydat TDWIZ r1). Allowlista: gra/src/ui/newGameFlow.ts (1 reguła CSS `.civ-newgame .srow-hdr`), gra/tools/newgame-sett-grid-layout-test.cjs (tylko część G-2), dyspozycje/autobot/runs/R-WEB-UI-NEWGAME-ROW-ALIGN-LAST-TWO-CARDS-Q1/**. Bez zmian w gra/data i silniku. SHA: patrz sekcja SHA w wyniku StructuredOutput (commit operatora).

PRZYCZYNA (G-1, zmierzona w żywym DOM, headless Chromium 1920x1080, ustawienia domyślne, maksimum = domyślne bez zmian ustawień):
- Etykieta „Odkrywanie mapy klawiszem F (tryb testowy)” zawija się do 3 linii (`.sl` 39 px) w szerokości karty 205 px, więc nagłówek `.srow-hdr` rośnie z 28 do 39 px.
- Karta tej etykiety ma wysokość 101 px (zamiast 90), a jej sąsiadka w tym samym wierszu „Administratorzy” jest rozciągana przez `align-items:stretch` do 101 px. Kontrolki (`.sctl`) przesuwają się o 11 px w dół w obu kartach (offset 60 zamiast 49), a wartość `.sv` ląduje na offsecie 65,5 zamiast 54,5.
- Pozostałe 12 kart: wysokość 90, `.sctl` na offsecie 49, `.sv` na 54,5.

POPRAWKA: `.civ-newgame .srow-hdr{min-height:39px}` (było 28 px) — nagłówek rezerwuje wysokość na 3 linie etykiety. Wszystkie 14 kart ma teraz wysokość 101 px, `.sctl` na offsecie 60 i `.sv` na 65,5 px (identyczne). Skutek dla gracza: karty są o 11 px wyższe; wyrównanie we wszystkich kartach. Zrzuty DOM: pomiary/krok4-PRZED-1920x1080.png i pomiary/krok4-PO-1920x1080.png (viewport 1920x1080, dpr 1).

G-2 (odstęp siatka→„Twój start” 36,98 px w stanach zmienionych): ŹRÓDŁO = napis `.sett-note.stone-opp-notice` („Epoka Kamienia”, renderSettStep w newGameFlow.ts ok. l. 2388), wstawiany między `.sett-layout` a `.start-preview`, gdy limit rywali wynika z puli epoki (decyzja Q104=C, FALA 970, commit 8a4c02bf0). Mierzone: napis zaczyna się 5,59 px pod siatką (.35rem), ma 15,4 px wysokości, „Twój start” 16 px pod napisem. Suma 37 px = zamierzone. Nie jest to wada układu; w default stanie napisu nie ma i odstęp 16 px jest zachowany. Test poprawiony: gdy `.stone-opp-notice` istnieje, asercje są: siatka→napis = 5,6 px, napis→„Twój start” = 16 px; w przeciwnym razie stara asercja 16 px bez zmiany.

TESTY:
- newgame-sett-grid-layout-test.cjs: baza 64 pass / 10 fail → po poprawce 76 pass / 0 fail (asercje nie osłabione; odstęp dla przypadku bez napisu zachowany; mutacje A/B1/B2 nadal w teście).
- Mutacja/dowód: cofnięcie poprawki CSS (baza) daje dokładnie 10 czerwonych asercji (offset kontrolek i wartości na 14 kartach w 4 scenariuszach + odstęp 36,98 w 2 scenariuszach), co potwierdza, że test wykrywa błąd.
- tsc --noEmit: jedyny błąd to znany przedistniejący eventViewport.ts(38,24) TS2488.
- Bramki referencyjne: logic-test rc=0 (PASS), tech-tree-test 20 pass/0 fail, research-test 33/33, unit-replace-test rc=0 (cross-type melee matrix OK), combat-test rc=0 ("All sanity checks passed").
- Pozostałe testy kreatora (wynik tej rundy, po poprawce): newgame-adv-tooltip 30/0; newgame-bottom-navigation 270/0; newgame-menu-reorder-layout PASS (6 konfiguracji); newgame-settings-layout-reposition PASS (14 kart, 19 wierszy zaawansowanych); newgame-defaults 62/0; newgame-stone-age-opponents-notice rc=0 (bez linii podsumowania w logu).
- NIE ZMIERZONO / BLOKADA ŚRODOWISKA: newgame-prefs-notice-reset-test i newgame-adv-apply-btn-test nie startują: Playwright nie znajduje przeglądarki `/opt/pw-browsers/chromium_headless_shell-1228/...` (brak fallbacku w tych skryptach). Nie są to regresje kodu; wymagają ręcznego uruchomienia z dostępnym Chromium. Do zweryfikowania przez orkiestratora przy bramkach.
- Zrzuty: w tej rundzie wykonano pomiar DOM i zrzuty viewport 1920x1080 dpr 1; zrzuty dla człowieka dpr 2 NIE ZMIERZONO (nie wykonano).
- Maksimum poziomu testu: ustawienia domyślne oraz scenariusze Super Huge i 5 cywilizacji AI są wg dispatchu; 1366x768 też przechodzi. Poziom „maksymalny” w sensie suwaków dla tego testu = Super Huge (najdłuższa etykieta wartości), zgodnie z istniejącym testem.

BLOKADY: brak. Uwaga: wszystkie testy uruchomione z tej rundy nadpisały pliki evidence w R-WEB-NEWGAME-DEFAULTS-Q1 i R-WEB-NEWGAME-MENU-REORDER-Q1 (zapis zrzutów przez testy); przywrócone `git checkout`, nie są w commicie.

UWAGI-DLA-ORKIESTRATORA:
- Poprawka zwiększa wysokość wszystkich kart kroku 4 o 11 px (nie tylko dwóch). Gdyby właściciel chciał zachować 90 px dla pozostałych kart, trzeba skrócić etykietę „Odkrywanie mapy klawiszem F (tryb testowy)” — to decyzja tekstowa, nie inżynierska; zapisuję jako uwagę, nie pytanie.
- Dwa testy w pkt TESTY wymagają dostępnego Chromium (problem środowiska, nie kodu).

NASTĘPNY KROK: integracja/Evaluator (bramka: newgame-sett-grid-layout-test 76/0 + bramki referencyjne).
RUNDY: 1/5 (ostatni werdykt: brak; to pierwsza runda Operatora)
DEPLOY/PUSH: NIE WYKONANO
