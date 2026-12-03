STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AUTO-RATIONS-AI-PARITY-Q1
GOAL: Obrona kandydata c7182ca50b1a877198c512815656e9e8af16668a wobec raportu Evaluatora 17b1fb39df3a8aa2ff33a395d4339abc6aa6dbad: domknięcie zarzutów testowych (ścieżka ON, trwałość flagi w zapisie) bez zmiany kodu gry.
ZMIANY/COMMIT: Tylko testy harnessu, bez zmian w kodzie gry (src/ nietknięte; mutacje wykonane i cofnięte przez git checkout):
- gra/tools/auto-wyzywienie-flow-balance-test.cjs: nowa sekcja C3b (+16 linii) — ten sam scenariusz co C3 z allowStockpile OFF/ON. OFF -> maxSafe=2 (flow-based), ON -> maxSafe=3 (stock-based: zapas 5 + brutto 8 = 13 >= koszt 12 przy poziomie 3; poziom 3,5 nie przechodzi). Asercja `on === 3`.
- gra/tools/autowyzywienie-stan-przycisku-test.cjs: sekcja (H), 2 sondy źródła gra/src/main.ts: zapis `autoRationsStockpileOwners: Array.from(autoRationsStockpileOwners)` oraz odczyt `savedStockpileOwners.includes(ownerId)) autoRationsStockpileOwners.add(ownerId)` (+8 linii).
- Commit: SHA w polu sha raportu orkiestratora (czubek tej gałęzi po commicie raportu).
Allowlista: tylko gra/tools/auto-wyzywienie-*.cjs i gra/tools/autowyzywienie-stan-przycisku-test.cjs oraz runs/R-WEB-AUTO-RATIONS-AI-PARITY-Q1/**.

ODPOWIEDŹ NA ZARZUTY:
1. [NOTATKA: brak testu round-trip flagi w zapisie] PRZYJMUJĘ i poprawiam. Dodana sekcja (H) z sondami źródła main.ts. Dowód: mutacja usuwająca linię zapisu `autoRationsStockpileOwners: Array.from(...)` -> `FAIL: (H) zapis gry zawiera flagę ...`, `FAILED — pass 92, fail 1` (przed mutacją: `OK — pass 93, fail 0`). Źródło przywrócone (git checkout), git status czysty w src/.
   Uwaga: sonda jest testem tekstowym, nie żywym round-trip. Żywy dowód trwałości Evaluatora (log live-roundtrip.log) pozostaje dowodem dla zapisu/odczytu w działającej grze.
2. [NOTATKA: wąskie pokrycie ścieżki ON w maxSafe] PRZYJMUJĘ i poprawiam. Dodana sekcja C3b. Dowód: mutacja M1 (usunięcie `&& !opts.allowStockpile` w empire-food.ts) -> `FAIL: ON/OFF: z flagą maxSafe=3 ... (got 2)`, `auto-wyzywienie-flow-balance-test: 23 pass, 1 fail` (przed mutacją: 24 pass, 0 fail). Źródło przywrócone.
3. [NOTATKA: rozbieżność bazy w dispatchu/raporcie Operatora] PRZYJMUJĘ jako fakt do opisania, bez wpływu na kod. Weryfikacja: `git merge-base origin/codex/robocza-rations-integration d6752ee5c` = 0cdf93d0f0d5e9495ad39152ad150ab79c100ff4 (nie a0639978, który jest bazą WIP Codexa wg dispatchu). `git merge-base --is-ancestor d6752ee5c HEAD` = OK. Kandydat jest na origin/main d6752ee5c.
4. [NOTATKA: poziom maksymalny pomiarów nieustawiony w żywym teście] PRZYJMUJĘ jako NIE_ZMIERZONO. Hak startGame nie wystawia parametrów Koszty jednostek x4, rivers=9, kultura/dyplomacja trudne, barbarzyńcy Trudny; nie zmieniano haka (poza zakresem allowlisty, zakaz rozszerzania kodu gry w tej rundzie). Poziom maksymalny ustalony w dispatchu: trudność Trudny, Koszty x4, rivers=9, civTypes 14 — tylko trudność i civTypes są zmierzone przez Evaluatora (seed 778899, mapa Maly). Zależność flagi od tych suwaków jest założeniem (flaga nie zależy mechanicznie od trudności wg kodu sterującego ON/OFF), nie pomiarem. Hotseat >0 z flagą ON: NIE_ZMIERZONO na żywo.

TESTY (surowe wyniki w tej rundzie, worktree na c7182ca50 + commit obrony):
- git diff --check: exit 0 (brak wyjścia).
- auto-wyzywienie-flow-balance-test: 24 pass, 0 fail (było 22/0; +2 asercje C3b).
- autowyzywienie-stan-przycisku-test: OK — pass 93, fail 0 (było 91/0; +2 sondy H).
- auto-wyzywienie-live-recalc-test: 65 pass, 0 fail (bez zmian).
- auto-wyzywienie-population-growth-live-recalc-test: 42 pass, 0 fail (bez zmian).
- Mutacje (cofnięte): M1 -> flow-balance 23/1 (złapana); M2 -> stan-przycisku FAIL (H) (złapana).
- Nie uruchamiano ponownie bramek: tsc, logic/tech-tree/research/unit-replace/combat, regresje T60 i żywy test — brak zmian w kodzie gry i w TS od rundy Evaluatora (diff w gra/ to wyłącznie gra/tools/*.cjs), wyniki Evaluatora 17b1fb39 pozostają aktualne dla c7182ca50.
- Dodano npm ci w gra/ (node_modules, gitignorowany) do uruchomienia testów.

BLOKADY: brak. Poziom maksymalny: NIE_ZMIERZONO (zarzut 4). Hotseat >0 z flagą ON: NIE_ZMIERZONO.

RUNDY: 2/5 (obrona w rundzie 1 wg dispatchu Evaluatora; ta runda to obrona). Ostatni werdykt Evaluatora: PASS-WITH-NOTES, bez zarzutów blokujących.

NASTĘPNY KROK: Final Control (Sonnet) na commicie obrony; zarzuty 1–2 zamknięte dowodem mutacji, 3–4 jako notatki.

UWAGI-DLA-ORKIESTRATORA: Żaden zarzut nie wymagał zmiany kodu gry. Przy FC warto potwierdzić, że sekcja (H) sond tekstowych jest akceptowalna w stylu repo (istniejący test stan-przycisku już używa tego samego wzorca dla empireDetailPanel.ts).

DEPLOY/PUSH: NIE WYKONANO
