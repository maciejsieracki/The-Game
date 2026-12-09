STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-STOCKPILE-DEFAULT-ON-NEW-GAMES-Q1 (decyzja Q110=A) — obrona runda 1 (Operator, HAIKU)
GOAL: nowa gra startuje z włączonym „Korzystaj z zapasów” (AI bez zmian); wczytanie zapisu nie zmienia zapisanej wartości.
BAZA: 3e81324e83d727dd4bacedaf045f3d95b5def0e5 (origin/main)
KANDYDAT (kod, bez zmian w tej rundzie): 145a9ed9c91aca3b8cd098898623fe6a80265439
ZAPYTANIE O WERSJĘ: obrona zmienia wyłącznie gra/tools/stockpile-default-on-test.cjs; gra/src/main.ts nietknięty.

ODPOWIEDZI NA ZARZUTY EVALUATORA (ec7c669d1483b785d7d7ded062070ff2772072a5)

Zarzut 1 — test tylko źródłowy (regex po main.ts). PRZYJĘTE, naprawione.
  Test przepisany: WYCINA z bieżącego main.ts ciało initOwnerDefaultCityFields oraz blok wczytania
  (od `autoRationsStockpileOwners.clear();` do `ulepszeniaEmpireByOwner.clear();`) i WYKONUJE je w vm
  (node:vm) z atrapami zależności (Map/Set, freshOwner* -> {}). Asercje wykonawcze:
  (A1) nowa gra: człowiek 0 w zbiorze; (A2) AI 1, 2 nie w zbiorze; (A3) dwóch ludzi [0,3] — oba w zbiorze;
  (A4) wczytanie meta.autoRationsStockpileOwners=[] -> false zostaje false; (A5) =[0] -> true zostaje true;
  (A6) stary zapis bez pola -> wyłączone jak dotąd (zbiór startuje z 0, wczytanie go czyści).
  Wynik na kandydacie (surowy): PASS (A1)…(A6), 11 pass / 0 fail.
  Wynik na bazie (main.ts z 3e81324e8, uruchomiony z kopii w scratchpadzie): FAIL (A1), FAIL (A3) — test wykrywa brak zmiany.

Zarzut 2 — asercja (5) „mutacja” to tautologia. PRZYJĘTE, naprawione.
  Tautologia usunięta. Zastąpiona mutacją wykonawczą: z ciała inicjalizacji usuwana jest pętla
  `for (const ownerId of humanOwnerIds) { autoRationsStockpileOwners.add(ownerId); }` (B0: wzorzec
  występuje dokładnie raz), ciało po mutacji jest WYKONYWANE i (B1) asercja „człowiek 0 w zbiorze”
  musi się nie udać — tzn. mutacja czerwieni test. Wynik kandydat: B0 PASS, B1 PASS (mutacja wykryta).

Zarzut 3 — pomiar skutku (ziarno 42, 40 tur, Egipt) i test live nie wykonane; efekt „od pierwszej tury”
  zależy od city.autoWyzywienie per miasto (main.ts:23628, 23660). PRZYJĘTE w części dotyczącej
  zbadania warunku; pomiar i test live pozostają NIE ZMIERZONO (patrz niżej).
  Zbadanie warunku (dowód z kodu, kandydat 145a9ed9c):
  - Warunek allowStockpile w bilansie miasta: `autoRationsStockpileOwners.has(ownerId) && pc.autoWyzywienie === true`
    (main.ts:23628 i 23660; także main.ts:23498, 23694, 24122, 44718 — wszystkie wymagają OBU).
  - Domyślna wartość city.autoWyzywienie dla NOWO ZAŁOŻONEGO miasta: `autoWyzywienie: true` w
    gra/src/game/cities.ts:1497 (wnętrze foundCityAt, cities.ts:1464). Miasto gracza założone w nowej
    grze dostaje więc autoWyzywienie=true od chwili założenia.
  - Jedyne miejsca ustawiające false: przełącznik per miasto (cityPanel, onCityAutoWyzywienieChange,
    main.ts:9724) — gracz musi wyłączyć ręcznie. broadcastAutoWyzywienieToOwnerCities
    (empire-city-defaults.ts:513–522) ustawia tylko true (nie rusza miast z poziomRacjiOverride).
  - WNIOSEK: skutek „od założenia pierwszego miasta” jest spełniony bez dodatkowych zmian. Sformułowanie
    GOAL „od pierwszej tury” należy czytać jako „od założenia miasta gracza” (miasta zakładane przez gracza
    po starcie nowej gry); to doprecyzowanie, nie zmiana kodu.
  - Nie zbadano wariantu, w którym gracz sam wyłączył Auto Wyżywienie w mieście — to zachowanie jak dotąd.

