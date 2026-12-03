# 10-operator-claude — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (runda 3/5; decyzje Q53=A, Q54=A)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: Zawęzić pas ochronny wokół dużych rzek (halo) do samego pola rzeki głównej (Q53=A), zachowując limit 7 pól między ujściami bez osłabiania; czas generowania zaakceptowany i raportowany, nie bramkowany (Q54=A).
ZMIANY-COMMIT: Kod wyjściowy = 8063aa973 (r2). Zmiany: `gra/src/map/gen-helpers.ts` (blok Q47=B: blokada tylko pól drzew main/medium/tributary; usunięte sąsiedztwo tych pól), `gra/tools/river-coast-streams-q47b-test.cjs` (asercja C przepisana na pole drzewa; nowa asercja C2 dowodząca, że sąsiedztwo jest dozwolone). Plus ten raport. Commit: patrz SHA w polu sha wyniku.
DEPLOY/PUSH: NIE WYKONANO

## Co zmieniono w generatorze
- Przed: `treeHalo` = pola drzew + ich 6 sąsiadów; krótka rzeka odrzucana, gdy dotknie czegokolwiek z tego zbioru.
- Po: `treeHalo` = same pola drzew (main/medium/tributary). Sąsiedztwo nie jest blokowane. Hierarchia 1:4:16, limit 7 i determinizm nietknięte.
- Założenie (Luka rozstrzygnięta przez Operatora): „pole rzeki głównej” z decyzji Q53=A odczytano jako pola wszystkich drzew (main, medium, tributary), tak jak dotychczasowy zbiór blokad. Gdyby właściciel miał na myśli wyłącznie `main`, zmiana jest jednolinijkowa (filtr `kind !== 'main'`), do rozstrzygnięcia w FC.

## Pomiar odstępów ujść (limit 7 pól), przed = r2 (8063aa973), po = r3
Narzędzie: `gra/tools/river-q47b-measure.cjs`, tryb B wymuszony, rivers=high, jeden przebieg na mapę (ziarno, typ, landFraction jak w dispatchu; Ziemia landFraction 0,30 — założenie). Liczby z surowego wyjścia.

| mapa | ziarno | odstęp największy przed → po | lądy >7 przed → po | rzeki przed → po | pokrycie przed → po | lądy bez rzeki po |
|---|---|---|---|---|---|---|
| 84x60 kontynenty | s1 | 7 → 7 | 0 → 0 | 56 → 56 | 0,549 → 0,549 | 0 |
| 84x60 kontynenty | s7 | 10 → 7 | 3 → 0 | 135 → 118 | 0,780 → 0,780 | 0 |
| 84x60 kontynenty | s42 | 14 → 7 | 2 → 0 | 127 → 100 | 0,831 → 0,771 | 0 |
| 84x60 kontynenty | s99 | 7 → 7 | 0 → 0 | 56 → 56 | 0,655 → 0,644 | 1 → 1 |
| 84x60 kontynenty | s2026 | 8 → 7 | 1 → 0 | 64 → 55 | 0,636 → 0,614 | 0 |
| 84x60 pangea | s7 | 15 → 7 | 1 → 0 | 170 → 168 | 0,841 → 0,826 | 0 |
| 168x120 kontynenty | s42 | 16 → 7 | 1 → 0 | 425 → 401 | 0,802 → 0,778 | 0 |
| 168x120 Ziemia | s7 | 16 → 7 | 2 → 0 | 148 → 101 | 0,846 → 0,673 | 0 |
| 168x120 pangea | s7 | 15 → 7 | 1 → 0 | 565 → 548 | 0,846 → 0,814 | 0 |

(„lądy >7” = lądy z odstępem ujść większym niż 7; po zmianie 0 na wszystkich ośmiu mapach. Pokrycie = udział bloków 6x6 z lądem, w których leży rzeka.)

Uwaga o pokryciu: na Ziemi s7 pokrycie spadło z 0,846 do 0,673 — najwyraźniejszy koszt zmiany. Pozostałe mapy: spadek 0–5 punktów procentowych lub bez zmian.

Dodatkowe krótkie rzeki na lądach 57+ (liczba przed → po, w tym samym pomiarze): 84x60 s42 48 → 21; 168x120 kontynenty s42 101 → 77; 168x120 Ziemia s7 81 → 34; 168x120 pangea s7 35 → 18.

