# 10-operator-claude — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (runda 2/5, uzupełnienie pomiarów)

Runda 1 (kod `41858759e`, raport w historii commitów tej gałęzi) pozostaje bez zmian. Ta runda NIE zmienia kodu gry: kandydatem jest `8063aa973` (obrona r1), na którym wykonano pomiary. Bazą porównawczą jest `4aadd3f01` (origin/main, bez wariantu B).

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: Wariant B (krótkie rzeki do morza na lądach od 8 pól, poza hierarchią 1:4:16) z uzupełnionymi pomiarami: czas generowania, zgodność zapisów, testy bramek. Limit 7 pól nie jest osłabiany.
ZMIANY-COMMIT: brak zmian w `gra/` w tej rundzie. Commit zawiera tylko ten raport (`dyspozycje/autobot/runs/R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1/10-operator-claude.md`). Kod = `8063aa973`.
DEPLOY/PUSH: NIE WYKONANO

## 1. Czas generowania (pomiar 1)

Procedura: każde generowanie w osobnym procesie Node (`generateMap`, gęstość rzek `rivers: high` = najwyższy tier, pozostałe `medium`), naprzemiennie base / kandydat (base, kand, base, kand, ...), sekwencyjnie, 5 powtórzeń na mapę. Liczby z surowego wyjścia (`results.jsonl`), czas = `Date.now()` wokół `generateMap`. Agregacja: mediana, min, max, odchylenie standardowe (próbkowe).

Obciążenie maszyny: 4 rdzenie; loadavg w trakcie pomiarów 3,5–5,9 (inne workflowy działały równolegle, m.in. drugi proces `map-gen-regression-test`). Pomiar NIE jest na czystej maszynie.

| mapa | ziarno | lądy | base mediana ms (min–max, sd) | kand mediana ms (min–max, sd) | różnica |
|---|---|---|---|---|---|
| 84x60 kontynenty | s1 | lf 0,30 | 10085 (9048–11049, sd 782) | 8767 (8697–9054, sd 143) | −13,1% |
| 84x60 kontynenty | s7 | lf 0,30 | 9132 (9033–9877, sd 346) | 7120 (6431–7897, sd 522) | −22,0% |
| 84x60 kontynenty | s42 | lf 0,30 | 10020 (9493–10659, sd 481) | 8938 (8560–9434, sd 399) | −10,8% |
| 84x60 pangea | s7 | lf 0,35 | 4057 (3181–4611, sd 535) | 10802 (10379–11915, sd 720) | +166,3% |
| 168x120 kontynenty | s42 | lf 0,30 | 114617 (110793–118661, sd 3178) | 72695 (67410–77720, sd 4257) | −36,6% |
| 168x120 ziemia | s7 | lf 0,30 (założenie) | 56258 (53575–58972, sd 2444) | 54883 (51910–59162, sd 2821) | −2,4% |
| 168x120 pangea | s7 | lf 0,35 | 25134 (21085–29244, sd 3039) | 55187 (50934–56997, sd 2868) | +119,6% |

Uwagi do tabeli:
- Dispatch wymienia 6 map, lista ma 7 (4 × 84x60 + 3 × 168x120). Zmierzono wszystkie 7.
- `landFraction` dla 84x60 i Ziemi nie był podany w dispatchu. Przyjęto wartości z testu bramki (0,30 kontynenty, 0,35 pangea) i 0,30 dla Ziemi. Założenie.
- Base 168x120 kontynenty wyszedł 114 s, a w rundzie 1 był ok. 52 s. To potwierdza wpływ obciążenia maszyny; bezwzględne czasy z tej sesji nie są porównywalne z rundą 1.
- Pangea daje w tej rundzie spójnie wyższy czas dla kandydata (zakresy powtórzeń się nie nakładają, w obu rozmiarach). Kontynenty i Ziemia nie pokazują kosztu. Wynik dla pangei jest sprzeczny z rundą 1 (tam kandydat był szybszy: 37,7 s vs 51,6 s, 168x120). Stąd werdykt: patrz niżej.
- Przyczyna różnicy dla pangei jest strukturalna, nie szumowa: kandydat rysuje więcej heksów rzek (sekcja 2): pangea s7 84x60 — base 454, kand 1055.

Werdykt czasu (kryterium ≤ +20% / > +20% / NIE_ZMIERZONO):
- Kontynenty 84x60 (s1, s7, s42) i 168x120 s42 oraz Ziemia s7: ≤ +20% (w tym pomiarze kandydat szybszy lub równy). Wiarygodność: ograniczona obciążeniem.
- Pangea 84x60 s7 i 168x120 s7: > +20% w tym pomiarze (+166% / +120%). Sprzeczne z rundą 1, więc NIE_ZMIERZONO jako stabilna liczba. Jako kierunek: kandydat generuje więcej rzek na pangei, czas rośnie. Potrzebny pomiar na nieobciążonej maszynie.

## 2. Zgodność zapisów (pomiar 3)

Kod (`gra/src/game/save.ts`, `gra/src/game/load-map-source.ts`, `gra/src/main.ts`):
- Zapis ZAWSZE zawiera pełną siatkę heksów: `main.ts:43223` wywołuje `mapSnapshot: serializeMapForSave(map)`. Pole to jest opcjonalne tylko dla starych zapisów.
- Wczytanie: gdy `mapSnapshot` jest poprawny (`isValidMapSnapshot`), `loadMapForSave` buduje mapę wprost z zapisu i NIE wywołuje generatora. Mapa po wczytaniu jest identyczna z tą z chwili zapisu, niezależnie od wersji generatora. Dla nowych zapisów zmiana generatora nie ma wpływu.
- Stare zapisy bez `mapSnapshot` (sprzed tej zmiany): wczytanie REGENERUJE mapę z `seed`. Wtedy wynik zależy od wersji generatora.

