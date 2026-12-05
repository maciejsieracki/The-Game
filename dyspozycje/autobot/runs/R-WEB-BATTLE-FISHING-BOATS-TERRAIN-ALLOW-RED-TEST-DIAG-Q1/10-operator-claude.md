# R-WEB-BATTLE-FISHING-BOATS-TERRAIN-ALLOW-RED-TEST-DIAG-Q1 — raport Operatora, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w grze)
TEMAT: R-WEB-BATTLE-FISHING-BOATS-TERRAIN-ALLOW-RED-TEST-DIAG-Q1
GOAL: odtworzyć FAIL na origin/main, rozstrzygnąć BŁĄD GRY czy WADA TESTU, zmierzyć skutek dla gracza w ścieżce silnika, zaproponować minimalną naprawę.

## 1. Odtworzenie FAIL (baza a806667b2 = origin/main, FALA 962)

Komenda: `cd gra && node tools/oboz-lowiecki-las-znika-render-test.cjs` (po `npm ci --ignore-scripts`).
Wynik (surowe wyjście, log w /tmp/q1diag/render.log):

```
 FAIL  TERRAIN_ALLOW.lodzie_rybackie === {Wybrzeze, Morze} (rozlaczne z Wzgorza/Gory) -- "TerenBazowy.PlytkieMorze, TerenBazowy.Morze"
===== 26 PASS / 1 FAIL =====
```

Jedyny czerwony przypadek to ten sam, co w dispatchu (26 PASS / 1 FAIL). Pozostałe 26 asercji zielone.

## 2. Werdykt: WADA TESTU (nie błąd gry)

Przyczyna: test (gra/tools/oboz-lowiecki-las-znika-render-test.cjs:594) szuka tokena `Wybrzeze` w zbiorze `TERRAIN_ALLOW.lodzie_rybackie`. Ten token nie istnieje już w kodzie. Wartość enum `TerenBazowy.Wybrzeze` została zmieniona na `PlytkieMorze` (`'plytkie_morze'`) w ramach P-MAPGEN-PANGEA-OBRYS P4 (2026-09-03), o czym świadczy komentarz w gra/src/types/hex.ts:17–19. Test nie został za tym zmianą uaktualniony. Zbiór terenów się nie zmienił, zmieniła się tylko nazwa.

Tabela trzech źródeł (wykonana skryptem gra/tools/fishing-boats-terrain-allow-diag-q1.cjs; silnik wykonany przez bundel esbuild z gra/src/units/setup.ts `isWaterTerrain`):

| teren (wartość enum) | enum | dane terrain-improvements.json (`Wybrzeże, Morze`) | TERRAIN_ALLOW (improvement-build.ts:698) | test (`/Wybrzeze/` + `/Morze/`) | silnik isWaterTerrain (ścieżka qualifies, improvement-build.ts:1277–1278) |
|---|---|---|---|---|---|
| laka | Laka | nie | nie | nie | nie |
| rownina | Rownina | nie | nie | nie | nie |
| wzgorza | Wzgorza | nie | nie | nie | nie |
| gory | Gory | nie | nie | nie | nie |
| plytkie_morze | PlytkieMorze | tak (Wybrzeże) | tak | token `Wybrzeze` nieobecny (FAIL) | tak |
| morze | Morze | tak | tak | tak | tak |
| pustynia | Pustynia | nie | nie | nie | nie |
| polarny | Polarny | nie | nie | nie | nie |

Rozjazdy: silnik vs dane = brak; TERRAIN_ALLOW vs silnik = brak. Dane, silnik i TERRAIN_ALLOW zgadzają się co do zbioru {PlytkieMorze, Morze}. Rozjazd dotyczy wyłącznie nazwy w teście.

Uwaga pomocnicza: w silniku wpis `TERRAIN_ALLOW.lodzie_rybackie` nie jest czytany przez ścieżkę qualifies (przypadek `case 'lodzie_rybackie'` w 1277 nie korzysta z TERRAIN_ALLOW), a w 1345 gałąź `case 'lodzie_rybackie'` też woła `isWaterTerrain`. Wpis w TERRAIN_ALLOW jest więc martwy dla łodzi, zgodny z resztą danych tylko przypadkiem. Nie jest to błąd gry, ale warto mieć to na uwadze przy przyszłych zmianach.

Ślad w tekście: komentarz w test:588–591 i main.ts:18433 mówią „Wybrzeze/Morze” jako etykiety; to opis, nie warunek. `units/setup.ts:435` wyraźnie mówi, że klucze `Wybrzeze` zostają jako etykiety legacy. Nic w kodzie wykonywalnym nie porównuje z tokenem `Wybrzeze`.

## 3. Skutek dla gracza (ścieżka silnika)

Według silnika łodzie rybackie są budowalne na heksach `plytkie_morze` i `morze` w terytorium gracza (`inPlayerTerritory && isWaterTerrain`, improvement-build.ts:1277–1278), a nie na Wzgórzach, Górach, Łąkach, Równinach, Pustyni ani Polarnym. To jest zgodne z danymi (`teren: "Wybrzeże, Morze (ryby)"`). Gracz nie jest więc zablokowany ani nie dostaje nadmiarowej możliwości. Nie zmierzono w grze ruchu myszą ani w pełnej partii; pomiar dotyczy kwalifikacji terenowej z bundla silnika.

## 4. Propozycja minimalnej naprawy (r2, po akceptacji orkiestratora)

Zmiana tylko w teście (gra/tools/oboz-lowiecki-las-znika-render-test.cjs:594): zastąpić `/Wybrzeze/` przez `/PlytkieMorze/` (i ewentualnie opisać w komentarzu 588–591 zmianę nazwy). Nie ma potrzeby zmieniać gra/src ani gra/data. Efekt gry: zero. Decyzja o grze nie jest wymagana, więc DECISION_REQUIRED nie dotyczy.

## 5. Zakres pracy tej rundy

- Nowy plik: gra/tools/fishing-boats-terrain-allow-diag-q1.cjs (skrypt diagnostyczny, tylko odczyt plików i bundel do /tmp/q1diag).
- Zero zmian w gra/src i gra/data, zero zmian testów i progów.
- Zapis raportu w dyspozycje/autobot/runs/R-WEB-BATTLE-FISHING-BOATS-TERRAIN-ALLOW-RED-TEST-DIAG-Q1/.

## TESTY

- Odtworzenie FAIL na a806667b2: 26 PASS / 1 FAIL (wynik surowy powyżej).
- Skrypt diagnostyczny: `node gra/tools/fishing-boats-terrain-allow-diag-q1.cjs` — ROZJAZD silnik vs dane: []; ROZJAZD TERRAIN_ALLOW vs silnik: [].
- Build w gra/ nie był uruchamiany (zakaz). `npm ci --ignore-scripts` wykonane w gra/ (zgodnie z dispatchem); node_modules usunięty po pracy.

## BLOKADY

Brak blokad merytorycznych. Commit z podpisem: patrz sekcja „ZMIANY-COMMIT” w wyniku.

## RUNDY

1/5. Ostatni werdykt: WADA TESTU (r1). Decyzja wymagana: brak.

## NASTĘPNY KROK

Orkiestrator decyduje, czy wystawić r2 (zmiana jednego tokenu w teście na PlytkieMorze, bez zmian w grze). Oczekiwany wynik r2: 27 PASS / 0 FAIL (NIE ZMIERZONO — r2 nie wykonana).

## DEPLOY/PUSH: NIE WYKONANO
