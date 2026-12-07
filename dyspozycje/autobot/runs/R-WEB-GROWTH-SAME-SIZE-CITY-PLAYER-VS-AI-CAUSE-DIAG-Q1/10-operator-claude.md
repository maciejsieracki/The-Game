STATUS: BLOCK
DOMAIN: GAME (diagnoza; zero zmian kodu gry)
TEMAT: R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1
GOAL: ustalić przyczynę różnicy wzrostu %/turę miasta gracza vs miasta AI tej samej wielkości (kod + eksperyment kontrolowany na kopii).
BAZA: origin/main 032cc1cc5084c91d902ad5e943fb74f57e6dbb18 (FALA 969, przed Q95/GROWTHAI). Worktree --detach z tej bazy.

## Uwagi do wejścia
- Plik `00-dispatch-DODATEK-claude.md` NIE ISTNIEJE na gałęzi `claude/sprawdzenie-funkcjonalnosci-ek4ra0` (git show: fatal). Wykonano wg `00-dispatch.md`.
- Narzędzia pomiarowe GROWTH r2/r3 istnieją w `refs/keep/GROWTH-r2-fc` (062e6913c) pod `dyspozycje/autobot/runs/R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1/pomiary/` (PATCH-R3.txt, matrix-r3.sh, analyze-r3.py, cause-r3.py). Nie znajdują się w origin/main ani w gałęzi dispatchu.
- Dysk: `/` ma 4,6 GB wolnego (35 GB użyte z 252 GB, 89%). Próg z dispatchu to ≥3 GB; zostawia mało miejsca na build kopii.

## 1. Ścieżka wzrostu — kod (origin/main 032cc1cc5)
Wzór: `computeGrowthPercentV85` (gra/src/game/population-growth-v85.ts:322) sumuje:

| Wejście | Źródło | Gracz | AI | Różnica / uwaga |
|---|---|---|---|---|
| racje (Wyżywienie) | `WYZYWIENIE_GROWTH_PCT[getCityRationLevel(city)]` (tabela 0→−10 … 6→+7) | `DEFAULT_POZIOM_RACJI`=6 (+7) dla nowej gry; poziom ustawiany przez gracza na miasto | `DEFAULT_POZIOM_RACJI_AI`=4 (+4,5) | Różnica zależna od ustawienia; r2 mierzył poziom gracza 1,1–2,5 (ok. −1…+1,5 pp) vs AI 2,8–3,3. Największe wejście różnicy; zależne od gracza, nie od stałych premii. |
| maleMiasto | `max(0, 6 − pop)` | identycznie | identycznie | 0 różnicy przy tej samej pop |
| spichlerz | `spichlerzGrowthBonusPercent(state)` | wg budynków miasta | wg budynków miasta | NIE ZMIERZONO (brak logu składników) |
| zdrowie | `floor(zdrowie/10) × healthGrowthMultiplier` (civ-matrix `lud_zdrowie_proc`) | `tick.zdrowie` | `tick.zdrowie` | zależy od matrycy civ; dla AI NIE ZMIERZONO |
| szczescie | `floor(szczescieNetto/10)` z `cityOrderState.szczescie` (main.ts:46048) | Porządek gracza | Porządek AI | składniki po stronie AI NIE ZMIERZONO |
| cywilizacja | `populationGrowthCivEraBonus(civ, era)` (data/population-growth-civ-bonuses.json) | egipt/sumer/harappa/chinczycy [2,3,4]; reszta [1,2,3] | jw. wg cywilizacji | ±1–2 pp. Gdy AI jest tego samego typu co gracz, `growthCivMapForSameTypeRivals` (turn-economy.ts:2211) zeruje civKey AI → AI traci premię (kierunek: AI wolniejsze, nie szybsze). |
| trudnoscGracza | `humanPopulationGrowthDifficultyBonus` (+1 Normalna, +2 Łatwa, 0 Trudna) | +1 (Normalna) | 0 | Tylko człowiek. +1 pp na korzyść gracza. |
| zaopatrzenie | `citizenUpkeep.growthPctDelta` (−1 pkt %/brakujący surowiec obywateli, main.ts:46058) | wg magazynu imperium gracza | wg magazynu imperium AI | NIE ZMIERZONO. Kierunek: gracz wolniejszy przy brakach. |
| Porządek (mnożnik) | `growthMult` z order.ts: tier `unrest` = 1+karaWzrostT1 (<1); `neutral`/`order` = 1 | wg tieru Porządku miasta | wg tieru | Mnoży cały wynik; zmniejsza tylko w unrest. |
| Tempo | `applyPopulationGrowthPace` (wspólne) | ×1 (Wysoki) | ×1 | Wspólne — bez różnicy (zgodnie z r2). |

Administrator: w kodzie wzrostu NIE występuje (brak trafień w population-growth-v85.ts; city-administrator.ts nie zmienia zdrowia/szczęścia/racji; efekty: korupcja, produkcja, ściągalność). Kandydat „administrator” z dispatchu jest OBALONY jako bezpośrednie wejście wzrostu. Pośredni wpływ przez produkcję/Porządek — NIE ZMIERZONO.

