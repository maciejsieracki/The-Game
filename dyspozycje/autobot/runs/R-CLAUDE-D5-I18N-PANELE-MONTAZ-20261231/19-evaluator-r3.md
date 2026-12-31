STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231
GOAL: W grze EN zamontowany panel miasta nie pokazuje polskich tekstów (pomiar znacznikiem / zrzutem DOM, klucze, test PL/EN, mutacja, bramki).
ZMIANY/COMMIT: ocenia 5ef9d8330a24605833962ca3de0bab07936232f8 (gałąź claude-wip/d5-panel-miasta). Zakres diffu względem bazy 45642ad8c9: 5 plików, wszystkie w allowliście. Kod: tylko src-tauri/frontend-v2/src/main.cityPanel.test.mjs (+ komentarz ENGINE_NAMES z 4aad0f00a9). Raporty runu: 00-dispatch.md, 10-operator-r1.md, 14-operator-r2.md, 18-operator-r3.md. Brak zmian w gra/, locales/, src/ (paneli), tools/. Ewaluator niczego nie zmienił ani nie commitował. Worktree oceny (eval-1-PANELE-MONTAZ-20261231-r3) usunięty.

TESTY (wykonane samodzielnie we własnym worktree na 5ef9d833, npm ci w src-tauri/frontend-v2):
- node --test src/main.cityPanel.test.mjs: tests 27, pass 27, fail 0, cancelled 0, skipped 0 (w tym nowy test „the EN panel repeats no Polish text of the frontend, in every tab”).
- MUTACJA (czerwień potwierdzona): src/controller/cityPanelSections.ts:234 literał „ℹ Szczegóły” zamiast klucza k07b-p1-szczegoly. Wynik: not ok 19 (nowy test) i not ok 20, pass 25, fail 2. Plik przywrócony; git status czysty.
- npm run typecheck: exit 0. npm run check: exit 0. npm run test:i18n: exit 0. npm run harness:i18n: exit 0, WYNIK: PASS. npm run harness:newgame: exit 0 (oczekiwane=140, known_bug=6, nieoczekiwane=0, nieaktualne=0).
- node --test tools/*.test.mjs tools/dom-harness/*.test.mjs: tests 280, pass 275, fail 0.
- KOD-EN: node --test tools/i18n/check-new-code-en.test.mjs (z korzenia repo): pass 122, fail 0.
- git diff --check dla commita: exit 0.
- Nie uruchamiano cargo (brak zmian w Rust) ani natywnej aplikacji Tauri; nie uruchamiano npm run build/dev.

WERYFIKACJA ZRZUTU (K1): /tmp/claude-0/s/978716030049/scratchpad/d5-dump.json zgadza się z raportem operatora: 9 zakładek w obu językach; EN 155 unikalnych tekstów, PL 157; wspólne teksty 12: ‹ › × 2 4 (neutralne), Rzym, Wojownik, Zwiadowca, stolarnia, ich title oraz Prod. Brak polskich znaków diakrytycznych w tekstach EN.
WERYFIKACJA ZAMONTOWANIA (K1): src/main.ts:161 („Other panels stay unmounted.”), main.ts:34/365 (cityPanelHost), main.ts:167 (diploListMount), main.ts:168 (cityListMount). Spis zgodny z raportem r1/r2.
WERYFIKACJA DANYCH SILNIKA: city-names-pools.json:120 („Rzym”), units.json:3 („Wojownik”), units.json:299 („Zwiadowca”), buildings.json:3 (id „stolarnia”). Zgodne z komentarzem w teście.

BLOKADY:
1. Cel tematu („EN nie pokazuje polskich tekstów”) nie jest spełniony w całości: nazwy z silnika (Rzym, Wojownik, Zwiadowca, stolarnia) zostają po polsku w EN. Decyzja właściciela otwarta (zgodnie z raportem operatora).
2. Pokrycie: jeden fixture CITY_WITH_UNITS; brak fixture z budynkami i kolejką produkcji (dispatch: „sam rozmiar nie jest powodem BLOCK”; zostaje jako notatka).

RUNDY: 3/10 (runda oceniana: 3).
NASTĘPNY KROK: Final Control r3 z tym samym ID. Decyzja właściciela: (a) nazwy silnika w EN, (b) „Prod.” w locales/en/ui-city.ftl:11. Przed integracją: poprawki z findings 2 i 3, albo jawna akceptacja właściciela.
DEPLOY/PUSH: NIE WYKONANO

FINDINGS (ustalenia do naprawy lub decyzji; nie blokują PASS-WITH-NOTES, ale poprawki 2 i 3 są w zakresie tematu):
1. src-tauri/frontend-v2/src/main.cityPanel.test.mjs:781 (ENGINE_NAMES) i asercja deepEqual na engineNames: test ZAKŁADA, że cztery polskie nazwy z silnika pozostaną w EN. Zielony test nie oznacza spełnienia celu. Gdy właściciel przetłumaczy dane silnika, test padnie i trzeba go zmienić. Oczekiwana poprawka: zostawić jak jest, ale w raporcie i w komentarzu jawnie oznaczyć jako „wyjątek do decyzji właściciela, nie akceptacja” (już jest w komentarzu; brak w BLOKADACH runu jest zrobiony, tu tylko potwierdzam).
2. src-tauri/frontend-v2/src/main.cityPanel.test.mjs (EN_SHARED_OK, `|| text === 'Prod.'`, komentarz nad ENGINE_NAMES nazywa „Prod.” „EN abbreviation of Production”): to nieprawda w danych. locales/en/ui-city.ftl:11 ma k01a-fundament-prod = „Prod.”, czyli ta sama wartość co PL (locales/pl/ui-city.ftl:11), a w tym samym pliku EN jest już pełne „Production” (en ftl:7). Wyjątek ukrywa więc polską wartość dla każdej zakładki. Oczekiwana poprawka: albo zmienić wartość EN na „Production” (osobny klucz tekstu w locales/en), albo usunąć wyjątek i dodać „Prod.” do listy do decyzji właściciela z plik:linia. Komentarz w teście poprawić, żeby nie twierdził, że to angielski skrót.
3. Dowód pomiaru K1 leży poza repo i poza runem: /tmp/claude-0/s/978716030049/scratchpad/d5-dump.json (108 KB), nieodtwarzalny z commitów. Operator sam to zanotował (BLOKADY/pozycja 7 w 18-operator-r3.md). Oczekiwana poprawka: zapisać zrzut (lub krótki skrypt generujący go z testu montażu) w katalogu runu dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231/ przed integracją.
4. Pokrycie K2: pomiar i test obejmują tylko fixture CITY_WITH_UNITS (9 zakładek). Stany z budynkami i kolejką produkcji nie są zmierzone, więc K2 („teksty frontendu przeniesione na klucze”) jest potwierdzone tylko dla tej jednej sceny. Oczekiwana poprawka: kolejna runda z fixture budynków i kolejki, albo jawne zapisanie w raporcie, że wynik dotyczy jednego stanu.
