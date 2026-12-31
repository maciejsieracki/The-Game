STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231
GOAL: W grze EN zamontowany panel miasta nie pokazuje polskich tekstów; pomiar PRZED i PO, przeniesienie tekstów frontendu na klucze, test PL/EN, mutacja, bramki zielone.

ZMIANY/COMMIT: jeden plik kodu: src-tauri/frontend-v2/src/main.cityPanel.test.mjs (nowy test „the EN panel repeats no Polish text of the frontend, in every tab”, stałe ENGINE_NAME i EN_SHARED_OK). Bez zmian w src/ (paneli), locales/ i tools/. Żadnych nowych kluczy: w tej rundzie nie znaleziono polskiego tekstu frontendu, który wymagałby klucza (patrz K2). Raport: dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231/14-operator-r2.md. Commit: patrz sekcja DEPLOY/PUSH (commit w worktree tematu, bez push). Worktree nie usunięte. Cargo nie uruchamiano (brak zmian w Rust), CARGO_TARGET_DIR nie powstał.

TESTY:
K1 (pomiar PRZED, bez zmian w kodzie panelu):
- Spis zamontowanych paneli (plik:linia, z rundy 1, potwierdzone): panel miasta gracza ZAMONTOWANY (src/main.ts:34, :365; controller/cityPanelHost.ts, cityPanelMount.ts; sekcje: controller/cityPanelSections.ts); lista miast ZAMONTOWANA (src/main.ts:168, :318; controller/cityListMount.ts); lista dyplomacji ZAMONTOWANA (src/main.ts:167; controller/diploListMount.ts); panele imperium, dyplomacji (pełny) i nauki NIEZAMONTOWANE (src/main.ts:161 „Other panels stay unmounted.”).
- Pomiar tekstu zamontowanego panelu miasta (prawdziwy main.ts, fixture CITY_WITH_UNITS z src/gpu3d/testdata/city-panel.json, 9 zakładek, z otwartą kartą garnizonu; zrzut z testu montażu, opcja „zrzuć tekst DOM” z dispatchu DOPISEK). Zrzut tymczasowy, niecommitowany: /tmp/claude-0/s/978716030049/scratchpad/d5-dump.json.
  - EN: 155 unikalnych tekstów (w tym title/aria-label); PL: 157 unikalnych.
  - Teksty identyczne w EN i PL (PRZED): 12 unikalnych: „‹”, „›”, „×”, „2”, „4”, „Rzym”, „Zwiadowca”, „Wojownik”, „title: Zwiadowca · 10/10 HP”, „title: Wojownik · 22/22 HP”, „stolarnia”, „Prod.”.
  - Z tego: znaki i liczby (neutralne): 6; nazwy z silnika (dane, nie frontend): „Rzym”, „Zwiadowca”, „Wojownik”, „stolarnia” i ich title: 6; frontend: „Prod.” (1, klucz k01a-fundament-prod = „Prod.” w locales/en/ui-city.ftl:11, skrót angielski, ten sam zapis).
  - Polskie znaki diakrytyczne w EN: 0 tekstów.
  - Wszystkie pozostałe teksty EN są angielskie (sprawdzone ręcznie na pełnej liście).
- Pomiar znacznikiem (tools/dom-harness/i18n-dto-marker-entry.ts): nie wykonano dla panelu miasta. Nowa scena nie była potrzebna do pomiaru: zrzut z prawdziwego testu montażu daje to samo pytanie (czy EN ma polski tekst) z mniejszym kosztem. Pozostaje jako otwarta opcja, jeśli właściciel chce pomiaru dla innych stanów gry.
- harness:i18n PRZED (runda 1) i PO (ta runda): PASS, exit 0 (bez zmian w src/, więc wynik ten sam).

K2 (teksty frontendu na klucze, PL dosłownie z weba):
- Polskie teksty frontendu widoczne w EN panelu miasta (dla fixture z dump): 0 do przeniesienia. Jedyny wspólny tekst frontendu, „Prod.”, zostaje: to angielski skrót „Production” i ma klucz k01a-fundament-prod. Decyzja: nie zmieniam (właściciel może zmienić na „Production” osobną decyzją).
- Teksty z silnika, spisane do decyzji właściciela (NIE przenoszone na klucze frontendu; EN dla nich wymaga zmiany danych silnika lub tłumaczenia po stronie silnika):
  - „stolarnia” — rust-port/engine/data/buildings.json:3 (pole id; nazwa budynku z katalogu silnika, pokazana w zakładce budowy).
  - „Wojownik” — rust-port/engine/data/units.json:3 (Jednostka), także title „Wojownik · 22/22 HP” (nazwa z katalogu, z panelu garnizonu).
  - „Zwiadowca” — rust-port/engine/data/units.json:299 (Jednostka), także title „Zwiadowca · 10/10 HP”.
  - „Rzym” — nazwa miasta z puli nazw: rust-port/engine/data/city-names-pools.json:120 (ta sama nazwa występuje też w rust-port/engine/data/civs.json:181; źródło nazwy startowej do potwierdzenia przez właściciela); w EN gracz zobaczy polską nazwę miasta.
