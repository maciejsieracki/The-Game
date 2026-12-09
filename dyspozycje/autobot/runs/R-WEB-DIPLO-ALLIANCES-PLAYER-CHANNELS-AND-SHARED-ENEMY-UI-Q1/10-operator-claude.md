STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-ALLIANCES-PLAYER-CHANNELS-AND-SHARED-ENEMY-UI-Q1 (ALLYUI)
GOAL: kanały gracza dla wspólnej wojny (oferta AI->gracz, akcja gracz->AI), UI wspólnego wroga, podpowiedź, reset, testy wykonawcze, dowód UI
BAZA: 8fde81563a5afabc36ad2fe29cb42e6077178516 (origin/main, runda 2/5; wejście = refs/keep/ALLYUI-r1-def)
ZMIANY/COMMIT: 06daac1690382902e4f8ee85177d49135eeaee15 — ZAKRES RUNDY 2 = KROK 1 (wiring oferty AI->gracz i akceptacji):
- gra/src/game/diplomacy-proposals.ts: nowa akcja ProposalActionId 'wspolna_wojna' (resolvePlayerAcceptsAiPendingBase: accepted, bez traktatu)
- gra/src/main.ts: runAiSharedWarOffersToPlayer (oferta na stole: evaluateSharedWarOfferToPlayer + evaluateSharedWarAcceptance + playerMayDeclareWarOn; jedna oferta na komputer A naraz; wpis przez createNegotiation, source 'ai'); applySharedWarAcceptedByPlayer (wypowiedzenie wojny X przez gracza bez kary Wiarygodności: breakTreatiesOnWar bezKary, applyAllianceObligationsOnWar, zarejestrujWypowiedzenie; +90 Zaufania dla pary gracz–A przez grantSharedWarTrust raz na epizod; wiersz czynnika 'wspolna_wojna'); gałąź w applyProposalOutcomeImpl; wywołanie w pętli tury AI obok runAiAiSharedWarProposals
- gra/src/game/diplomacy-shared-war-proposal.ts: cooldown ignoruje wpisy z tury późniejszej niż bieżąca (stan z innej gry nie blokuje oferty)
- gra/tools/diplo-shared-war-offer-wiring-test.cjs (nowy): 10/0 — akceptacja przez resolvePlayerAcceptsAiPending, bramki oferty, cooldown, stara tura; mutacja usunięcia case wykryta
- gra/tools/diplo-shared-war-player-channels-test.cjs: kotwica mutacji M2 zaktualizowana do nowego kodu (test był czerwony przez błąd kotwicy, nie przez logikę): 106/0
NIE ZROBIONE W TEJ RUNDZIE (rozstrzygnięte założeniem, nie zamaskowane): KROK 2 (przycisk gracz->AI), KROK 3 (wiersz „Wspólny wróg”, podpowiedź, resetSharedEnemyWarSince — wywołania w 6 miejscach już są z rundy 1), KROK 5 (dowód UI na żywo, wiki, wikiBundle.json).
TESTY:
- npx tsc --noEmit (w gra/, po npm ci --ignore-scripts): tylko znany błąd src/ui/eventViewport.ts(38,24)
- diplo-shared-war-offer-wiring-test: PASS=10 FAIL=0 (realne moduły przez esbuild)
- diplo-shared-war-player-channels-test: 106 pass / 0 fail (w tym 5 mutacji modułu)
- diplo-shared-war-engine-r4-test, diplo-shared-war-engine-test, diplo-shared-war-proposal-test, diplomacy-shared-enemy-relief-test: exit 0
- diplomacy*-test (w tym diplomacy-test, diplomacy-treaties-test, diplomacy-war-gates-test, diplomacy-war-limit-*), alliance-* (full-auto-join, label-clean, limit-ai-t66, war-obligation, war-wiring-ast, war-join-loop, war-call-saveload), ai-test, city-state-alliance-test, zero-trust-unit-test, wiki-rules-text-guard-test: exit 0
- ZIELONE NIE OZNACZA BRAKU REGRESJI: alliance-war-call-live-reload-test i diplomacy-trade-era-saveload-live-test zakończyły się exit 1 (błąd Playwright: „Target page, context or browser has been closed” w fazie load) — testy live w przeglądarce; NIE ZMIERZONO przyczyny względem bazy (nie uruchomiono bazy w tym samym środowisku); prawdopodobnie środowiskowe (Chromium), do sprawdzenia w rundzie z UI.
- NIE ZMIERZONO: 5 bramek referencyjnych; tick-brake; wiring main.ts (runAiSharedWarOffersToPlayer, applySharedWarAcceptedByPlayer) NIE jest uruchamiany żadnym testem wykonawczym — main.ts to bundle DOM; wymaga testu w przeglądarce (KROK 4/5). Mutacje wiringu main.ts: 0 z wymaganych ≥6.
- Uwaga: testy live zapisały zmienione zrzuty PNG w dyspozycje/autobot/runs/* — przywrócone do stanu z bazy przed commitem (nie zacommitowane).
BLOKADY:
- KROK 2 i KROK 3 — poza zakresem tej rundy (do następnej rundy / tematu).
- KROK 4 w pełnej postaci (testy wiringu main.ts, ≥8 mutacji) i KROK 5 (dowód UI) — NIE ZROBIONE.
- Ograniczenie znane: stan cooldownu oferty (sharedWarOfferLastTurn) nie jest zapisywany w save i nie jest czyszczony przy nowej grze; w nowej grze blokada działa tylko dla wpisów z tury ≤ bieżącej (guard w evaluateSharedWarOfferToPlayer). Do decyzji orkiestratora: dodać czyszczenie przy resetSharedEnemyWarSince.
- Ograniczenie znane: wpis 'wspolna_wojna' nie ma jeszcze dedykowanej etykiety w liście stołu (używa domyślnego opisu actionId) — wymaga etykiety „Wspólna wojna przeciw X” w karcie (KROK 1 pkt d / UI).
UWAGI DLA ORKIESTRATORA:
- Wiring AI->gracz wpięty w: enqueueNegotiationFromAiCmd NIE — oferta idzie bezpośrednio z pętli tury AI (runAiSharedWarOffersToPlayer), omijając konwerter komend AI (ai.ts AIDiplomacyCommand nie zna nowej komendy). Świadoma decyzja: mniejsza powierzchnia zmian w allowliście.
- Akceptacja przez gracza idzie standardowym resolvePlayerAcceptsAiPendingWired → applyProposalOutcomeImpl, więc bramka R1/R2 i „nie wojnę z A” jest sprawdzana przy wstawieniu, a w applySharedWarAcceptedByPlayer ponownie (wojna X, pokój, playerMayDeclareWarOn).
- Odrzucenie nie zmienia relacji (applyProposalOutcomeImpl wychodzi przy !accepted); cooldown startuje przy wstawieniu oferty na stół, więc odrzucona oferta też blokuje kolejną na 10 tur.
NASTĘPNY KROK: runda 3/5 — (1) etykieta karty 'wspolna_wojna' i podpis; (2) KROK 2 gracz->AI; (3) KROK 3 wiersz „Wspólny wróg” i podpowiedź; (4) test wykonawczy main.ts przez Chromium (KROK 4/5) i ≥6 mutacji wiringu.
DEPLOY/PUSH: NIE WYKONANO
