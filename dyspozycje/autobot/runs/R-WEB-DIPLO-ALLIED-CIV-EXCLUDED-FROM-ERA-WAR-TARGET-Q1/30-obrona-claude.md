# R-WEB-DIPLO-ALLIED-CIV-EXCLUDED-FROM-ERA-WAR-TARGET-Q1 (ALLYEPOCH) — obrona Operatora, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (reguły wojny epoki)
TEMAT: R-WEB-DIPLO-ALLIED-CIV-EXCLUDED-FROM-ERA-WAR-TARGET-Q1 (Q119=A)
GOAL: cywilizacja z formalnym sojuszem (AI↔AI, AI↔gracz) nie jest celem wymuszonej wojny epoki; wojna epoki nie zrywa sojuszu z trzecią cywilizacją; testy wykonawcze tam, gdzie to możliwe.
BAZA: b2317acf574aae5a71c0527bb59efd19083965ab; kandydat obrony: d6a69395b2e0e45b91524a72f3d67de327c43cbf (checkout --detach wg dispatchu orkiestratora). Przerwana praca obrony r2 (b85d96ba2) — przeniesiono tylko plik testu, poprawiony w tej rundzie; poprzedni 30-obrona zastąpiony tym raportem.

## ZMIANY / COMMIT

- `gra/tools/era-war-ally-protects-target-test.cjs` (poprawiany w tej rundzie):
  - A — isWarTreatyBlocked (prawdziwy war-rules-multiwar.ts): A1–A5.
  - B — assignForcedWarPairings (prawdziwy forced-war-common.ts, predykat = isWarTreatyBlocked eraWar=true): B1, B2, B5 dla Kamienia/Brązu/Żelaza, kombinacja AI↔gracz (0↔2); B3 (tylko sojusznik = zero przydziałów), B4 (fallback omija sojusznika).
  - C — decideAIDiplomacy (prawdziwy ai.ts): sojusz z celem nie daje wypowiedzenia w 3 gałęziach epok; kontrola dodatnia bez sojuszu.
  - D — mutacje wykonawcze M1–M5 (isWarTreatyBlocked, predykat pary, fallback, 3 guardy ai.ts, guard Żelaza); każda czerwona.
  - E — NOWE: treatiesBrokenByWar / removeTreatiesById (prawdziwy diplomacy-treaties.ts): E1 wojna 1↔2 zrywa tylko nap12; E2 sojusz 1↔3 trwa; E3 kontrola dodatnia (sojusz pary wojującej zrywany); E4 kombinacja AI↔gracz (wojna 0↔2 nie zrywa sojuszu 2↔3).
  - F — STRUKTURALNE (main.ts nie jest importowalny): dokładnie 1 wystąpienie każdego z 4 wywołań predykatu sojuszu (F1 parowanie, F2 relacja gracz↔AI, F3 relacja AI↔AI, F4 bramka wypowiedzenia). Mutacja „wyrażenie -> false" zostawia 0 wystąpień i czerwieni asercję. Usunięto tautologiczną asercję „mutacja wykryta" (sprawdzała własny replace, zawsze zielona).
- Kod gry w tej rundzie NIE zmieniany (main.ts, ai.ts, war-rules, diplomacy-treaties bez zmian względem d6a69395b). Wiki (krok 3) zrobione w d6a69395b; wiki-rules-text-guard-test GREEN.

## ODPOWIEDZI NA ZARZUTY EVALUATORA

1. (brak testu wykonawczego: wojna epoki nie zrywa sojuszu z trzecią cywilizacją) — PRZYJMUJĘ, poprawione: E1–E2 wykonują treatiesBrokenByWar i removeTreatiesById na realnym module. Zakres: test funkcji zrywania; wywołanie z ścieżki wojny epoki w main.ts (breakTreatiesOnWar ~main.ts:26203) nadal sprawdzone tylko czytaniem kodu.
2. (mutacje w miejscach wywołania main.ts przeżywają) — PRZYJMUJĘ CZĘŚCIOWO: wykonawczej detekcji mutacji w main.ts nie ma bez refaktoru main.ts do importowalnego helpera (poza zakresem rundy). Dodano wykrywanie strukturalne F1–F4 (MB/MC wykrywa F2/F3, MA/MD — F1/F4). To kontrola tekstowa jednego wystąpienia, nie zachowanie gry. Do decyzji orkiestratora: refaktor helpera jako osobny temat.
3. (kombinacja AI↔gracz × Kamień/Żelazo nie pokryta wykonawczo) — PRZYJMUJĘ, poprawione: B5 (0↔2 × trzy epoki, realny assignForcedWarPairings) i E4.
4. (pomiar 40–60 tur NIE ZMIERZONO) — PRZYJMUJĘ jako brak: krok 4 dispatchu miał status „jeśli czas"; w tej rundzie NIE ZMIERZONO z przyczyną (zakres obrony = testy i raport; pomiar live wymaga osobnego przebiegu >590 s). Dług do osobnego tematu.
5. (5 bramek referencyjnych nieuruchomione) — PRZYJMUJĘ: lista 5 bramek nie znaleziona w R-PROC-AUTOBOT §Bramki (grep bez trafień), więc nie uruchomiono ich ponownie; Evaluator podał je jako zielone. Uruchomiono zamiast tego pełny zbiór non-live (poniżej).

