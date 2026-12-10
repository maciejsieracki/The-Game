STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; gra/ bez zmian)
TEMAT: R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1
GOAL: obrona po raporcie Evaluatora (7591296f3) dla kandydata 12e5e5eb4 (baza 12af28608): odpowiedź na 5 zarzutów; bez zmian gra/.
ZMIANY/COMMIT: tylko runs/<ID>/pomiary/p2-source-proof.sh (dowód z kodu, git show) i ten raport. Żadnych pomiarów live nie dodano w tej rundzie.
TESTY: bash pomiary/p2-source-proof.sh (wynik poniżej, z surowego wyjścia).

## Odpowiedzi na zarzuty

### Zarzut 1 (P2 nie rozróżnia bazy od kandydata; lambda przepisana ręcznie) - PRZYJMUJĘ W CZĘŚCI, z dowodem
- Lambda w harnessie jest odtworzeniem 1:1 wyrażenia z bazy, nie kopią z pamięci: `git show 12af28608:gra/src/main.ts` linia 3931 ma `g.ilosc != null ? g.label + ' ×' + g.ilosc : g.label` (identyczne z `formatTradeGoodDisplayLabel`, linia 140-141 diplomacy-goods.ts).
- Wniosek: ×0 dla Soli i Żelaza NIE jest zmianą kandydata. Baza już daje „Sól ×0” i „Żelazo ×0”. Poprzednia tabela P2 zawiera te wiersze poprawnie, ale nie wolno ich przypisywać kandydatowi.
- Różnica listy ofert między bazą a kandydatem wynika z modułów danych (`tradableGoodsForOwner` z różnych wersji plików), nie z lambdy: baza „Ruda_zelaza ×2”, kandydat „Ruda żelaza ×2” i osobna pozycja „Ruda cyny”. Harness ładował moduły każdej gałęzi z jej własnych plików.
- „Polarny”: w bazie lokalna mapa `terrainNames` w main.ts (linia 16789) ma `polarny: 'Śnieg'`. Kandydat tej mapy nie ma (grep = 0) i używa `TEREN_LABEL_PL` (tabela w terrain-names.ts: `'Polarny'`). Pozostałe 7 wpisów lokalnej mapy jest identycznych z tabelą. Zmiana widoczna dla gracza: podpowiedź ruchu „Śnieg” → „Polarny”. Zmierzone kodem, NIE zmierzone na żywo w tooltipie.

### Zarzut 2 (P2 nie jest renderem panelu gry) - PRZYJMUJĘ
- Brak żywej listy ofert w oknie negocjacji. Potwierdzone przez `pomiary/p2-live-probe-cand.json`: w mapie `?playtest=mapa` gracz nie ma surowców, lista jest pusta. Brak haka ustawiającego zasoby (zakaz zmian w gra/ dla tego tematu).
- Status: NIE ZMIERZONO (lista ofert w oknie negocjacji, karta umowy na żywo, „(hex.zloze=sol)”, „Płytkie morze” jako tooltip). Nie naprawiane w tej rundzie.

### Zarzut 3 (P3 nie dotyka zmienionego kodu) - PRZYJMUJĘ
- Hak wstrzykuje wyłącznie drewno/kamień. Zapis/wczytanie z ofertą `ruda_zelaza` i legacy kluczem `ruda` NIE ZMIERZONO. Wynik p3 (base=cand, loadError null, 0 pageerror) jest dowodem tylko dla drewna/kamienia, nie dla RUDASPLIT.
- Uwaga przedistniejąca: po wczytaniu ilość 2→50 w obu wariantach (nie jest regresją kandydata).

### Zarzut 4 (maksymalne ustawienia nieodnotowane dla P2/P3) - PRZYJMUJĘ
- P2 i P3 działały na domyślnym `?playtest=mapa`. Nie ustawiono trudności AI „Trudny”, dyplomacji „trudna”, 8 cywilizacji, suwaka Pracy 100%. NIE ZMIERZONO na maksimum.
- Uzasadnienie merytoryczne (nie pomiar): harness P2 czyta etykiety z modułów danych i formatera, bez AI i bez suwaków. Ten argument nie jest zmierzony w grze i nie zastępuje pomiaru na maksimum.