Zarzut 4 — building-resource-visibility-test NIE URUCHOMIONO. PRZYJĘTE jako zamknięte, potwierdzone.
  Uruchomione w tej rundzie po `npm ci --ignore-scripts` w gra/: `15 passed, 0 failed`
  (zgodnie z wynikiem Evaluatora).

TESTY (surowe wyniki, node, w gra/, worktree na 145a9ed9c):
- tools/stockpile-default-on-test.cjs (po poprawce): OK — pass 11, fail 0 (kandydat); baza: FAILED — pass 8, fail 3.
- tools/building-resource-visibility-test.cjs: 15 passed, 0 failed
- tools/newgame-defaults-test.cjs: 62 pass · 0 fail
- tools/wiki-rules-text-guard-test.cjs: GREEN: 18 fraz PASS, 3 zakazanych nieobecnych PASS, 0 FAIL
- tools/autowyzywienie-stan-przycisku-test.cjs: NIE DOKOŃCZONO — exit 1; PASS na asercjach źródłowych UI (A…), potem
  esbuild: "Build failed with 7 errors: No loader is configured for .webp" w src/ui/sailingTechEvent.ts, seaPeoplesJournal.ts,
  techDiscoveryNotice.ts (x2), woodTechCardRoute.ts (+2). Te pliki NIE są zmieniane przez ten temat (diff = main.ts + test nowy).
  Błąd konfiguracji bundlera testu, nie asercja stanu przycisku; NIE zbadano na bazie (przedistniejące przypuszczenie, nie dowód).
- Pozostałe bramki z poprzedniego raportu (tsc, logic-test, tech-tree, research, unit-replace, combat,
  resource-ledger*) NIE powtórzono w tej rundzie — zmiana obrony dotyczy wyłącznie pliku testu, src bez zmian.
- Uwaga: uruchomienie newgame-defaults-test modyfikuje dwa zrzuty PNG w R-WEB-NEWGAME-DEFAULTS-Q1/evidence;
  zmiany przywrócono (git checkout), nie są częścią commita.

ZASADA TESTOWANIA (maksimum): przełącznik jest dwustanowy. „Maksimum” = stan WŁĄCZONY, co sprawdza A1/A3;
stan WYŁĄCZONY (zapis false) sprawdza A4. Oba poziomy są w teście.

ZMIANY/COMMIT: gra/tools/stockpile-default-on-test.cjs (przepisany: wykonanie + mutacja wykonawcza);
  dyspozycje/autobot/runs/R-WEB-STOCKPILE-DEFAULT-ON-NEW-GAMES-Q1/30-obrona-claude.md (ten raport).
  Kod gry (gra/src) — bez zmian.

NIE ZMIERZONO:
- Pomiar 1 ziarno (42) × 40 tur, Egipt, normal (wzrost/zapas żywności przed/po): NIE wykonano w tej rundzie
  (nie blokuje wg dispatchu; wymaga osobnego przebiegu harnessu).
- Test live w przeglądarce (nowa gra, checkbox startowo zaznaczony; round-trip zapisu w UI): NIE wykonano.
  Test wykonawczy (A1–A6) wykonuje rzeczywisty kod z main.ts, ale nie UI ani przeglądarkę.

BLOKADY: brak. Zmiana wejdzie do stanu gry dopiero po integracji; przed deployem wymagany przebieg live
  (zgodnie z dispatchem) — orkiestrator decyduje o zakresie.

PYTANIA ABC: w tej rundzie nie zadawano pytań właścicielowi (subagent nie ma narzędzia pytań; zgodnie z zasadą
  subagentów sprawy decyzyjne są wyłącznie zgłaszane). Polecenie relayowane „Pytania ABC zadaj mi ponownie”
  jest adresowane do orkiestratora w głównym czacie — NIE wykonano go tutaj.

RUNDY: 2/5 (runda 1: Evaluator FAIL-zarzuty; ta obrona = runda obrony)
NASTĘPNY KROK: Evaluator — ponowna weryfikacja testu (A1–A6, B0–B1, C1) na czubku tej obrony; następnie FC.
UWAGI-DLA-ORKIESTRATORA: pomiar 40 tur i test live pozostają NIE ZMIERZONO — jeśli orkiestrator wymaga ich przed
  FC, to osobny temat pomiarowy. Dla R-WEB-NEWGAME-DEFAULTS-Q1 testy zapisują zrzuty PNG w evidence (przy
  uruchamianiu należy je przywracać lub nie commitować).
DEPLOY/PUSH: NIE WYKONANO
