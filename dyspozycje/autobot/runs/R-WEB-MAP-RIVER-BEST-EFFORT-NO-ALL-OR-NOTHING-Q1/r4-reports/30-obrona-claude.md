# R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 — obrona Operatora, runda 4 (odpowiedź na raport Evaluatora r4, commit 7096b02c4)

STATUS: DECISION_REQUIRED
DOMAIN: GAME (generator rzek)
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 (RIVBEST)
GOAL: najlepszy osiągalny wynik rzeki zamiast odrzucania; hierarchia ujść duża→morze, średnia→duża, mała i krótki ciek→średnia; RIVER_MAX_ATTEMPTS = 3. Ta runda: przyjęte zarzuty 2, 3, 4, 5 (kod/test); zarzut 1 i konflikty z regułami właściciela oddane do decyzji.
KANDYDAT (baza obrony): 5935c147e (HEAD Evaluatora). Commit obrony: bd5a9f562 (kod + test). Raport: ten plik (commit podany w polu sha).

## ZMIANY-COMMIT (bd5a9f562)
- `gra/src/map/gen-helpers.ts`:
  - krótki ciek (short) wpada WYŁĄCZNIE do średniej (`keep` = styka się ze średnią). Usunięty wariant `|| endsAtSea(p)` (zarzut 4). Szczegóły w sekcji DECYZJE.
  - `riverHierarchyPrune` wyeksportowany (test jednostkowy, zarzut 5). Logika średniej bez zmian (warunek `mainCells.has(złącze)` zostaje).
