STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-COALITION-TRUST-THRESHOLD-LOW-Q1
GOAL: Koalicja AI przeciw graczowi-liderowi powstaje przy niskim zaufaniu AI do gracza (poniżej 10 ze 100) zamiast zerowego (Q128=B). Obrona: odpowiedź na zarzuty 1–4 Evaluatora (kandydat 029cb9320, raport 2050e97d4).
ZMIANY/COMMIT: baza kandydat 029cb9320 (origin/main 886a4736a + K1). Zmienione pliki w tej rundzie:
  - gra/tools/diplomacy-coalition-test.cjs (zarzuty 2 i 4)
  - gra/tools/wiki-rules-text-guard-test.cjs (zarzut 3)
  - dyspozycje/autobot/runs/R-WEB-DIPLO-AI-COALITION-TRUST-THRESHOLD-LOW-Q1/30-obrona-claude.md (ten raport)
  Kod gry (gra/src/**) BEZ ZMIAN w tej rundzie. Dane (gra/data, wikiBundle) BEZ ZMIAN.

ODPOWIEDZI NA ZARZUTY:

Zarzut 1 (brak pomiaru z kroku 5): PRZYJMUJĘ CZĘŚCIOWO.
  - Nowy przebieg live na kandydacie NIE został wykonany w tej rundzie. Powód: w worktree brak gra/node_modules, a runner (run-coal.cjs) wskazuje Playwright w nieistniejącej ścieżce (/home/user/vb-meas-src2/gra). Bundle i harness wymagają osobnej, czasochłonnej konfiguracji. NIE ZMIERZONO: partia po zawiązaniu koalicji (ostrzeżenie, wojna t40, rozpad) na kodzie z progiem 10; pasywny gracz na progu 10; ziarno 7.
  - Zmierzono z ISTNIEJĄCEGO przebiegu (dane z dyspozycje/autobot/runs/R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1/pomiar/dane/lider-s4242-natural-trust/coaldbg.jsonl, origin/autobot-wip/ALLY3MEAS-r3, 69 tur, Trudny, 8 cywilizacji, ziarno 4242, scenariusz lidera przez doklejone klony od t28, BEZ haka setTrust=0, stary kod bez koalicji przy zaufaniu>0). Zaufanie AI nie zależy od progu koalicji dopóki koalicja się nie zawiąże, więc trajektoria do pierwszej tury, w której nowy kod by ją utworzył (t28), jest ważna dla nowego progu.
    * Zaufanie AI do gracza (7 AI, stałe lub słabo rosnące): najniższe wartości 0–3 (AI id19 = 3 przez cały przebieg; id13 = 9; id4 = 9,5), mediana z wartości na turę ok. 15, najwyższe do 25,4 (id10, rosnące ok. +0,2/turę od ok. t40). AI id10 spadła do 0 dopiero w t41 i była już w wojnie z graczem (nie kandydat).
    * Tury spełnienia warunku (b) przy progu 10 w turach lidera (41 z 69 tur; powód "lider" = gracz nie jest wyraźnym liderem, pozostałe 28 tur): w 41/41 turach lidera co najmniej 2 AI mają zaufanie poniżej 10 i zerowe stosunki, bez pokoju/sojuszu/wojny. Czyli próg 10 jest osiągalny naturalnie (wniosek: wątpliwość orkiestratora o "brak uczestników" przy zaufaniu 3–25 NIE potwierdza się w tym przebiegu).
    * Zastrzeżenie: w tym samym przebiegu dwie AI stoją na 9 i 9,5 przez cały czas, czyli 0,5–1 pkt pod progiem. Każdy wzrost o 0,5 przy progu 10 rozpadnie koalicję (patrz zarzut 2).
    * Czas zawiązania przy progu 10 (hipotetyczny): pierwsza tura lidera = t28; limit epoki Brąz = 3; suma sił 3 × 170 > 80% × 92,5 gdy gracz wyraźnie najsilniejszy — to wynik sprawdzenia warunków na zapisanych danych, NIE symulacji gry.
    * Rozpad i liczba wojen przy progu 10: NIE ZMIERZONO (wymaga przebiegu po zawiązaniu; dane z przebiegu są już nieważne po t28, bo tam koalicja się nie zawiązała).
    * Kontrola pasywnego gracza (ziarno 4242, 100 tur, stary przebieg r2): 99/99 tur powód "lider" (gracz ~100–120 pkt siły, AI 1000+). Bramka lidera działa niezależnie od progu zaufania, więc koalicja nie powstaje również przy progu 10. Ziarno 7 pasywnego: NIE ZMIERZONO w tej rundzie.
  - Orkiestrator powinien zdecydować, czy zlecić pełny przebieg live (ziarna 4242 i 7, 70 tur, kandydat z progiem 10) jako osobny temat z konfiguracją środowiska.

Zarzut 2 (histereza / migotanie tylko w jednym ticku): PRZYJMUJĘ, histerezy NIE wprowadzam.
  - Decyzja pozostaje ta sama co w operatorze: prosty próg 10 dla wejścia i rozpadu (dispatch: "wybierz prostsze i przetestuj brak migotania"). Histereza zmieniłaby zachowanie gry (rozpad przy ≥15 zamiast ≥10) — to decyzja właściciela (DECISION_REQUIRED w 10-operator, wariant A/B).
  - Dodany test sekwencji wahań: diplomacy-coalition-test.cjs, check "tick: sekwencja wahań zaufania wokół progu 10 (5 -> 9 -> 10 -> 9)". Wynik (zmierzone, nie założone): t10 utworzona przy 5; t11 trwa przy 9; t12 rozpad przy 10 (stan null); t13 ponownie utworzona przy 9 z NOWYM licznikiem (turaUtworzenia=13) i ostrzeżeniem wydanym od nowa (ostrzezono=false).
  - WNIOSEK: migotanie JEST realne przy progu bez histerezy — koalicja rozpada się i wraca po każdym przejściu zaufania przez 10, z resetem ostrzeżenia i licznika wojny. Test go udokumentowuje, nie usuwa. Wymaga decyzji właściciela (histereza A/B lub akceptacja migotania).

Zarzut 3 (strażnik nie ma nowej frazy; powrót do zerowego Zaufania nie zostałby wykryty): PRZYJMUJĘ, poprawione.
  - wiki-rules-text-guard-test.cjs: dodane WYMAGANE: "cywilizacje z **niskim Zaufaniem** do ciebie (poniżej 10 ze 100)" (encyklopedia) i "ma do ciebie niskie zaufanie (poniżej 10 ze 100)" (poradnik).
  - dodane ZABRONIONE: "cywilizacje z **zerowym Zaufaniem** do ciebie, bez żadnych umów" (stary tekst encyklopedii) i "a kilka cywilizacji komputera nie ma do ciebie zaufania" (stary tekst poradnika).
  - Wynik: GREEN 25 fraz PASS, 5 zakazanych nieobecnych PASS, 0 FAIL (poprzednio 23 frazy / 3 zakazane).

Zarzut 4 (brak testu wiringu main.ts): PRZYJMUJĘ, dodany test statyczny; test w grze NIE zrobiony.
  - diplomacy-coalition-test.cjs, check "wiring: tickDiploCoalition podaje Zaufanie gry (rel.zaufanie) bez zaszytego progu ani zerowego Zaufania": sprawdza w ciele tickDiploCoalition obecność "zaufanieDoGracza: rel.zaufanie ?? 0,", brak "zaufanieDoGracza: 0", brak literału progu (progZaufania / zaufanie < 0|10) oraz wywołanie planCoalitionTick({. Test jest statyczny (regex na źródle), nie uruchamia gry.
  - Scenariusz "zaufanie 5 powstaje" w grze (wejście z rel.zaufanie przez tickDiploCoalition) NIE został wykonany; pokrywa go wyłącznie test czystej funkcji i test statyczny wiringu.

TESTY (zmierzone w tej rundzie na kodzie 029cb9320 + zmiany testów):
  - node gra/tools/diplomacy-coalition-test.cjs: 35 PASS / 0 FAIL (było 33; +1 sekwencja wahań, +1 wiring)
  - node gra/tools/wiki-rules-text-guard-test.cjs: GREEN, 25 fraz PASS, 5 zakazanych nieobecnych PASS, 0 FAIL
  - git diff --check: czysto
  - NIE uruchomiono ponownie: tsc, logic, tech-tree, research, ai-test, diplomacy-test, pozostałe bramki (zmiany dotyczą wyłącznie plików testowych i tekstów testu; kod gry nie zmieniony w tej rundzie)

BLOKADY:
  - Pomiar live po zawiązaniu koalicji przy progu 10: NIE ZMIERZONO (patrz zarzut 1; wymaga konfiguracji środowiska i osobnego tematu).
  - Migotanie przy progu 10 bez histerezy: realne (udokumentowane testem). Decyzja właściciela: DECISION_REQUIRED
    (A) próg 10 bez histerezy — prosto, ale koalicja rozpada się i wraca przy wahaniach zaufania wokół 10 (w zmierzonym przebiegu dwie AI stoją na 9 i 9,5);
    (B) wejście poniżej 10, rozpad dopiero przy 15 lub więcej — stabilniej, ale koalicja trwa przy zaufaniu, które już nie kwalifikuje do wejścia.
  - Pasywny gracz ziarno 7 przy progu 10: NIE ZMIERZONO.

RUNDY: 2/5
NASTĘPNY KROK: Evaluator — weryfikacja nowych testów (sekwencja wahań, wiring, strażnik) na czubku tej rundy. Orkiestrator — decyzja A/B o histerezie (DECISION_REQUIRED) i decyzja, czy zlecić pełny przebieg live na progu 10 (ziarna 4242 i 7, 70 tur, Trudny) jako osobny temat.
DEPLOY/PUSH: NIE WYKONANO
