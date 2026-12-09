STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-ALLIANCES-PLAYER-CHANNELS-AND-SHARED-ENEMY-UI-Q1 (ALLYUI)
GOAL: kanały gracza dla wspólnej wojny (oferta AI->gracz, akcja gracz->AI), UI wspólnego wroga, podpowiedź, reset, testy wykonawcze, dowód UI
BAZA: 2c4d5c2cbe65d4cfd5d9b6edc3a461573b68d3f2 (origin/main)
ZMIANY/COMMIT: b77347d5fa235a9a87940924c2f7fb7889206020 — gra/data/diplomacy.json (params.wspolnaWojnaGraczCooldownTur=10), gra/src/game/diplomacy-shared-war-proposal.ts (evaluateSharedWarOfferToPlayer, SHARED_WAR_PARAMS.graczCooldownTur), gra/tools/diplo-shared-war-player-channels-test.cjs (nowy). Wznowienie z patcha WIP poprzedniej przerwanej rundy (ALLYUI.patch + untracked test), zastosowane na bazie 2c4d5c2cb.
TESTY:
- node gra/tools/diplo-shared-war-player-channels-test.cjs: 105 pass / 0 fail (realny moduł, esbuild; 5 mutacji wykrytych)
- npx tsc --noEmit: tylko znany błąd src/ui/eventViewport.ts(38,24)
- diplo-shared-war-engine-r4-test 43/0; diplo-shared-war-engine-test 36/0; diplo-shared-war-proposal-test WSZYSTKO ZIELONE; diplomacy-shared-enemy-relief-test ALL GREEN; alliance-full-auto-join-test 16/0; alliance-war-join-loop-test 32/0; alliance-war-wiring-ast-test 23/0; city-state-alliance-test 74/0; wiki-rules-text-guard-test GREEN 18/0
- NIE ZMIERZONO: 5 bramek referencyjnych oraz pozostałe diplomacy*/ai-test/zero-trust/tick-brake (nie uruchomiono w tej rundzie)
BLOKADY:
- KROK 1 (oferta AI->gracz jako karta w stole negocjacji: nowa ProposalActionId 'wspolna_wojna', konwerter, evaluateProposal, applyProposalOutcome z deklaracją wojny bez kary Wiarygodności, +90 Zaufania, UI) — NIE ZROBIONE. W tej rundzie zrobiono tylko warstwę czystej logiki.
- KROK 2 (przycisk gracz->AI w oknie dyplomacji, odmowa z powodem) — NIE ZROBIONE.
- KROK 3 (wiersz „Wspólny wróg”, podpowiedź, resetSharedEnemyWarSince przy nowej grze) — NIE ZROBIONE.
- KROK 4 — tylko testy modułu; brak testów wykonawczych oferty/akcji (wymagają wiringu) i brak ≥8 mutacji wiringu.
- KROK 5 (dowód UI na żywo, wiki/encyklopedia, regeneracja wikiBundle.json) — NIE ZROBIONE.
UWAGI DLA ORKIESTRATORA:
- Deklaracja wojny gracza bez kary Wiarygodności: wzorzec playerDeclareWarOnOwner (gra/src/main.ts ~14560) z pominięciem chargeWarDeclarationCredibility; reguły R1/R2 są już w evaluateSharedWarAcceptance.
- Ścieżka AI->gracz: enqueueNegotiationFromAiCmdImpl (main.ts ~21960), resolvePlayerAcceptsAiPendingWired i applyProposalOutcomeImpl (main.ts ~27773). proposeToHuman dotyczy wyłącznie human<->human (interHumanDiplomacyInbox), NIE AI->gracz.
- Zalecenie: rozbić temat na 2 rundy (A: karta AI->gracz + akceptacja; B: gracz->AI + wiersz/podpowiedź/reset + UI na żywo).
NASTĘPNY KROK: runda 2/5 Operator — wiring KROK 1 w main.ts / diplomacy-proposals.ts wg uwag powyżej, potem KROK 2–3.
DEPLOY/PUSH: NIE WYKONANO