- Dodatkowo, poza zakresem tego zrzutu (nie zmierzone w tej rundzie): stany gry z innymi budynkami i kolejką produkcji poza fixture CITY_WITH_UNITS.

K3 (test PL/EN; mutacja; bramki):
- Nowy test: w każdej z 9 zakładek panelu tekst PL zbierany, potem przełączenie na EN, ponowny odczyt; każdy tekst EN identyczny z tekstem PL w tej samej zakładce musi być nazwą z silnika (ENGINE_NAME), znakiem/liczbą (EN_SHARED_OK) albo „Prod.”. Inne = czerwień.
- Wynik testu na obecnym kodzie: ok (1/1 w samodzielnym uruchomieniu).
- MUTACJA (czerwień potwierdzona): w src/controller/cityPanelSections.ts:234 tekst przycisku „ℹ details” zastąpiony literałem „ℹ Szczegóły”. Wynik: not ok, „the EN panel repeats no Polish text...” (fail 1). Plik przywrócony z kopii; git status pokazuje tylko src/main.cityPanel.test.mjs.
- Bramki (wszystkie zielone, dokładne wyniki):
  - npm run typecheck: exit 0, bez błędów.
  - npm run check: exit 0 (verify-pin-copies, verify-repin-ui2/ui3 copies, verify-repin-r4-exclusions 33 plików / 0 niezgodnych, verify-port-completeness src=299, bez_wpisu=0).
  - npm run test:i18n: exit 0.
  - npm run harness:i18n: exit 0, WYNIK: PASS.
  - npm run harness:newgame: exit 0 (oczekiwane=140, known_bug=6, nieoczekiwane=0, nieaktualne=0).
  - node --test src/main.cityPanel.test.mjs: 27/27 pass (w tym nowy test).
  - node --test tools/*.test.mjs tools/dom-harness/*.test.mjs: tests 280, pass 275, fail 0 (reszta pominięta, bez fail).
  - KOD-EN: node --test tools/i18n/check-new-code-en.test.mjs: pass 122, fail 0.
  - git diff --check: exit 0.
- Nie uruchamiano natywnej aplikacji Tauri ani npm run build/dev. Nie dotykano gra/.

BLOKADY:
1. Cel tematu „EN nie pokazuje polskich tekstów” nie jest w pełni spełniony z przyczyn po stronie silnika (nie frontendu): „Rzym”, „stolarnia”, „Wojownik”, „Zwiadowca” (i ich title) zostają po polsku w EN. Wymaga decyzji właściciela: tłumaczenie nazw w danych silnika (units.json, buildings.json, city-names-pools.json) albo akceptacja. Operator nie zmienia danych silnika w tym temacie (poza allowlistą frontend-v2).
2. Zakres pomiaru: jeden fixture (CITY_WITH_UNITS), 9 zakładek. Stany z innymi budynkami i kolejkami produkcji nie są zmierzone. Rekomendacja: runda 3 — dodać fixture z kolejką i budynkami (ta sama technika zrzutu).
3. Pomiar znacznikiem (scena w i18n-dto-marker-entry.ts) nie wykonany; zamiast niego zrzut z prawdziwego testu montażu.
4. Pytanie do właściciela: „Prod.” w EN zostawione jako skrót; czy zmienić na „Production”?

RUNDY: 2/10 (PASS-WITH-NOTES; bez decyzji technicznej blokady; blokada 1 wymaga decyzji właściciela, nie kolejnej rundy).

NASTĘPNY KROK: orkiestrator przyjmuje raport do Evaluatora i Final Control (ten sam ID). Decyzja właściciela: punkt BLOKADY 1 (dane silnika: nazwy miasta, budynku i jednostek) i punkt 4 („Prod.”). Opcjonalnie runda 3: fixture z budynkami i kolejką produkcji (BLOKADA 2).

DEPLOY/PUSH: NIE WYKONANO