### Zarzut 5 (tsc: 1 błąd TS2488 w eventViewport.ts) - ODRZUCAM Z DOWODEM
- Dowód 1: `git diff --stat 12af28608 12e5e5eb4 -- gra/src/ui/eventViewport.ts` jest pusty (sekcja 3 poniżej), czyli plik nietknięty przez kandydata.
- Dowód 2: Evaluator podał, że `npx tsc --noEmit` na 12af28608 daje ten sam jeden błąd. Nie uruchamiałem tsc ponownie (brak `gra/node_modules` w worktree; uruchomienie wymagałoby instalacji zależności, poza zakresem tej rundy).
- Status: błąd przedistniejący; nie regresja kandydata. Wpis „0 błędów” z dispatchu jest nieprawdziwy dla obu gałęzi.

## Wynik p2-source-proof.sh (surowe wyjście)
```
== 1. Lista ofert: wyrazenie w main.ts (ilosc xN, takze x0)
-- baza:
3931:        .map(g => ({ id: g.key, label: g.ilosc != null ? g.label + ' ×' + g.ilosc : g.label }));
-- kandydat:
3936:          label: priceableGoodOptionLabel(g),
-- formatTradeGoodDisplayLabel (kandydat, ta sama logika):
140:export function formatTradeGoodDisplayLabel(g: TradeGoodEntry): string {
141-  return g.ilosc != null ? g.label + ' ×' + g.ilosc : g.label;
142-}
== 2. Teren w podpowiedzi ruchu: lokalna mapa w bazie vs TEREN_LABEL_PL
-- baza (lokalna mapa terrainNames):
16789:          pustynia: 'Pustynia', polarny: 'Śnieg', plytkie_morze: 'Płytkie morze', morze: 'Morze',
-- kandydat (liczba wystapien wpisu Snieg w main.ts):
0
-- TEREN_LABEL_PL.polarny (kandydat):
34:  { id: TerenBazowy.Polarny,      labelPl: 'Polarny',       asciiKey: 'Polarny',  dataLabel: 'Polarny',  movementAliases: ['Polarny', 'polarny'] },
== 3. eventViewport.ts (tsc TS2488) - zmiany wzgledem bazy
(pusty = plik nietkniety)
```

## TESTY
Brak nowych pomiarów. Dowody z kodu (git show, grep) jak wyżej. gra/ nietknięte.

## WERDYKT
Bez zmiany wyniku: zmiana kandydata w etykietach to „Ruda żelaza”/„Ruda cyny” (dane modułów) oraz „Śnieg” → „Polarny” w podpowiedzi ruchu (kod). ×0 nie jest zmianą kandydata. Listy ofert, karty umowy na żywo, P3 dla rudy i maksimum ustawień pozostają NIE ZMIERZONO.

## BLOKADY
Brak blokad procesu. Luki pomiarowe jak wyżej (NIE ZMIERZONO) wymagają haka testowego w gra/ — osobny temat, decyzja orkiestratora.

## RUNDY
Obrona po rundzie 5/5 Evaluatora (zarzuty przyjęte/odrzucone jak wyżej).

## UWAGI-DLA-ORKIESTRATORA
- Raport 10-operator-claude.md z r5 zawiera wiersze „Sól ×0” i „Żelazo ×0” w kolumnie kandydata jako efekt kandydata; korekta jak wyżej (nie jest zmianą).
- Jeśli orkiestrator chce dowodu na żywo dla P2/P3 — potrzebny hak ustawiający surowce i ofertę rudy żelaza (zmiana gra/, osobny temat).

## NASTĘPNY KROK
Evaluator (weryfikacja obrony).

DEPLOY/PUSH: NIE WYKONANO
