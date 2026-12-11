STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-COALITION-TRUST-THRESHOLD-LOW-Q1
GOAL: Koalicja AI przeciw graczowi-liderowi powstaje przy NISKIM zaufaniu AI do gracza (ponizej 10 ze 100) zamiast przy zerowym (decyzja Q128=B). Prog jako parametr w data/diplomacy-coalition-params.json; rozpad uzywa tego samego progu; testy i teksty wiki spojne.
ZMIANY/COMMIT: baza 886a4736a (origin/main). Zmienione pliki:
  - gra/data/diplomacy-coalition-params.json: nowy klucz progZaufaniaKoalicji = 10
  - gra/src/game/diplomacy-coalition.ts: pole progZaufaniaKoalicji w CoalitionParams; isCoalitionCandidate(c, params) warunek zaufanie < prog (wczesniej <= 0); coalitionMemberBreaks(c, params) i filtry w decideCoalition/planCoalitionTick przekazuja params; komentarze naglowka zaktualizowane
  - gra/src/main.ts: BEZ ZMIAN (tickDiploCoalition przekazuje rel.zaufanie, prog liczy modul)
  - gra/tools/diplomacy-coalition-test.cjs: testy dla zaufania 5/9 (wchodzi), 10/15 (nie wchodzi), mutant progu 0 z parametru, rozpad przy 10, trwanie przy 5
  - gra/src/data/wikiBundle.json: regeneracja (node gra/tools/bundle-wiki-for-game.cjs)
  - docs/PORADNIK-GRACZA/12-dyplomacja.md, docs/encyklopedia/pojecia/wypowiedzenie-wojny.md: "zerowe Zaufanie" -> "niskie Zaufanie (ponizej 10 ze 100)", rozpad przy zaufaniu 10 lub wiecej
  Histereza: NIE dodana. Wybrano prostsze rozwiazanie (ten sam prog dla wejscia i rozpadu). Uczestnik z zaufaniem 10 odpada, z 9 zostaje; ryzyko migotania przy wahaniach wokol 10 jest realne i wymaga decyzji (patrz BLOKADY).
TESTY:
  - node gra/tools/diplomacy-coalition-test.cjs: 33 PASS / 0 FAIL
  - node gra/tools/wiki-rules-text-guard-test.cjs: GREEN, 23 frazy PASS, 3 zakazane nieobecne PASS
  - node gra/tools/wiki-no-dev-keys-guard-test.cjs: GREEN, 3 wzorce bez trafien
  - node gra/tools/ai-ai-coalition-test.cjs: ZIELONE
  - node gra/tools/diplomacy-test.cjs: 149 passed, 0 failed
  - npx tsc --noEmit (node_modules z npm ci --ignore-scripts): jedyny blad to znany src/ui/eventViewport.ts(38,24)
  - git diff --check: czysto
  - NIE URUCHOMIONO pozostalych bramek z listy (logic, tech-tree, research, unit-replace, combat, ai-test, diplo-shared-war-*, alliance-war-call-saveload, shared-war-memory) — NIE ZMIERZONO w tej rundzie.
  - Test "zaufanie 5 powstaje / 10 i 15 nie powstaje" dotyczy warunku kandydata w czystej funkcji; wejscie z gry (rel.zaufanie) nie bylo testowane w grze.
POMIAR (krok 5 dispatchu): NIE ZMIERZONO. Pomiar wymaga zbudowania bundla poza repo, poprawek z galezi autobot-wip/ALLY3MEAS-r3 (instrument-v2.patch, patch-diplo-hook.cjs, harness-coaldbg.patch) oraz pelnych partii Trudny na ziarnach 4242 i 7 przez headless Chromium w wielu wywolaniach. Nie wykonano w tej rundzie. Brak histogramu zaufania AI (min/mediana/maks na ture), brak liczby tur spelnionych warunkow, brak czasu zawiazania i rozpadu. Nie wiadomo, czy naturalne zaufanie AI (3–25) w partii schodzi ponizej 10; zgodnie z dispatchem NIE zmieniano progu.
BLOKADY:
  - Pomiar w pelnych partiach (krok 5) NIE ZMIERZONO — wymaga osobnej rundy lub zgody na czas harnessu.
  - Decyzja o histerezie NIE podjeta jako zmiana zachowania; obecnie ten sam prog. Ryzyko migotania (rozpad/powrot wokol 10) nieprzetestowane w grze.
  - DECISION_REQUIRED (jedno zdanie per wariant): (A) ten sam prog 10 dla wejscia i rozpadu — prosto, ryzyko czestych rozpadow przy wahaniach zaufania; (B) wejscie ponizej 10, rozpad dopiero przy 15 lub wiecej — stabilniej, ale koalicja trwa przy zaufaniu, ktore juz nie kwalifikuje do wejscia.
RUNDY: 1/5
NASTEPNY KROK: pomiar naturalnego zaufania AI w pelnych partiach Trudny (ziarna 4242 i 7, scenariusz lidera bez setTrust=0, histogram zaufania min/mediana/maks na ture, tury spelnienia warunkow, zawiazanie, wypowiedzenia, rozpad, kontrola pasywnego gracza) oraz decyzja A/B o histerezie przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