Zmierzone (ten sam seed, identyczność rzek = zbiór heksów z `rzeka.obecna`, sha1 z posortowanych kluczy; każdy wynik powtórzony dwukrotnie):

| mapa | base: heksy rzek (sha1) | kand: heksy rzek (sha1) | wynik |
|---|---|---|---|
| 84x60 pangea s7 | 454 (37149b02f6ea) | 1055 (cee0c9f1a24b) | RÓŻNE |
| 84x60 kontynenty s7 | 1134 (9a0512ddc377) | 776 (59f1cbd3c9f9) | RÓŻNE |

Determinizm kandydata: dwa generowania tego samego seeda dają identyczne skróty (pangea s7: `cee0c9f1a24b` ×2; kontynenty s7: `59f1cbd3c9f9` ×2). Mapa jest deterministyczna.

Skutek dla gracza:
- Zapisy z `mapSnapshot` (obecne zapisy) wczytują się bez zmian.
- Stare zapisy bez `mapSnapshot` po wczytaniu pokażą INNĄ sieć rzek niż ta, przy której były grane (rzeki zmienione przez Q40=C i wariant B). Teren (poza rzekami) nie był porównywany. Dotyczy tylko zapisów sprzed wprowadzenia `mapSnapshot`.
- Pełnego testu „zapis na bazie → wczytanie na kandydacie" w grze NIE wykonano (NIE_ZMIERZONO w żywej grze). Wnioski oparte na kodzie i na porównaniu generatora.

## 3. Bramki (surowe wyniki w tej rundzie)

- `npx tsc --noEmit`: exit 0.
- `node tools/logic-test.cjs`: `LOGIC OK (213/213)`.
- `node tools/river-tree-proportion-test.cjs --quick`: `68 pass / 0 fail`.
- `node tools/river-coast-streams-q47b-test.cjs`: `river-coast-streams-q47b-test: 8 pass, 0 fail`.
- `node tools/river-mouth-gap-enforce-test.cjs` (168x120): `2 pass, 2 fail` (CZERWONY, bez osłabienia). Zgodnie z rundą 1: kontynenty s42 — masy 2005 pól (odstęp 8) i 1011 pól (odstęp 13); pangea s7 — masa 7056 pól (odstęp 13). Limit 7 pól NIE jest spełniony na tych trzech lądach.
- `node tools/map-gen-regression-test.cjs` (kandydat): NIE ZAKOŃCZONO. Przekroczono 580 s w pierwszym planie (rc=124) na obciążonej maszynie. Wyjście częściowe: tylko 3 linie czasów `mapGen ms` (tiery pomiarowe), bez linii PASS/FAIL. Na bazie NIE_ZMIERZONO (nie uruchomiono). Pełny przebieg wymaga osobnej, dłuższej sesji.
- Test „wyłączony wariant B": w rundzie 1 wynik F zielony (0 dodatkowych rzek na lądach 57+). Nie powtarzano.

## 4. Diagnostyka przyczyny reszty luk (opcjonalne, pkt 4)

NIE_ZMIERZONO. Wariant diagnostyczny bez halo drzew głównych nie został zbudowany w tej rundzie (budżet czasu, obciążenie maszyny). Przyczyna pozostałych luk 8 i 13 nadal nieustalona.

## 5. Nowy test mutacyjny (pkt 5)

NIE WYKONANO. Zarzut 4 z obrony r1 (mutacja M-B: brak sprawdzenia „koniec na morzu" po przycięciu) pozostaje otwarty.

## BLOKADY

1. Limit odstępu ujść 7 pól nadal NIE spełniony: 3 lądy (168x120: kontynenty s42 — 2005 i 1011 pól; pangea s7 — 7056 pól). Przyczyna nieustalona.
2. Stabilny pomiar czasu dla pangei NIE jest możliwy na tej maszynie (obciążenie); wynik sprzeczny z rundą 1. Potrzebny pomiar na czystej maszynie.
3. Test regresji mapy (`map-gen-regression-test`) nie zakończył się w jednym przebiegu. Do uruchomienia osobno.
4. Zgodność zapisów: potwierdzona w kodzie i w porównaniu generatora; brak testu żywej gry.

## RUNDY

2/5 (operator, na kandydacie `8063aa973`). Runda 1: operator PASS-WITH-NOTES, obrona r1 PASS-WITH-NOTES (raporty na gałęzi dispatchów, katalog runs/R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1/).

## NASTĘPNY KROK

Evaluator (SONNET) i Final Control (SONNET) na tym raporcie i na `8063aa973`. Decyzja właściciela (poza tą rundą): czy przyjąć residualne odstępy 8–13 (opcja A z FAKTY) i wpływ na stare zapisy bez `mapSnapshot`. Zanim wdrożenie: pomiar czasu pangei na czystej maszynie i pełny przebieg `map-gen-regression-test`.

## UWAGI-DLA-ORKIESTRATORA

- Dispatch mówi „6 map", lista ma 7. Zmierzono 7.
- `landFraction` dla 84x60 i Ziemi zgadnięty (0,30 / 0,35), patrz sekcja 1.
- Pomiary wykonano przy `rivers: high` (najwyższy tier), zgodnie z zasadą testowania. Maksimum `rivers` jest tu tierem `high`, a nie wartością liczbową.
- Ryzyko: `timegen`, `hashgen` i skrypty pomiarowe leżą w katalogu roboczym sesji poza repo (nie w commicie).
- Przy `timeout` w pierwszym planie jedna seria pomiarów przeszła w tło (automatycznie) i została dokończona bez równoległego duplikatu.