Wnioski kodowe (bez eksperymentu):
1. Największy element różnicy zależny od gracza to poziom racji: domyślny gracza 6 vs AI 4 (gracz +2,5 pp w domyślnym ustawieniu), a r2 wskazuje na realnie niski poziom racji gracza w pomiarze. Gap 5,5 pp prawdopodobnie leży w wejściach zależnych od ustawień i stanu gry (racje, zaopatrzenie, szczęście/Porządek), nie w stałych premiach.
2. Stałe premie (cywilizacja, trudność) działają w kierunku gracza lub są neutralne; nie tłumaczą gap AI > gracz.
3. Brak wkładu ścieżki tempo/administrator (potwierdzone).

## 2. Eksperyment kontrolowany — NIE WYKONANO
- Kopia buildu do pomiaru (vite build poza repo) wymaga npm ci (--ignore-scripts) i builda; przy 4,6 GB wolnego i limicie 590 s na Bash nie uruchomiono przebiegu.
- Narzędzia r2/r3 są w refs/keep/GROWTH-r2-fc (nie w bazie) — wymagają przeniesienia do worktree (poza allowlistą tylko w pomiary/).
- Wynik: NIE ZMIERZONO. Żadnej liczby z eksperymentu tu nie podaję.

## 3. Werdykt przyczyn (stan dowodowy)
- Tempo: zamierzone, wspólne, bez wkładu (zgodne z r2).
- Administrator: nie jest wejściem wzrostu (kod). Werdykt: NIE JEST PRZYCZYNĄ (bezpośrednio).
- Racja: zależna od ustawienia gracza i domyślnej różnicy 6 vs 4. Werdykt: zamierzone w ustawieniach; wymaga decyzji właściciela, czy domyślna racja gracza ma być równa AI. Nie ustalono ilościowo.
- Premia AI (ai-difficulty-bonus.ts): NIE jest wejściem `computeGrowthPercentV85`; premia trudności wzrostu działa tylko po stronie gracza. Werdykt: nieustalone (brak wkładu w tym wzorze).
- Zaopatrzenie / szczęście / zdrowie / spichlerz po stronie AI: NIE ZMIERZONO.
- Zerowanie civKey dla rywala tej samej cywilizacji: zamierzone (CSNEUTRAL), kierunek wolniejsze AI — nie wyjaśnia gap.

## 4. Stan Q95 (GROWTHAI, cand 7231e192a)
Baza tego tematu to 032cc1cc5 = PRZED Q95. Q95 dotyczy premii AI w ai-difficulty-bonus, której nie ma we wzorze wzrostu, więc nie zmienia obrazu tej diagnozy. Skutek Q95 na pomiarze: NIE ZMIERZONO.

## 5. Warianty pytań dla właściciela (do turnieju C-018, nie implementowano)
A. „Czy miasto gracza ma rosnąć tak samo szybko jak miasto AI tej samej wielkości przy tym samym ustawieniu racji?” — A: tak, domyślna racja gracza = racja AI; B: nie, zostaje domyślna racja gracza. Konsekwencja implementacyjna: zmiana DEFAULT_POZIOM_RACJI w population-growth-v85.ts; testy domyślnej racji i migracji zapisów.
B. „Czy poziom racji ma być jedynym źródłem różnicy wzrostu gracz/AI?” — wymaga pomiaru zaopatrzenia i Porządku przed decyzją; konsekwencja: pomiar, ewentualnie zmiana stawek zaopatrzenia.
C. „Czy premia trudności +1 pp dla gracza ma pozostać?” — konsekwencja: zmiana difficultyBonus w population-growth-civ-bonuses.json i testy trudności.

## TESTY
NIE URUCHAMIANO (brak zmian kodu; eksperyment nie wykonany).

## ZMIANY/COMMIT
Tylko ten plik raportu (allowlista runs/R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1/**).

## BLOKADY
1. Eksperyment kontrolowany (GOAL pkt 2) NIE WYKONANY: brak kopii buildu w worktree; narzędzia pomiarowe tylko w refs/keep/GROWTH-r2-fc; dysk 4,6 GB.
2. Składniki zaopatrzenia, szczęścia, zdrowia i spichlerza po stronie AI — NIE ZMIERZONO.
3. Brak pliku DODATEK w gałęzi dispatchu.

## RUNDY
1/5. Następna runda: dokończyć eksperyment (kopia buildu po zwolnieniu miejsca, przeniesienie narzędzi z refs/keep/GROWTH-r2-fc do pomiary/, rozbicie składników per miasto wg tabeli §1).

## UWAGI-DLA-ORKIESTRATORA
- Zwolnij miejsce na / przed rundą 2 (4,6 GB wolne).
- Gałąź dispatchu nie zawiera DODATKU; orkiestrator powinien potwierdzić, czy miał być utworzony.
- Pytania do właściciela (§5) przed zadaniem przejść turniej C-018.

## NASTĘPNY KROK
Runda 2 Operatora: eksperyment kontrolowany wg GOAL pkt 2, potem Evaluator.

DEPLOY/PUSH: NIE WYKONANO
