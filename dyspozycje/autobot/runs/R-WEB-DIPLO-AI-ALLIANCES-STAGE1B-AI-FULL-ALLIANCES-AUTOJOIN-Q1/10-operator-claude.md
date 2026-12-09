# R-WEB-DIPLO-AI-ALLIANCES-STAGE1B-AI-FULL-ALLIANCES-AUTOJOIN-Q1 (ALLY1B) — raport Operatora, runda 2/5

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-ALLIANCES-STAGE1B-AI-FULL-ALLIANCES-AUTOJOIN-Q1
GOAL: sojusz pełny AI↔AI = automatyczne wejście sojusznika do wojny sojusznika (Q114=B); sojusz obronny bez zmian; R1/R2 nienaruszone; wiki zsynchronizowana.
BAZA: e2b748765d26ea4b7c8dde53fbeb5c5af883f55a (origin/main po rundzie 1 CZĘŚCI 1)

## ZMIANY / COMMITY

- `30e38d1fe` — CZĘŚĆ 2 (kod + test):
  - `gra/src/game/diplomacy-treaties.ts`: pole `sojuszPelny?: boolean` w `AllianceObligation`; ustawiane w `allianceObligations` (declared_war: zawsze true, attacked: `kind === 'sojusz_pelny'`).
  - `gra/src/game/alliance-war-obligation.ts`: `sojuszPelny` + `pelnyAutomatyczny` w wejściu; skrót `if (inp.sojuszPelny && inp.pelnyAutomatyczny) return true;` PO sprawdzeniu gracza, PRZED heurystyką N4. Sojusz obronny i brak flagi → N4 bez zmian.
  - `gra/src/main.ts`: `buildAllianceWarObligationCtx` dokłada `pelnyAutomatyczny: aiSojuszObowiazekParam('ai_sojusz_pelny_wejscie_automatyczne', 1) >= 1`; pętla `applyAllianceObligationsOnWar` przekazuje `sojuszPelny: ob.sojuszPelny === true`. R1 (`interCivWarBlockedForAi`) i R2 (`warLimitAllowsDeclaration`) są sprawdzane PRZED `aiHonorsAllianceWarObligation`, więc pozostają twarde i nie są luzowane.
  - `gra/data/ai-params.json`: nowy klucz `ai_sojusz_pelny_wejscie_automatyczne` (wartość 1; 0 = dawna heurystyka także dla pełnych). Uwaga: klucz jest w ai-params.json (tam leżą wszystkie progi N4), nie w diplomacy*.json.
  - `gra/tools/alliance-full-auto-join-test.cjs` (nowy): 16/0.
- `94c3a5302` — CZĘŚĆ 3 wiki: `docs/encyklopedia/pojecia/wspolna-wojna.md` (sekcja „Sojusznicy pełni wchodzą do wojny automatycznie”); `gra/src/data/wikiBundle.json` regenerowany narzędziem `gra/tools/bundle-wiki-for-game.cjs` (22 rozdz. + 186 haseł).

Commit `e2b748765` (runda 1 obrony) nie był zmieniany w tej rundzie.

## TESTY (surowe wyniki z tej rundy)

- `npx tsc --noEmit` (gra/): jedyny błąd `src/ui/eventViewport.ts(38,24)` — znany, nie z tej zmiany.
- `node tools/alliance-full-auto-join-test.cjs`: 16 passed, 0 failed (macierz: pełny+auto × słaby/silny; obronny × słaby/silny; pełny bez flagi; obowiązek z realnych traktatów niesie `sojuszPelny`; kontrola wiringu M1–M4).
- `node tools/alliance-war-obligation-test.cjs`: 14 passed, 0 failed (bez zmian asercji).
- `node tools/ai-ai-alliance-proposal-exec-test.cjs`: WSZYSTKO ZIELONE.
- `node tools/ai-ai-alliance-tick-test.cjs`: suite 19/19 OK; mutants 8/8.
- `node tools/city-state-alliance-test.cjs`: 74 passed, 0 failed.
- `node tools/diplomacy-treaties-test.cjs`: 17/17 PASS.
- `node tools/diplomacy-peace-lock-test.cjs`: 9 pass, 0 fail.
- `node tools/diplomacy-alliance-strength-unit-test.cjs`: 34 OK, 0 FAIL.
- `node tools/ai-test.cjs`: 297 passed, 0 failed.
- `node tools/wiki-rules-text-guard-test.cjs`: GREEN, 18 fraz PASS, 0 FAIL.

Nie uruchamiano: zero-trust i tick-brake (nie trafiły w glob nazw plików; do sprawdzenia przez orkiestratora), ani żadnych testów live w przeglądarce.

Sprzątanie: testy zapisały PNG pod `dyspozycje/autobot/runs/*/dowody|evidence` jako efekt uboczny; przywrócono `git checkout -- dyspozycje/autobot/runs` i usunięto nowy niepotrzebny PNG. Do commitów weszły wyłącznie pliki wymienione wyżej.

## BLOKADY / DECYZJA WŁAŚCICIELA

1. **Wojna epoki a sojusz — konflikt decyzji (wymaga odpowiedzi właściciela).** Dispatch (Q114=B) mówi: „Sojusze wykluczają wojnę epoki”, a test „pula celów wojny epoki pomija sojusznika” był wymagany. Kod tego NIE robi: `ai.ts` (~l. 7350) i `main.ts` (`isForcedWarPairBlocked`, ~l. 47199) wprost mówią, że sojusz NIE blokuje wojny epoki, zgodnie z decyzją R-WOJNA-EPOKA-SOJUSZ-NIE-BLOKUJE-Q1 (2026-11-22). Nie zmieniałem tego, bo to reguła gry i kolidują dwie decyzje właściciela.
   - Wariant A (zgodny z Q114): wykluczyć z puli wojny epoki każdego, z kim jest sojusz formalny (`allianceFormalKindBetween != null`) — skutek dla gracza: AI nie wypowie wojny epoki swojemu sojusznikowi; implementacja: `isForcedWarPairBlocked` + pula Brązu/Żelaza/Kamienia, testy pary.
   - Wariant B (zgodny z 2026-11-22): zostawić jak jest — sojusz nie chroni przed wojną epoki; wtedy wojna epoki może zerwać sojusz z celem, a sojusznicy celu wejdą do wojny przez CZĘŚĆ 2.
   - Rekomendacja Operatora: A (jednoznaczne brzmienie Q114); wymaga jednak potwierdzenia, bo B-2026-11-22 został wprost podtrzymany w kodzie i komentarzach.
2. **Pomiar 40–60 tur, ≥3 ziarna, Trudny (krok 4): NIE ZMIERZONO** — brak czasu w tej rundzie na pełne partie AUTO (baza vs kandydat). Stąd nie da się ocenić warunku DECISION_REQUIRED „bloki > połowy cywilizacji w ≥2 ziarnach”.
3. CZĘŚĆ 3 (ulgi wspólnego wroga) — poza tą rundą, zgodnie z dispatchem (#441 ALLY1D).

## NASTĘPNY KROK

- Orkiestrator: odpowiedź właściciela na pkt 1 (A/B). Przy A: osobna runda z ID tego tematu (wejście: pula wojny epoki, testy pary).
- Pomiar (pkt 2) jako osobny przebieg na zgodę; najpierw determinizm ×2 i 3 ziarna.
- Integracja i deploy wyłącznie przez orkiestratora po Final Control.

DEPLOY/PUSH: NIE WYKONANO