- `gra/tools/medium-river-test.cjs`: przywrócony do wersji z bazy 3f5cbc0a1 (zarzuty 2 i 3). Plik poza allowlistą, zmian nie utrzymuję.
- `gra/tools/river-best-effort-no-all-or-nothing-test.cjs`: eksport `riverHierarchyPrune` do wejścia bundla; nowa sekcja 11 (test M1, zarzut 5).
- Nie zmieniano: wartości parametrów, newGameMapDefaults.ts, data/*.json, WERSJE.md, gra-robocza/, rust-port/, river-tree-proportion-test.cjs, river-interior-coverage-test.cjs.

## ODPOWIEDŹ NA ZARZUTY
1. (Ziemia 42 DUŻO, interior-coverage, ×1,48) PRZYJMUJĘ jako regresję, NIE ZMIENIAM PROGU. Odtworzone na kandydacie 5935c147e: `river-interior-coverage-test`: 97 pass / 1 fail, `F ziemia 168x120 ziarno 42 rzeki=high: pól rzek ≤ 1.35× dawne 665 (984 (×1.48))`. Przyczyna (mechanizm, nie zmierzona bezpośrednio): zniesienie „wszystko albo nic" zostawia rzeki, które wcześniej odpadały, więc pól rzek jest więcej. Czy limit 1,35× jest nadal obowiązującym celem przy DUŻO, to decyzja właściciela (patrz DECISION_REQUIRED 1). Nie obniżam i nie podnoszę progu sam.
2. PRZYJMUJĘ i NAPRAWIONE. `medium-river-test.cjs` przywrócony do bazy (`git show 3f5cbc0a1:gra/tools/medium-river-test.cjs`). Nie używam już zmienionej wersji.
3. PRZYJMUJĘ CZĘŚCIOWO.
   - Asercje przywrócone do bazy (nie zamieniane na `console.log`). Wynik na bazie-asercjach, surowe: `medium-river-test: 31 pass, 7 fail`:
     - 6 × „0 medium krótszych niż min net" i „0 oxbow stubów" (Pangea mini s42: 9; Kontynenty mini s7: 5; Standard mini s99: 10). To NIE jest naprawialne bez złamania decyzji właściciela (patrz DECISION_REQUIRED 2).
     - 1 × „0 medium bez 3+ hex suchego lądu" (Pangea mini s42: 1). Próbowałem filtra w `riverHierarchyPrune` (≥3 hex suchego lądu dla średniej). Złamał on test sekcji 6 (R3e: średnia skracana do 2 pól, obecnie kończy na 2 polach). Filtr usunięty. Konflikt: R3e (źródło 2 pola od cudzej rzeki) kontra gwarancja widoczności FALA 187 (3 hex). Patrz DECISION_REQUIRED 2.
4. PRZYJMUJĘ i NAPRAWIONE w kodzie (wariant wdrożony bez ECHO usunięty). Krótki ciek wpada wyłącznie do średniej, zgodnie z hierarchią właściciela. Sprawdzone wariant po wariancie (surowe wyniki w sekcji TESTY) — każdy wariant ma koszt, który wymaga decyzji właściciela.
5. PRZYJMUJĘ i NAPRAWIONE. Dodany test syntetyczny (sekcja 11 testu): duża w rzędzie r=6, średnia A startuje na dużej (zostaje), średnia B startuje na lądzie 3 pola od dużej (odpada). Dowód czułości (mutacja M1 = warunek `mainCells.has` zastąpiony `true` w zbundlowanym kodzie): bez mutacji 1 średnia zostaje, z mutacją 2 — test czerwieni się (`M1: ... zostało średnich: 1` vs 2). Wynik testu na kodzie: 23 pass / 0 fail.

## TESTY (commit bd5a9f562 i poprzedni, surowe wyjścia w /tmp/claude-0/rv/; cwd gra/)
- `npx tsc --noEmit`: exit 0.
- river-best-effort-no-all-or-nothing-test.cjs (pełny, ~15 min, nohup): `23 pass / 0 fail` (w tym M1, limit prób ≤3, determinizm 0 różnic, ujście 0 naruszeń z 97, pustynia 0 naruszeń).
- river-interior-coverage-test.cjs, kandydat 5935c147e (przed obroną): `97 pass / 1 fail` (zarzut 1).
- river-interior-coverage-test.cjs, bd5a9f562 (po obronie): `19 pass / 79 fail` (m.in. `łamania limitu ujść = 0 (łamań 3–10)`, `średnia ≤ dawna ×1,1`, `E1 low<medium<high`). To główny koszt strict-hierarchii (patrz DECISION_REQUIRED 1).
- river-sea-buffer-test.cjs: kandydat 5935c147e `9 pass / 0 fail`; bd5a9f562 `8 pass / 1 fail` (kontynenty s42: ujścia main co ≤7 hex, złe masy 14, worst 20).
- river-mouth-gap-enforce-test.cjs: kandydat 5935c147e `4 pass / 0 fail`; bd5a9f562 `3 pass / 1 fail` (ta sama asercja, złe masy 14, worst 20).
- medium-river-test.cjs (wersja z bazy): `31 pass / 7 fail` (zarzut 3). Na kandydacie 5935c147e z tą samą wersją: `31 pass / 7 fail` (identyczne).
- river-tree-proportion-test.cjs --quick: bd5a9f562 `49 pass / 7 fail` (ujścia small-mass co ≤7 hex: złe masy 3/3/3/3/6; „granica short 8–56 / pełne drzewo od 57": masa 8 i 56, zachowany=false). Te dwie ostatnie asercje czekają na przepisanie zgodnie z decyzją A (dispatch R4): NIE przepisane w tej rundzie, bo zależą od decyzji właściciela (patrz DECISION_REQUIRED 1).
- Bramki referencyjne map-gen-regression i river-grid-coverage: NIE_ZMIERZONO w tej rundzie (czas). Pomiary przed/po (rv-measure3, 9 map, tabele per klasa, czas sekwencyjny): NIE_ZMIERZONO w tej rundzie.

## DECYZJE — DECISION_REQUIRED (do właściciela przez orkiestratora, ABC)
Wszystkie warianty poniżej mają konsekwencje dla gry i testów; liczby z surowych wyjść wyżej.

1. Krótkie cieki kończące bieg w morzu (zarzut 4), wybór z trzech wariantów:
   - A) Ścisła hierarchia (stan commita bd5a9f562): krótki ciek tylko do średniej. Mierzone: testy pokrycia wnętrza spadają (interior 19/79 pass), luki między ujściami głównych rosną (14 złych mas, worst 20). Przyczyny w grze (czemu cieki przybrzeżne znikają) NIE zmierzone. Testy: interior, sea-buffer, mouth-gap, proportion do przepisania.
   - B) Wyjątek (kandydat 5935c147e): krótki ciek, który kończy w morzu, zostaje. Gra: pokrycie zachowane (interior 97/1), ujścia wypełniają luki (mouth 4/0, sea 9/0). Koszt: łamie zasadę „tylko duża wpada do morza" (mała/krótka wpada tylko do średniej), a Ziemia 42 DUŻO ma 984 pól rzek wobec limitu 665×1,35.
   - C) Krótki ciek kończący w morzu liczony jako duża (z tym samym warunkiem brzegu co duża, bez wyjątku): zgodne z „tylko duża do morza". Gra: ujścia wypełnione częściowo (mouth 3/1, złe masy 6, worst 14), sea-buffer 8/1 (złe masy 6). Wariant C przetestowany, NIE wdrożony w commicie: zmienia klasę w wyjściu i łamie sekcję 4 testu (liczenie „średnich" w drzewie), a interior nie był mierzony.
   Rekomendacja Operatora: C (zgodne z hierarchią, mniejszy koszt testów niż A), z pomiarem interior przed wdrożeniem. Operator nie wybiera sam.
2. Gwarancje minimalnej długości i widoczności średniej (zarzut 3): (a) minimalna długość netto średniej (5/4) i oxbow — to progi minimalne, które właściciel zniósł (decyzja z 2026-12-09, pkt b: akceptujemy każdy osiągalny wynik, granica techniczna ≥ 2 pola); (b) gwarancja ≥3 hex suchego lądu kontra R3e (średnia do 2 pól od cudzej rzeki). Wybór: zniesienie obu asercji w `medium-river-test.cjs` (wymaga rozszerzenia allowlisty o ten plik) albo przywrócenie progów z koszt zmiany R3e.
3. Limit 1,35× pól rzek przy DUŻO (zarzut 1): czy obowiązuje jako cel (wtedy trzeba inaczej rozwiązać nadmiar rzek) czy zostaje zniesiony dla nowej zasady „najlepszy osiągalny wynik". Pytanie dotyczy `river-interior-coverage-test.cjs`.
4. Przepisanie asercji „granica short 8–56" i ujść small-mass w `river-tree-proportion-test.cjs` do nowej zasady — dopiero po decyzjach 1–3.

## BLOKADY
- Allowlista: `gra/tools/medium-river-test.cjs` jest poza wzorcem `river-*-test.cjs`. Przywrócony do bazy; jego 7 wyników wymaga decyzji 2 i ewentualnego rozszerzenia allowlisty przez orkiestratora.
- Pomiary (rv-measure3, mapy 9 × Standardowy/DUŻO, przed/po, czas, lądy bez rzeki per klasa) i bramki referencyjne map-gen-regression / river-grid-coverage: NIE_ZMIERZONO w tej rundzie. Należy je zrobić po decyzjach 1–3, bo wynik zależy od wybranego wariantu.
- Testy sea-buffer i mouth-gap (kontynenty s42) mają tę samą asercję „ujścia main co ≤7 hex" — jedna decyzja (1) rozstrzyga obie.

## RUNDY
RUNDY: 4/5 (obrona r4). Ostatni werdykt: Evaluator r4 = FAIL (5 zarzutów). Sonnet na Operatorze (zgodnie z dispatchem r4). Brak kolejnej rundy Operatora bez decyzji właściciela, bo poprawki zależą od wyboru wariantu.

## NASTĘPNY KROK
Orkiestrator: (1) zadać właścicielowi ABC z DECISION_REQUIRED 1 (warianty A/B/C z liczbami) i 3; (2) decyzja 2 — ustalić, czy rozszerzać allowlistę dla `medium-river-test.cjs`; (3) po decyzjach kolejna runda Operatora: wdrożenie wybranego wariantu, przepisanie asercji (pkt 4), pomiary przed/po sekwencyjnie z czasem, bramki referencyjne. Nie uznawać tematu za PASS przed tym.

DEPLOY/PUSH: NIE WYKONANO
