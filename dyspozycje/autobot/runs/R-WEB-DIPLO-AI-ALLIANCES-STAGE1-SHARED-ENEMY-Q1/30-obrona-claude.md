STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-ALLIANCES-STAGE1-SHARED-ENEMY-Q1 (etap ALLY1A, runda 2/5, obrona Operatora, Haiku)
GOAL: odpowiedzieć na zarzuty Evaluatora (2adab0895) przez przyjęcie albo odrzucenie z dowodem; poprawki w tej rundzie tam, gdzie są małe i weryfikowalne.
ZMIANY/COMMIT: kandydat 2ea60f4d3 -> 4926303 (poprawki zarzutów 5 i 6 w gra/src/game/diplomacy-shared-war-proposal.ts i gra/src/main.ts) -> 392b78b (testy gra/tools/diplo-shared-war-engine-test.cjs) -> commit raportu (ten plik). Czubek pracy kodowej: 392b78bb9c1f170ce1cc3ec06894b0bf23395556.

ODPOWIEDZI NA ZARZUTY
1. Brak kanałów gracz<->AI: PRZYJMUJĘ. Nie wdrożone w tej rundzie. Pary z graczem nadal wykluczone (filtr !isHuman w runAiAiSharedWarProposals). Brak oferty AI->gracz, przycisku gracz->AI i karty zdarzenia. Zakres KROKU 1 z DODATKU nie zrealizowany.
2. Wymóg Relacji >=130 nie znoszony: PRZYJMUJĘ. allianceCoreMetDuringSharedWar nadal nie jest wołana z allianceCoreMet (diplomacy.ts:1430, ai-ai-treaty-evaluate.ts:235, ai.ts:7881, diplomacy-proposals.ts:1734). Nie zrobione.
3. Brak wiersza czynnika „Wspólna wojna” i komunikatu/karty: PRZYJMUJĘ. Nie zrobione.
4. Test silnikowy nie wykonuje silnika: PRZYJMUJĘ. Test nadal sprawdza moduł i regexy main.ts; brak testu na żywym silniku, determinizmu i macierzy gracz/AI x Normalny/Trudny.
5. Państwa-miasta i wyeliminowani nie wykluczeni: PRZYJĘTE I NAPRAWIONE (4926303). Filtr owners w runAiAiSharedWarProposals: !isBarbarian && !isHuman && !isCityStateOwner && !eliminatedOwners.has. isCityStateOwner (main.ts:9143) i eliminatedOwners (main.ts:10274) są w zasięgu boot(), tak jak w pętlach dyplomacji (main.ts:9137, 13360). Ponieważ owners steruje rolami A, B i X, wykluczenie obejmuje wszystkie trzy.
6. Limit R2 liczony niepełnie: PRZYJĘTE I NAPRAWIONE w części dotyczącej celu X (4926303). Dodano do SharedWarProposalCtx opcjonalne pola xIsAiInStoneAge i xActiveWarCount (domyślnie false/0), nowy powód 'r2_kamien_limit_cel' w evaluateSharedWarAcceptance (wzorzec z evaluateInterCivWarGate, war-rules-multiwar.ts:159-162). sharedWarCtxFor wypełnia oba pola. Testy W2h2/W2h3 dodane. NADAL OTWARTE: flaga isWarRulesMultiwarEnabled i interCivWarBlockedForAi nie są podpięte.
7. Brak pomiaru wpływu i dowodu determinizmu: PRZYJMUJĘ. NIE ZMIERZONO: liczba propozycji, akceptacji, sojuszy; brak pomiaru 40–60 tur; brak dowodu determinizmu.
8. Zapis epizodów bez żywego round-tripu: PRZYJMUJĘ. Test W4 sprawdza eksport/import w pamięci; brak żywego zapisu i wczytania w partii.

TESTY:
- node gra/tools/diplo-shared-war-engine-test.cjs: 36 pass / 0 fail (przed poprawkami 34/0).
- npx tsc --noEmit: tylko przedistniejący błąd gra/src/ui/eventViewport.ts(38,24) (TS2488); brak nowych błędów.
- npm ci --ignore-scripts w worktree (bez npm run build/dev).
- NIE ZMIERZONO: regresje diplomacy-*, alliance-*, save-roundtrip, 5 bramek referencyjnych, determinizm, test na żywo, pomiar 40 tur.

BLOKADY:
- Zarzuty 1, 2, 3, 4, 7, 8 są otwarte. Kroki 1–3 i 5 z DODATKU nie są wykonane. Nie łatam ich w tej rundzie: wymagają zmian UI, panelu i dyplomacji gracza oraz podpięcia stanu wojny do czterech wywołań allianceCoreMet. To zakres większy niż poprawka rundy i nie został zweryfikowany testem.
- Zarzut 6 (druga część): isWarRulesMultiwarEnabled i interCivWarBlockedForAi nieużywane.

RUNDY: 3/5 (ta obrona po ocenie Evaluatora; poprzednio: runda 1 FAIL/BLOCK, runda 2 FAIL). Ostatni werdykt: Evaluator FAIL.
DECYZJA WYMAGANA: zakres kanałów gracza (zarzut 1) i progu Relacji (zarzut 2) dotyczy zakresu gry. Potrzebna decyzja właściciela przed kolejną rundą: czy AI->gracz wchodzi w ten temat, czy w ALLY1B.
NASTĘPNY KROK: runda 4 — KROK 2 (podpięcie relief do allianceCoreMet przez stan aktywnej wspólnej wojny), KROK 3 (wiersz czynnika i komunikat), KROK 4 (test na prawdziwym silniku z mutantami na grantSharedWarTrust i allianceCoreMet), pomiar 40 tur. Kanały gracza tylko po decyzji właściciela.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: wspólna wojna AI<->AI zmienia przebieg AI w każdej partii; przed integracją wymagany pomiar wpływu i pełne regresje diplomacy-*. Rekomendacja: nie integrować bez KROKU 2 i testu silnikowego.
