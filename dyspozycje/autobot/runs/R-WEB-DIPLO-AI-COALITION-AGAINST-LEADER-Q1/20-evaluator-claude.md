STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-COALITION-AGAINST-LEADER-Q1
GOAL: koalicja AI przeciw graczowi-liderowi (Q116=B + utoczenia 1-3); ocena kandydata 273320bd4 (baza 9643c6ee7), Evaluator niezalezny (bez werdyktu koncowego).
ZMIANY-COMMIT: tylko ten raport. Allowlista (git diff --name-only 9643c6ee7..273320bd4): 10 plikow, wszystkie w allowliscie (diplomacy-coalition.ts/json/test, main.ts, save.ts, wikiBundle.json, poradnik, encyklopedia, wiki-rules-text-guard-test.cjs wymieniony w K4/K5, raport operatora). Brak zmian bitwy/mapy/progow sojuszu zwyklego/ALLYCAP. Brak osłabionych testów (diff testów tylko dodaje: +86 linii coalition-test, +5 fraz strażnika).
TESTY (własne, surowe wyjscie, worktree 273320bd4, npm ci --ignore-scripts):
- tsc --noEmit: jedyny błąd eventViewport.ts(38,24) TS2488 (znany).
- diplomacy-coalition-test 25 PASS/0 FAIL; wiki-rules-text-guard GREEN 23 frazy; diplomacy-test 149/0; ai-test 297/0; diplo-shared-war-cap 24/0; diplo-shared-war-limit-exempt 26/0; diplomacy-war-limit-unit 57/0; alliance-war-call-saveload 7/0; shared-war-memory 674/0; logic 213/213; tech-tree 20/0; research ALL GREEN; combat OK; unit-replace 21/21 + full-cost 40/0. Wszystkie exit 0.
- Własna mutacja modułu (7 mutantów): wykryte 5 (turaWojny-1, turaOstrzezenia=turaWojny, brak wyłączenia pokoju, brak sojuszy, brak warunku Zaufania). Przeżył: mutant ">= turaWojny - 1" (wypowiedzenie o 1 turę za wcześnie = tura 39, naruszenie R1 "nie wcześniej niż 40") — zarzut 1. Mutant "Math.max(2->1)" równoważny przy minUczestnikow=2 (nie zarzut).
BLOKADY: brak.
ZARZUTY:
1. gra/tools/diplomacy-coalition-test.cjs: brak asercji granicy wypowiedzenia na poziomie planu ticka — test sprawdza tylko pole state.turaWojny==40 oraz brak wypowiedzenia "przed", ale mutant `turn >= state.turaWojny - 1` w planCoalitionTick/finishTick (wypowiedz w turze 39) przechodzi 25/25. Dowód: mutacja własna, wynik "25 PASS / 0 FAIL". Skutek: regresja bramki R1 (nie przed turą 40) niewykryta testem zachowania (w silniku częściowo łapie evaluateInterCivWarGate, ale to nie jest test).
2. gra/src/main.ts tickDiploCoalition (+117 linii): cała warstwa silnika (budowa kandydatów: Zaufanie, relacjaDoGracza=liczba umów, siła gracza = min po AI, mapowanie epoki i trudności, wypowiedzenie, sojusze, ostrzeżenie) bez testu zachowania — tylko statyczny strażnik wiringu + tsc; operator sam to przyznaje. Dowód: main.ts nieładowalny w node; brak testu live/integracyjnego. Ryzyko: błąd w mapowaniu (np. zerowe Zaufanie w silniku vs rel.zaufanie) niewykrywalny; zgodnie z dispatchem wymagany pomiar live (K6) = NIE ZMIERZONO.
3. Odstępstwo semantyczne od decyzji właściciela: "zerowe stosunki" zaimplementowane jako brak aktywnych umów z graczem (relacjaDoGracza = dealsWithPlayer.length), a nie wartość Relacji = 0. Uzasadnienie operatora (Respekt dodatni) jest wiarygodne, ale to założenie inżynierskie zmieniające kryterium wejścia; do wiadomości orkiestratora/FC (nie weryfikowano relationScore na żywo).
4. Koalicja po utworzeniu NIE jest ponownie oceniana pod kątem warunków (a) lider i (c) suma >80% — trwa do rozpadu (h) (operator opisał jako założenie). Skutek: koalicja utworzona w t5 (sojusz koalicyjny AI-AI od razu, ostrzeżenie dopiero t37) może atakować gracza, który przestał być liderem. Zgodne z literą (h), ale warto potwierdzić intencję; operator sam wskazał jako pytanie do właściciela.
5. Wojna koalicyjna idzie jako 'naturalna' z pominięciem sufitu ALLYCAP (G.4 orkiestratora — zgodne); pamięć wspólnej wojny ALLY2 (warunek (k)) dla takiej wojny NIE ZMIERZONO, czy zapisuje się po jej końcu — luka dowodowa (operator oznaczył NIE ZMIERZONO).
6. Hot-seat: tick używa ME() i jednego globalnego stanu koalicji; przy kilku ludzkich graczach (zmiana fotela) ocena/rozpad może zależeć od bieżącego fotela. NIE ZMIERZONO, nie sprawdzano w kodzie hot-seat.
Zarzuty 1-2 istotne dla testów; 3-6 to uwagi (założenia/luki pomiarowe), brak zarzutu o błąd logiki gry wykazany testem.
RUNDY: Evaluator r3 (operator r3/5)
NASTĘPNY KROK: Obrona -> Final Control; pomiar live K6 jako osobny temat.
DEPLOY-PUSH: NIE WYKONANO