## Czas generowania (NIE bramka wg Q54=A)
Maszyna: loadavg 7,8–8,2 w trakcie pomiaru (zajęta przez równoległe workflowy); wynik orientacyjny, z dużym rozrzutem.
- 84x60 kontynenty s42, 3 powtórzenia, sekwencyjnie: przed mediana 7367 ms (7244–8367), po 6900 ms (6720–8235) — różnica −6%.
- 84x60 pangea s7, 3 powtórzenia: przed 10526 ms (9393–12193), po 8758 ms (8016–9235) — różnica −17%.
- Pomiary 168x120 (jedno powtórzenie): kontynenty s42 79,6 s → 75,0 s; Ziemia s7 52,6 s → 51,3 s; pangea s7 51,7 s → 49,4 s.
- Wniosek: w tej sesji brak wzrostu czasu; różnice mieszczą się w rozrzucie obciążonej maszyny. NIE ZMIERZONO na czystej maszynie.

## Testy (wyniki z surowego wyjścia)
- `tsc --noEmit` (gra/): exit 0.
- `river-coast-streams-q47b-test.cjs`: 9 pass / 0 fail (A, B×3, C, C2, D, E determinizm, F).
- Mutacja M-C (wyłączona blokada pól drzew w kodzie): test nadal zielony (8/8 bez C2) — asercja C jest w praktyce pokryta przez wspólny zbiór `occupied` (pola drzew są już zajęte w `blockRiverKeys`). Dowód mutacyjny C nie jest rozdzielający; C jest utrzymana jako asercja regresji, nie jako osobny dowód.
- Mutacja M-S (stara reguła sąsiedztwa, kod 8063aa973 z nowym testem): C2 czerwona (1 fail) — dowód, że C2 odróżnia regułę starą od nowej.
- `river-tree-proportion-test.cjs --quick`: 68 pass / 0 fail (w tym mutacja czerwona stary generator).
- `river-mouth-gap-enforce-test.cjs`: 4 pass / 0 fail — zielony także na 168x120 (odstęp 7 na kontynentach i pangei). Test NIE został osłabiony.
- Determinizm (E): zielony.

## Nie wykonano / NIE_ZMIERZONO
- `map-gen-regression-test`: NIE ZMIERZONO. Dispatch wymaga uruchomienia w tle (nohup); zasada procesowa tej rundy zakazuje run_in_background, a pełny przebieg nie mieści się w pojedynczych wywołaniach Bash. Sekcja „Sieć rzek + dopływy” (FAIL orphans/tribJunction w r2) nieporównana z bazą.
- Renderowanie Chromium i zrzuty PNG (do oceny czytelności): NIE ZMIERZONO (brak czasu w tej rundzie; wymaga osobnego buildu do /tmp).
- Testy logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power, river-sea-buffer: NIE ZMIERZONO w tej rundzie.
- Mutacja M-B (usunięcie limitu długości 2–8): NIE ZMIERZONO.
- Zgodność zapisów: bez zmian względem r2 (kod zapisu nietknięty w tej rundzie).
- Stare zapisy bez mapSnapshot dostają inną sieć rzek po zmianie generatora — skutek dla gracza opisany w r2, NIE naprawiany tutaj.

## Otwarte do decyzji (nie wdrażać przed FC i zgodą)
- Pokrycie Ziemi s7 spadło do 0,673 (z 0,846). To wymaga oceny przez FC i właściciela, czy jest akceptowalne przy limicie 7.
- Interpretacja „pola rzeki głównej” (wszystkie drzewa vs wyłącznie main) — patrz założenie wyżej.

## Ograniczenia pomiarów
- Jeden przebieg na mapę dla odstępów i pokrycia (jak w dispatchu r3); ziarna inne niż wymienione nie badane.
- Maksymalny poziom: rivers=high (najwyższy tier generatora); mapy 168x120 i 84x60 jak w dispatchu. Poziom trudności nie dotyczy generatora.

## Uwagi dla orkiestratora
- Raport zapisany w pliku `10-operator-claude.md` zgodnie z dispatchem r3 (nadpisuje raport rundy 1 w tym katalogu; historia w git).
- Sprzątanie: pliki tymczasowe w scratchpad (`before/`, `mut/`) usuwane po pomiarach; worktree nie zawiera artefaktów poza zmianami powyżej.

NASTĘPNY KROK: Evaluator (SONNET) — weryfikacja asercji C2 i mutacji M-S; FC — decyzja o interpretacji „pola rzeki głównej” i o pokryciu Ziemi s7.
RUNDY: 3/5
DEPLOY/PUSH: NIE WYKONANO
