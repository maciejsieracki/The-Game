# R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 — Evaluator (Claude), runda 4/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza)
TEMAT: R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1
GOAL: niezależna ocena kandydata 243532b6e021218342db6a5af7778df979e983d1 (baza 0381db023): czy ustalono gałąź planisty AI i werdykt binarny z dowodem.
ZMIANY-COMMIT: kandydat zmienia tylko 5 plików: runs/…/10-operator-claude-r4.md, runs/…/data/r4-scen-{4242,777}.json, gra/tools/ai-war-noattack-diag-live.cjs, gra/tools/ai-war-noattack-r4-patch-bundle.cjs. `git diff --name-only 0381db0..243532b` — wszystko w allowliście; zero zmian gra/src, gra/data, main.ts. Brak osłabionych testów (żaden test nie ruszony).

## TESTY (własne, checkout 243532b6e, npm ci --ignore-scripts)
tsc --noEmit exit 0; logic-test LOGIC OK (213/213); tech-tree-test 20 pass/0 fail; research-test PASSED 33/FAILED 0; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6 pass/0 fail; ai-test 297 passed/0 failed. Zgodne z raportem Operatora.
Mutacja: nie dotyczy (kandydat nie dodaje testów dowodowych ani zmiany kodu gry).
Weryfikacja dowodu: przeczytałem kod (ai.ts:4257-4261 `if (appendAiGeneralCampaignOrders(...)) return commands;` PRZED krokiem 4; ai.ts:5600 `aiCanEngageOwner`; ai.ts:5617-5631 pętla recruiting/gathering z `move` bez targetCityId; ai.ts:5635-5640 `endTurn` + `return true`; ai.ts:4736-4750 gałąź adjacentEnemyCity) i przeliczyłem data/r4-scen-*.json: 4242 T3–T8 camp recruiting (T3–T4) / gathering (T5–T8), tgtOwner=0, jednostki civtest dist 1–2 od stolicy, core i final = `move` z tc=null, stos pushLog 202589 (pętla zbiórki); T4 jedyny `attack` z applyArmySeeksEnemyArmy; 777 camp=null, T3/T5 `move` z tc=city0, T6 capOwner=1 meCities=0. Liczby i linie zgodne z raportem.

## ZARZUTY
1. (10-operator-claude-r4.md §3, werdykt) Werdykt „ZAMIERZONE” ogłoszony mimo przyznanego „częstość NIE ZMIERZONA”; teza, że w grze naturalnej jednostki AI nie stoją przy pustej stolicy gracza w etapie zbiórki, nie ma pomiaru. Jedyna podstawa „zamierzone” to komentarz ai.ts:4257, nie decyzja właściciela. Rzetelny werdykt: „mechanizm zmierzony; błąd vs zamierzone NIEROZSTRZYGNIĘTE → pytanie ABC”. Nie przyjmować „zamierzone” bez ABC.
2. (dispatch r4 pkt 2) Kontrola parytetu „gracz wchodzi w puste miasto AI” NIE wykonana na żywo, choć dispatch dopuszczał hak ?civTest=1 w main.ts; parytet tylko z czytania kodu.
3. (dispatch r4 pkt 3) Niepełne uzupełnienie: 4242 T10–T12 niezmierzone (dane kończą się na T8, wiersz T9 pusty); brak naturalnej wojny AI↔gracz ≥20 tur (częstość zbiórki przy wrogim mieście w grze naturalnej niezmierzona; patrz zarzut 1).
4. (dispatch r4, build/poziom) Bundle z esbuild-toola z repo + patch tekstowy zamiast vite build z hakiem ?civTest=1; poziom „maksymalny” opisany jako „mapa Mała/9 rywali — maksimum wg harnessu” bez uzasadnienia i bez wprost użycia generals-max-level.cjs. Ryzyko niskie (haki odczytowe), odstępstwo nieuzasadnione.
5. (obserwacja) Dowód 4242 T4–T5 pokazuje realną lukę zachowania: podczas zbiórki jednostka AI w dystansie 1 od PUSTEJ stolicy gracza w stanie wojny odchodzi bez przejęcia (zbiórka blokuje krok 4/4b, ai.ts:4258). Kandydat ABC z UWAG operatora jest zasadny i powinien przejść turniej C-018 jako osobny temat.

## Czego NIE zarzucam
Allowlista spełniona; zero zmian logiki gry; bramki odtworzone zielone; hipoteza „AI przestaje atakować po T3” zasadnie obalona dla 777 (ataki T4, przejęcie T5, gameOver T6) i 4242 (atak T4, potem zbiórka/brak celu).

BLOKADY: brak. NIE ZMIERZONO: parytet gracz→puste miasto AI na żywo; 4242 T10–T12; naturalna wojna ≥20 tur.
RUNDY: ocena rundy 4/5.
NASTĘPNY KROK: Final Control; traktować jako diagnozę z otwartym kandydatem ABC (zarzut 5), nie jako „zamknięte zamierzone”.
DEPLOY/PUSH: NIE WYKONANO
