# R-WEB-MAP-DENSITY-LABEL-DUZO-NORMALIZATION-Q1 — obrona Operatora (runda 1/5, odpowiedź na zarzuty Evaluatora f6b54c3f7)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-DENSITY-LABEL-DUZO-NORMALIZATION-Q1
GOAL: poprawna normalizacja etykiet PL (ż/ź/ś/ć/ń) w normQualityLabel; „Dużo" -> high (w tej rundzie kod gry bez zmian; zmiana tylko testu)
BAZA/KANDYDAT: 14083c0f161c6d3b900aa8c96dde3b250a5d1bff (origin/main a806667b2 + poprawka z rundy 1)

## Odpowiedzi na zarzuty

### Zarzut 1 (opis mutacji „zostaw tylko ż” w raporcie Operatora nieścisły) — PRZYJMUJĘ
Zmierzone ponownie na kandydacie przed dodaniem nowych asercji:
- „zostaw tylko ż” (`[żź]` -> `[ż]`): 20 PASS / 0 FAIL — NIE wykryte (zarzut potwierdzony).
- „zostaw tylko ź” (`[żź]` -> `[ź]`): 15 PASS / 5 FAIL — wykryte.
Raport 10-operator-claude.md (sekcja „Test czerwony → zielony i mutacja”) opisywał mutację błędnie; ten plik jest korektą. Usunięcie ż daje 15/5.

### Zarzut 2 (test nie wykrywa usunięcia gałęzi ś, ć, ń, ź) — PRZYJMUJĘ, poprawiono częściowo
Dodano do gra/tools/map-density-label-normalization-test.cjs trzy asercje na publicznym API z etykietami zawierającymi dany znak (nie tylko pasującymi do domyślnego tieru):
- `isLargeMapMenuLabel('Duźy') === true` (ź→z; bez gałęzi: 'duy' -> false)
- `qualityTierFromLabel('Niśka') === 'low'` (ś→s; bez gałęzi: 'nika' -> medium)
- `isLargeMapMenuLabel('Ogromńy') === true` (ń→n; bez gałęzi: 'ogromy' -> false)
Gałąź ć NIE da się sprawdzić przez publiczne API: żaden klucz tierów ani etykieta menu nie zawiera litery c (klucze: niska, wysoka, malo, duzo, duzy, ogromny, low, high). Źródła nie zmieniano tylko po to, by eksportować normQualityLabel (poza allowlistą). Gałąź ć pozostaje NIE POKRYTA — zapisane wprost.

### Zarzut 3 (bramki niepełne: newgame-adv-apply-btn i map-continents-rivers NIE ZMIERZONO; world-density 2 przedistniejące FAIL) — PRZYJMUJĘ jako notę
Zgodnie z zarzutem nie dotyczą logiki etykiet i nie są defektem kandydata. Nie ponawiano ich w tej rundzie (brak Playwright; map-continents-rivers przekracza limit 590 s). Stan: NIE ZMIERZONO, bez zmian względem 10-operator-claude.md.

## Zmiany w tej rundzie
- `gra/tools/map-density-label-normalization-test.cjs`: +3 asercje (Duźy, Niśka, Ogromńy). Brak zmian w `gra/src`, danych, progach ani istniejących testach.
- `dyspozycje/autobot/runs/R-WEB-MAP-DENSITY-LABEL-DUZO-NORMALIZATION-Q1/30-obrona-claude.md` (ten raport).

## TESTY (surowe wyniki, `node tools/map-density-label-normalization-test.cjs`)
Zielony (kandydat + nowe asercje): `Wynik: 23 PASS, 0 FAIL`.

Mutacje (każda na gra/src/map/newGameMapDefaults.ts; po każdej plik przywrócono z kopii, `cmp` OK):

| Mutacja | Wynik |
|---|---|
| M1 zostaw tylko ż (`[żź]` -> `[ż]`) | 22 PASS / 1 FAIL — wykryta (Duźy) |
| M2 zostaw tylko ź (`[żź]` -> `[ź]`) | 18 PASS / 5 FAIL — wykryta |
| M3 usuń ś (`replace(/ś/g, 's')`) | 22 PASS / 1 FAIL — wykryta (Niśka) |
| M4 usuń ń (`replace(/ń/g, 'n')`) | 22 PASS / 1 FAIL — wykryta (Ogromńy) |
| M5 usuń ć (`replace(/ć/g, 'c')`) | 23 PASS / 0 FAIL — NIE wykryta (patrz zarzut 2) |
| M6 usuń całą linię ż/ź (`[żź]`) | 17 PASS / 6 FAIL — wykryta |

Przywrócenie pliku źródłowego: `cmp` OK (identyczny z kandydatem 14083c0f1).

## Bramki
Kod gry bez zmian w tej rundzie; obowiązują wyniki z 10-operator-claude.md (tsc 0, logic 213/213, tech-tree 20/0, research 33/0, unit-replace 21/21, combat 6/6, unit-power 6/0, river-density 2/0, wiki-rules-text-guard 18 PASS/0 FAIL, newgame-defaults 62/0). Evaluator potwierdził je niezależnie (f6b54c3f7).

## Wpływ na gracza (bez zmian w ustaleniach)
BŁĄD GRY potwierdzony statycznie: newGameFlow.ts:2219–2226 -> worldGenerationPresetFromLabels -> densityTierFromLabel. Przed poprawką „Dużo” = medium. Wpływ na żywą mapę NIE ZMIERZONO.

## BLOKADY
- newgame-adv-apply-btn-test: NIE ZMIERZONO (brak przeglądarki Playwright; INFRA).
- map-continents-rivers-test: NIE ZMIERZONO (limit czasu).
- world-density-test: 2 przedistniejące FAIL (rzeki/pustynia), jak na bazie.
- Gałąź ć bez asercji (brak klucza z literą c w publicznym API).
- normPlMenuLabel bez ś/ć/ń: latentne, poza allowlistą, bez wpływu na obecne etykiety.

## RUNDY
2/5 (obrona, runda 1 Operatora; zarzuty przyjęte lub częściowo przyjęte, brak zarzutu blokującego).

## NASTĘPNY KROK
Evaluator (Sonnet): weryfikacja nowych asercji, mutacji M1–M6 i werdyktu; po PASS: Final Control.

DEPLOY/PUSH: NIE WYKONANO