## TESTY (surowe wyniki, kandydat d6a69395b + poprawiony plik testu)

- `node tools/era-war-ally-protects-target-test.cjs` → `era-war-ally-protects-target-test: 38 pass, 0 fail` (przed usunięciem tautologii 42 pass; różnica = 4 usunięte asercje F).
- Zielone (exit 0), wyniki z surowego wyjścia: era-war-all-eras 10/0; era-war-ally-protects-target 38/0; era-war-bronze-player-target 45/0; era-war-defer-not-cancel 29/0; era-war-delays 56/0; era-war-end-like-classic 17/0; era-war-engine-scenario 27/0; era-war-ignore-treaties 22/0; era-war-march-before-40 18/0; era-war-pairing-alliance 20/0; era-war-player-included 10/0; era-war-start-at-entry 35/0; forced-war-bronze-main-guard 22/0; forced-war-bronze-new-game-reset 41/0; forced-war-bronze 48/0; forced-war-iron-era-enter-turn-save-load 20/0; forced-war-iron-main-guard 36/0; forced-war-iron-player-target-live 13/0; forced-war-iron 54/0; forced-war-player-no-contact-live 14/0; forced-war-player-pre-contact-gate 45/0; forced-war-r9-no-auto-end-live 19/0; forced-war-reguly-multi-turn-simulation 53/0; forced-war-relation-gate 14/0; forced-war-stone-main-guard 15/0; forced-war-stone 34/0; forced-war-trojstronna-main-guard 14/0; forced-war-trojstronna 23/0; forced-war-waves 17/0; alliance-war-call-saveload 7/0; alliance-war-join-loop 32/0; alliance-war-obligation 14/0; alliance-war-wiring-ast 23/0; diplomacy-acceptance-points 304/0; diplomacy-ai-offer-balance 29/0; diplomacy-alliance-strength-unit 34/0; diplomacy-audience-actions 20/0; diplomacy-audience-close-flush 57/0; diplomacy-border-era-penalty 39/0; diplomacy-city-cession 79/0 (oba warianty); diplomacy-counter-offer-role-symmetry 17/0; diplomacy-harder-unit 53/0; diplomacy-locks 88/0; diplomacy-peace-lock 9/0; diplomacy-proposal 200/0; diplomacy-relacje-ai-ai-audiencja 20/0; diplomacy-relation-labels 23/0; diplomacy-treaties 17/0; diplomacy-war-gates 22/0; diplomacy-war-limit-analyze 17/0; diplomacy-war-limit-unit 57/0; diplomacy-zero-trust-unit 44/0; diplomacy-trade-era-* (wszystkie non-live) exit 0; ai-test 297/0; wiki-rules-text-guard 18 fraz / 0 FAIL.
- Inne skrypty bez tekstowego wyjścia (ai-ai-alliance-*, diplomacy-basket-*, diplomacy-economy, diplomacy-measure-resume itd.): exit 0.
- CZERWONE, non-live: `diplomacy-lista-podglad-przed-wizyta-test.cjs` 52 pass / 1 fail (asercja 5b-3, getState audiencji dla nie-kontaktu). PRZEDISTNIEJĄCA — r1 zanotowała ją jako czerwoną na bazie b2317acf5; dotyczy audiencji, nie wojny ani sojuszy; poza allowlistą, nie naprawiano.
- Testy LIVE (przeglądarka/harness), wynik czerwony bez porównania z bazą: alliance-war-call-live-reload (exit 1), diplomacy-border-era-penalty-live (exit 1), diplomacy-direct-negotiation-live (exit 1), forced-war-player-target-live (timeout 124), forced-war-trojstronna-domino-live (timeout 124), diplomacy-relation-deal-text-consistent-live (exit 1, „brak propozycji AI po endTurn"), diplomacy-relation-value-mismatch-live (exit 1, ten sam komunikat), diplomacy-trade-era-saveload-live (exit 1). NIE ustalono, czy to przedistniejące; d6a69395b dotyka relacji AI w main.ts, więc wymaga porównania z b2317acf5.
- `npx tsc --noEmit`: jedyny błąd `src/ui/eventViewport.ts(38,24) TS2488` — znany, przedistniejący (zgodnie z dispatchem).

## BLOKADY

Brak technicznych. Otwarte: zarzut 2 (wykonawcza detekcja w main.ts wymaga refaktoru) oraz osiem testów live z wynikiem czerwonym bez porównania z bazą.

## UWAGI-DLA-ORKIESTRATORA

1. Zarzut 2 zamknięty tylko strukturalnie. Decyzja inżynierska: wydzielić predykat sojuszu do importowalnego helpera (osobny temat) albo przyjąć F1–F4.
2. Live-czerwone testy relacji AI wymagają porównania z bazą b2317acf5 zanim FC uzna kod za bezpieczny.
3. Dług przedistniejący: `diplomacy-lista-podglad-przed-wizyta-test.cjs` 5b-3.
4. Pomiar 40–60 tur (krok 4) NIE ZMIERZONO — kandydat na osobny temat pomiarowy.

NASTĘPNY KROK: Evaluator (runda 2) i Final Control; integracja dopiero po FC.
RUNDY: 2/5
DEPLOY/PUSH: NIE WYKONANO
