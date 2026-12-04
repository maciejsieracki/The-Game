# R-WEB-AI-GARRISON-WEAKEST-COMBAT-EFFECT-Q1 — Final Control (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-AI-GARRISON-WEAKEST-COMBAT-EFFECT-Q1
GOAL: zmierzyć skutek w walce reguły „garnizon AI = najsłabsza kwalifikująca się jednostka” (szansa zdobycia miasta: garnizon faktyczny vs hipotetyczny najsilniejszy), przy warunkach maksymalnych; wynik zasila pytanie Q60.
ZMIANY/COMMIT: kandydat 3f69dca25f0afa3209a1b13dec0334a9c6d23489 (baza dc4149b70). Ten raport: jedyny plik dodany przez FC.

## Kontrole własne
- `git merge-base --is-ancestor dc4149b70 3f69dca25` = TAK.
- `git diff --stat dc4149b70 3f69dca25`: 8 plików, wyłącznie `gra/tools/ai-garrison-combat-effect.cjs` i `dyspozycje/autobot/runs/<ID>/**` (10-operator, 30-obrona, evidence). Zero zmian w gra/src, gra/data, WERSJE.md, gra-robocza/, rust-port/ — allowlista zachowana.
- Powtórzenie pomiaru: `npm ci --ignore-scripts` (71 pakietów), `node gra/tools/ai-garrison-combat-effect.cjs ... --trials 400` na wejściach z evidence: `przypadkow=1100 par_walk=1024 proby=400 diffHard=1.05`; `combat-effect-summary.txt` BIT-W-BIT IDENTYCZNY z zacommitowanym (diff pusty). Wynik deterministyczny i odtwarzalny.
- Numery linii zweryfikowane w kodzie: `resolveCombat` combat.ts:867; `aiUnitCombatStrength` ai.ts:3794; `isGarrisonEligibleUnit` ai-city-garrison.ts:22; `difficultyCombatMultiplier` ai-difficulty-bonus.ts:26; `defenderDifficultyCombatMult` combat.ts:414/955; `defenderTerrainDefMultOverride` :277/1021; mur `structureDefBonusPct` :1029–1031; `wallDefenseTotalProc` battleScene.ts:2541; `trudnosc_poziom3_bonus_walka` ai-params.json:122.
- tsc i 5 bramek referencyjnych: NIE URUCHAMIANO — diff nie dotyka gra/src ani gra/data, więc nie mogą zmienić wyniku względem bazy (powód pominięcia, nie wynik).
- Tabele zacytowane w 30-obrona zgodne ze `summary.txt` (spot-check wierszy 1337/4242, K 1,0 i 2,0, mur 0 i 400): zgodne.

## Ocena zarzutów Evaluatora (bez etykiet ról)
1. Brak próby live — ODDAL (uwaga). Obrona dokumentuje realną próbę (npm ci, Chromium, przegląd harnessów); brak scenariusza „miasto AI z 2 jednostkami” bez hooka w gra/src, a ten jest poza allowlistą. Zgodne z dispatchem (NIE ZMIERZONO po realnej próbie). Dodatkowo: bitwa w grze jest wielorundowa, więc pojedyncza bitwa nie potwierdziłaby prawdopodobieństwa modelu.
2. Mnożnik Trudny 1,05 — NAPRAWIONY (diffHard=1.05 w wyniku).
3. Mur 0/200/300/400, teren 1,00/1,75 — NAPRAWIONY (maksimum 400 pokryte). Nieuwzględnione bonusy cywilizacji i miasta jawnie wymienione.
4. Filtr kwalifikacji — NAPRAWIONY (`isGarrisonEligibleUnit` użyte dla atakującego i typów obrońcy).
5. Typ najsilniejszego obrońcy po sile — ODDAL (uwaga). Tabela wejściowa nie zawiera typu; rozwiązanie wymaga nowego pomiaru w grze. Przybliżenie jawnie oznaczone; wnioski o (b) warunkowe.
6. Przeuogólnione wnioski — NAPRAWIONE w 30-obrona. UWAGA: `10-operator-claude.md` (linie 50–51) nadal zawiera stare, zbyt ogólne zdanie „z najsłabszym zwykle >50%, z najsilniejszym <50%” i brak próby live (linia 66); jest zastąpiony przez `30-obrona-claude.md`. Do cytowania wyłącznie 30-obrona.
7. Numery linii — NAPRAWIONE (sekcja „Odwołania do kodu”, zweryfikowane).

## TESTY
Powtórzenie narzędzia: wynik identyczny (patrz wyżej). Kryterium binarne dispatchu: tabela ziarno×dekada×profil z surowymi danymi gzip — SPEŁNIONE; definicja siły atakującej i funkcja walki z numerami linii — SPEŁNIONE; zero zmian gra/src i gra/data — SPEŁNIONE; kontrola live — NIE ZMIERZONO z udokumentowaną próbą (dopuszczone).

## Wniosek słowami gry (do Q60; warunkowy)
Bez muru i terenu oba garnizony dają zwykle szansę >50% (reguła „najsłabsza” zmienia wynik w 0–6% miast-tur, wyjątek 1337 t51–60: 25%, n=44). Przy murze 400% lub górskim terenie i sile ataku równej najsilniejszej jednostce w mieście najsłabszy garnizon daje >50% w 53–98% miast-tur, a najsilniejszy (przybliżony) w 0–2,3%. Przewaga reguły jest więc istotna tylko przy silnej obronie. Mur i teren konkretnych miast NIE ZMIERZONO, więc udziału takich miast nie znamy.

## BLOKADY
Brak blokad do zamknięcia tematu pomiarowego. Ograniczenia: live NIE ZMIERZONO; typ najsilniejszego garnizonu przybliżony; ziarno 4242 t51–60 NIE ZMIERZONO (tabela kończy się w t48); bonusy cywilizacji/miasta NIE UWZGLĘDNIONO.

## UWAGI-DLA-ORKIESTRATORA
- Zero zmian gry — nic do wdrożenia na ROBOCZĄ. Integracja = tylko dokumentacja/narzędzie (opcjonalnie).
- Aby domknąć ograniczenia 1 i 5 potrzebny byłby osobny temat z hookiem testowym lub zapisem typu najsilniejszej jednostki w pomiarze (poza obecną allowlistą) — decyzja orkiestratora, nie właściciela.
- Sprzątanie: usunięto `/tmp/fc-garr`; `gra/node_modules` w worktree FC do usunięcia po commicie.

RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora (dokumentacja) i pytanie Q60 przez turniej C-018.
DEPLOY/PUSH: NIE WYKONANO
