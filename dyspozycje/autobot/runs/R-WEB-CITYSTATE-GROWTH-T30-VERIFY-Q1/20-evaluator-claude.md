# R-WEB-CITYSTATE-GROWTH-T30-VERIFY-Q1 — raport Evaluatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; bez zmian w gra/src)
TEMAT: R-WEB-CITYSTATE-GROWTH-T30-VERIFY-Q1
GOAL: niezależna ocena kandydata bfd310acf (baza dc4149b70): harness do T30, tabela 8/4 przebiegów, werdykt Egipt vs Grecy, presety.

## ZMIANY-COMMIT (sprawdzone)
`git diff --name-only dc4149b70..bfd310acf`: 3 skrypty gra/tools/egypt-growth-audit-{compare,patch,run}.cjs + runs/R-WEB-CITYSTATE-GROWTH-T30-VERIFY-Q1/{10-operator-claude.md, dane/*}. Wszystko w allowliście. gra/src, gra/data, WERSJE.md, gra-robocza, rust-port NIE ruszone. Żadnych testów osłabionych (nie zmieniano żadnego testu). Logika gry bez zmian.

## TESTY (własne odtworzenie)
- `npm ci --ignore-scripts` w gra/: OK. `npx tsc --noEmit`: exit 0, brak błędów.
- Bramki referencyjne (5) i testy tematu: nie dotyczą — brak zmian w gra/src (zmiany tylko w narzędziach .cjs). Nie uruchamiano.
- Build kopii z łatką `egypt-growth-audit-patch.cjs` (poza repo): `built in 14.86s`.
- Własny przebieg egipt/ziarno 1337 do T30 (harness kandydata, topup 300): DONE 30 snapshotów. Sumy populacji miast-państw „tego samego typu” per tura IDENTYCZNE z danymi Operatora (3/3 T1–T11, 3/6 T12, 3/8 T17, 3/11 T20, 3/12 T22, 2/8 od T26 do T30). Przebieg deterministyczny, dane odtwarzalne.
- `egypt-growth-audit-compare.cjs` na danych z repo: wyjście 1:1 jak `dane/compare.txt`.
- Mutacja własna: nie dotyczy (brak testów dowodowych; narzędzia pomiarowe). Zamiast tego odtworzenie przebiegu jak wyżej.
- Poziom maksymalny: ustawienia z settings w JSON (hard, csDifficulty hard, ration 6, praca 100%, koszty wysoki, barbarzyńcy trudny, kultura trudny, civTypesCount 14) — zgodne z dispatchem; cityStatesCount nie zmieniano (niejednoznaczne, jak zapisał Operator).

## ZARZUTY
1. Kryterium z GOAL (różnica ≤ ±1 albo ≤ 5%) NIE jest spełnione w danych: ziarno 1337, T11 3/6, T16 6/10, T30 8/12 (ROZNICA). Operator zamyka T30 „po korekcie” dopisując do sumy Egiptu miasto utracone w T26 (ręczna korekta spoza harnessu) — to nie jest pomiar wzrostu i nie powinno zamieniać werdyktu na OK. Poprawny werdykt: 1337 = NIE OK w T11–T19 i T26–T30 (surowo).
2. Dispatch: „jeśli różnica > 5% bez wyjaśnienia — kandydat BŁĘDU GRY: zdiagnozuj (plik:linia)”. Operator zostawił T11–T16 jako „NIE ZWERYFIKOWANO (położenie rywali)”. Z danych kandydata da się to rozstrzygnąć bez nowych przebiegów: w ziarnie 1337 światy Egipt/Grecy NIE są tą samą mapą dla rywali (T1: 28 vs 29 miast-państw łącznie; inne miasta/nazwy: Teby/Heliopolis/Abydos vs Sparta/Korynt/Teby), a procent wzrostu zależy od terenu (T7: 14,25 u wszystkich trzech egipskich vs 17,25/15,75/19,5 u greckich; racje 2 vs 2/3/2,5). Różnica T9–T16 to więc różnica terenu/stanowisk, nie asymetria reguły — Operator tego nie wykazał ani nie wskazał, że porównanie jest niekontrolowane. Brak własnej tezy poparty danymi = niedomknięta diagnoza.
3. Utrata miasta Heliopolis w T26 (egipt/1337) opisana jako „NIE ZWERYFIKOWANO”, choć dane wprost pokazują przejście ownerId 54 → -1, a grupa -1 rośnie z 2 miast/2 pop (T25) do 3/5 (T26) — czyli miasto przejęte przez ownera -1 (barbarzyńcy/bunt; trudni barbarzyńcy w ustawieniach). Nie jest to wzrost; należało to stwierdzić i wyłączyć T26–T30 z pomiaru wzrostu jawnie, zamiast „korekty” (zarzut 1).
4. Opis zjawiska „28 → 3 miasta-państwa między T7 a T8” jako „znikanie 25 miast” jest błędnym odczytem: w danych miasta CS obcych typów nie znikają, tylko są scalane w miasta pełnych cywilizacji (np. owner 1: 2 miasta w T7 → 4 miasta w T8; ownerzy 3,4 znikają). Operator raportuje to jako „NIE ZBADANO” kandydata na osobny temat; sensowniejsze: zmiana klasyfikacji/scalenie. Rywale „tego samego typu” (53,54,55) mają n=3 od T1 do końca, więc sam pomiar T1–T30 tej grupy nie jest dotknięty.
5. Ziarno 4242: gracz traci jedyne miasto w T22 (Grecy) / T23 (Egipt), dalsze tury to gra po eliminacji gracza (harness nie kończy gry). Tabela dla T25/T30 4242 jest formalnie poprawna dla CS, ale Operator słusznie to odnotował; werdykt T30 4242 (19/19) nie dowodzi neutralizacji w grze z żywym graczem. Przyczyna utraty miasta niezbadana (poza zakresem, do orkiestratora). Dodatkowo: stary pomiar FALI 956 (T16 9 vs 9) zgodny.
6. 8 przebiegów z dispatchu vs 4 wykonane: arytmetyka dispatchu (2×2=4) — Operator słusznie wykonał wszystkie kombinacje i to zapisał; brak zarzutu merytorycznego, tylko uwaga do orkiestratora.
7. Presety playtestu (zadanie 4): tylko odczyt kodu (main.ts), brak krótkiego pomiaru, o który prosił dispatch („odczyt kodu i krótki pomiar”). NIE ZMIERZONO — niespełnione w części pomiarowej. Odczyt kodu wygląda spójnie (nie sprawdzałem własnymi przebiegami presetów).
8. Raport wymienia plik `dane/compare-tabela.txt`, w repo jest `dane/compare.txt` (drobna niespójność nazwy). Dane ≈8 MB w repo — uwaga Operatora, bez zarzutu do allowlisty (runs/** dozwolone).

## Ocena globalna
Harness naprawiony poprawnie: 4/4 przebiegi do T30, 0 stalli, doładowanie skarbca jak MATRIX_TOPUP, klasyfikacja csOwner/civTypeId ze źródła prawdy silnika. Dane odtwarzalne (własny przebieg identyczny). Ziarno 4242: różnica ≤1 w T11/T16/T20/T25/T30 (0/0/0/1/0) — neutralizacja potwierdzona. Ziarno 1337: surowo różnice 3/4/1/0/4 w T11/T16/T20/T25/T30; część to teren/różne światy (zarzut 2), T30 to utrata miasta (zarzut 3). Brak kandydata błędu gry wskazanego linią kodu; werdykt dla 1337 wymaga jawnego sformułowania „NIE OK surowo, wyjaśnione terenem/utratą miasta, niedowiedzione kontrolowanym porównaniem”.

## BLOKADY
brak (INFRA: podpis commita — patrz commit)

## RUNDY
1/5 (Evaluator)

## NASTĘPNY KROK
Obrona Operatora / Final Control: rozstrzygnąć zarzuty 1–3 i 7 (przeformułować werdykt 1337 bez korekty ręcznej; opcjonalnie kontrolowane porównanie na tym samym terenie albo krótki pomiar presetu).

DEPLOY/PUSH: NIE WYKONANO
